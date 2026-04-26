import uuid
from datetime import datetime, timedelta, timezone
from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.menu import MenuItem
from app.models.order import Order, OrderItem, OrderItemStatus, OrderStatus, PaymentStatus
from app.models.voucher import Voucher
from app.schemas.order import OrderCreate

TAX_RATE = Decimal("0.11")  # 11% PPN


def generate_order_number() -> str:
    """Generate unique order number: RS-YYYYMMDD-XXXXXXXXXX"""
    now = datetime.now(timezone.utc)
    # H-09: Increase from 6 to 10 hex chars for collision resistance
    short_id = uuid.uuid4().hex[:10].upper()
    return f"RS-{now.strftime('%Y%m%d')}-{short_id}"


async def calculate_voucher_discount(
    db: AsyncSession, voucher_code: str, subtotal: float | Decimal
) -> tuple[Decimal, Voucher | None]:
    """Calculate discount from voucher. Returns (discount_amount, voucher)."""
    if not voucher_code:
        return Decimal("0.00"), None

    subtotal = Decimal(str(subtotal))

    result = await db.execute(
        select(Voucher).where(
            Voucher.code == voucher_code,
            Voucher.is_active.is_(True),
        )
    )
    voucher = result.scalar_one_or_none()
    if not voucher:
        return Decimal("0.00"), None

    now = datetime.now(timezone.utc)
    if now < voucher.valid_from or now > voucher.valid_until:
        return Decimal("0.00"), None

    if voucher.used_count >= voucher.max_uses:
        return Decimal("0.00"), None

    if subtotal < Decimal(str(voucher.min_order)):
        return Decimal("0.00"), None

    if voucher.discount_type.value == "percentage":
        discount = subtotal * (Decimal(str(voucher.discount_value)) / Decimal("100"))
        if voucher.max_discount:
            discount = min(discount, Decimal(str(voucher.max_discount)))
    else:
        discount = Decimal(str(voucher.discount_value))

    discount = min(discount, subtotal)
    return discount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP), voucher


async def create_order(
    db: AsyncSession,
    order_data: OrderCreate,
    user_id: int | None = None,
) -> Order:
    """Create a new order with items, apply voucher, calculate totals with pacing."""
    # Fetch all menu items for the order
    menu_item_ids = [item.menu_item_id for item in order_data.items]
    result = await db.execute(
        select(MenuItem).where(MenuItem.id.in_(menu_item_ids))
    )
    menu_items = {mi.id: mi for mi in result.scalars().all()}

    # Validate all items exist and are available
    for item_req in order_data.items:
        mi = menu_items.get(item_req.menu_item_id)
        if not mi:
            raise ValueError(f"Menu item {item_req.menu_item_id} not found")
        if not mi.is_available:
            raise ValueError(f"Menu item '{mi.name}' is currently unavailable")

    # Calculate subtotal using Decimal
    subtotal = Decimal("0.00")
    for item_req in order_data.items:
        mi = menu_items[item_req.menu_item_id]
        subtotal += Decimal(str(mi.price)) * item_req.quantity

    # Apply voucher
    discount_amount, voucher = await calculate_voucher_discount(
        db, order_data.voucher_code, subtotal
    )
    if voucher:
        voucher.used_count += 1

    # Calculate tax and total
    taxable = subtotal - discount_amount
    tax_amount = (taxable * TAX_RATE).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    total_amount = (taxable + tax_amount).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    # Calculate course pacing - find max cooking time
    max_cook_time = max(
        menu_items[item.menu_item_id].cooking_duration_min
        for item in order_data.items
    )
    now = datetime.now(timezone.utc)
    estimated_ready = now + timedelta(minutes=max_cook_time)

    # Create order
    order = Order(
        user_id=user_id,
        franchise_id=order_data.franchise_id,
        table_id=order_data.table_id,
        order_number=generate_order_number(),
        status=OrderStatus.pending,
        payment_status=PaymentStatus.unpaid,
        subtotal=subtotal,
        discount_amount=discount_amount,
        tax_amount=tax_amount,
        total_amount=total_amount,
        voucher_code=order_data.voucher_code,
        special_requests=order_data.special_requests,
        guest_name=order_data.guest_name,
        estimated_ready_at=estimated_ready,
    )
    db.add(order)
    await db.flush()

    # Create order items with pacing
    for item_req in order_data.items:
        mi = menu_items[item_req.menu_item_id]
        # Pacing: delay start so all items finish at the same time
        delay_minutes = max_cook_time - mi.cooking_duration_min
        cooking_start = now + timedelta(minutes=delay_minutes)
        estimated_done = cooking_start + timedelta(minutes=mi.cooking_duration_min)

        order_item = OrderItem(
            order_id=order.id,
            menu_item_id=item_req.menu_item_id,
            quantity=item_req.quantity,
            unit_price=Decimal(str(mi.price)),
            total_price=Decimal(str(mi.price)) * item_req.quantity,
            status=OrderItemStatus.pending,
            notes=item_req.notes,
            cooking_start_at=cooking_start,
            estimated_done_at=estimated_done,
        )
        db.add(order_item)

    await db.flush()
    await db.refresh(order)
    return order


async def get_order_by_id(db: AsyncSession, order_id: int) -> Order | None:
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.id == order_id)
    )
    return result.scalar_one_or_none()


async def get_order_by_number(db: AsyncSession, order_number: str) -> Order | None:
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.order_number == order_number)
    )
    return result.scalar_one_or_none()


async def get_orders_by_franchise(
    db: AsyncSession,
    franchise_id: int,
    status: OrderStatus | None = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Order]:
    query = (
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.franchise_id == franchise_id)
    )
    if status:
        query = query.where(Order.status == status)
    query = query.order_by(Order.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(query)
    return list(result.scalars().all())


async def get_active_kitchen_orders(
    db: AsyncSession, franchise_id: int
) -> list[Order]:
    """Get orders that kitchen staff needs to see (confirmed, preparing)."""
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))
        .where(
            Order.franchise_id == franchise_id,
            Order.status.in_([OrderStatus.confirmed, OrderStatus.preparing]),
        )
        .order_by(Order.created_at.asc())
    )
    return list(result.scalars().all())


async def update_order_status(
    db: AsyncSession, order_id: int, new_status: OrderStatus
) -> Order:
    order = await get_order_by_id(db, order_id)
    if not order:
        raise ValueError("Order not found")
    order.status = new_status
    await db.flush()
    await db.refresh(order)
    return order


async def update_order_item_status(
    db: AsyncSession, order_item_id: int, new_status: OrderItemStatus
) -> OrderItem:
    result = await db.execute(
        select(OrderItem).where(OrderItem.id == order_item_id)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise ValueError("Order item not found")

    item.status = new_status

    # If marking as preparing, set cooking_start_at if not already set
    if new_status == OrderItemStatus.preparing and not item.cooking_start_at:
        item.cooking_start_at = datetime.now(timezone.utc)

    await db.flush()
    await db.refresh(item)

    # Check if all items in the order are ready
    order = await get_order_by_id(db, item.order_id)
    if order:
        all_ready = all(
            oi.status in (OrderItemStatus.ready, OrderItemStatus.served)
            for oi in order.items
        )
        if all_ready and order.status == OrderStatus.preparing:
            order.status = OrderStatus.ready
            await db.flush()

    return item


def calculate_course_pacing(order: Order) -> dict:
    """Calculate pacing plan so all dishes arrive at the same time."""
    if not order.items:
        return {"pacing_plan": [], "max_cooking_time_min": 0}

    items_with_times = []
    for oi in order.items:
        if oi.menu_item:
            items_with_times.append({
                "item_id": oi.id,
                "name": oi.menu_item.name,
                "cooking_duration_min": oi.menu_item.cooking_duration_min,
                "quantity": oi.quantity,
                "status": oi.status.value if hasattr(oi.status, "value") else oi.status,
            })

    max_cook = max(i["cooking_duration_min"] for i in items_with_times)

    pacing_plan = []
    for item in items_with_times:
        delay = max_cook - item["cooking_duration_min"]
        pacing_plan.append({
            "item_id": item["item_id"],
            "name": item["name"],
            "cooking_duration_min": item["cooking_duration_min"],
            "start_delay_min": delay,
            "message": (
                f"Start '{item['name']}' after {delay} min delay"
                if delay > 0
                else f"Start '{item['name']}' immediately"
            ),
        })

    pacing_plan.sort(key=lambda x: x["start_delay_min"])

    return {
        "pacing_plan": pacing_plan,
        "max_cooking_time_min": max_cook,
    }


async def get_franchise_order_stats(
    db: AsyncSession, franchise_id: int
) -> dict:
    """Get order statistics for a franchise."""
    today_start = datetime.now(timezone.utc).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    result = await db.execute(
        select(func.count(Order.id)).where(
            Order.franchise_id == franchise_id,
            Order.created_at >= today_start,
        )
    )
    today_count = result.scalar() or 0

    result = await db.execute(
        select(func.sum(Order.total_amount)).where(
            Order.franchise_id == franchise_id,
            Order.created_at >= today_start,
            Order.payment_status == PaymentStatus.paid,
        )
    )
    today_revenue = result.scalar() or Decimal("0.00")

    result = await db.execute(
        select(func.count(Order.id)).where(
            Order.franchise_id == franchise_id,
            Order.status.in_([
                OrderStatus.pending,
                OrderStatus.confirmed,
                OrderStatus.preparing,
                OrderStatus.ready,
            ]),
        )
    )
    active_count = result.scalar() or 0

    result = await db.execute(
        select(func.avg(Order.total_amount)).where(
            Order.franchise_id == franchise_id,
            Order.payment_status == PaymentStatus.paid,
        )
    )
    avg_order_value = result.scalar() or Decimal("0.00")

    return {
        "today_orders": today_count,
        "today_revenue": float(Decimal(str(today_revenue)).quantize(Decimal("0.01"))),
        "active_orders": active_count,
        "avg_order_value": float(Decimal(str(avg_order_value)).quantize(Decimal("0.01"))),
    }
