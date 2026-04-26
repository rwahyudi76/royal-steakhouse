from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.order import Order, OrderItem, OrderItemStatus, OrderStatus


async def get_kitchen_queue(db: AsyncSession, franchise_id: int) -> list[dict]:
    """Get all active orders for the kitchen display, organized by priority."""
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items).selectinload(OrderItem.menu_item))
        .where(
            Order.franchise_id == franchise_id,
            Order.status.in_([
                OrderStatus.confirmed,
                OrderStatus.preparing,
            ]),
        )
        .order_by(Order.created_at.asc())
    )
    orders = result.scalars().all()

    kitchen_queue = []
    now = datetime.now(timezone.utc)

    for order in orders:
        items_data = []
        for oi in order.items:
            time_elapsed = None
            if oi.cooking_start_at:
                time_elapsed = int((now - oi.cooking_start_at).total_seconds() / 60)

            items_data.append({
                "id": oi.id,
                "name": oi.menu_item.name if oi.menu_item else "Unknown",
                "quantity": oi.quantity,
                "status": oi.status.value if hasattr(oi.status, "value") else oi.status,
                "notes": oi.notes,
                "cooking_duration_min": (
                    oi.menu_item.cooking_duration_min if oi.menu_item else 0
                ),
                "cooking_start_at": (
                    oi.cooking_start_at.isoformat() if oi.cooking_start_at else None
                ),
                "estimated_done_at": (
                    oi.estimated_done_at.isoformat() if oi.estimated_done_at else None
                ),
                "time_elapsed_min": time_elapsed,
                "is_overdue": (
                    time_elapsed > oi.menu_item.cooking_duration_min
                    if time_elapsed is not None and oi.menu_item
                    else False
                ),
            })

        wait_time = int((now - order.created_at).total_seconds() / 60)

        kitchen_queue.append({
            "order_id": order.id,
            "order_number": order.order_number,
            "table_id": order.table_id,
            "status": order.status.value if hasattr(order.status, "value") else order.status,
            "special_requests": order.special_requests,
            "items": items_data,
            "wait_time_min": wait_time,
            "estimated_ready_at": (
                order.estimated_ready_at.isoformat()
                if order.estimated_ready_at
                else None
            ),
            "created_at": order.created_at.isoformat(),
            "priority": "high" if wait_time > 20 else ("medium" if wait_time > 10 else "normal"),
        })

    return kitchen_queue


async def get_kitchen_stats(db: AsyncSession, franchise_id: int) -> dict:
    """Get real-time kitchen statistics."""
    from sqlalchemy import func

    # Pending items count
    result = await db.execute(
        select(func.count(OrderItem.id))
        .join(Order)
        .where(
            Order.franchise_id == franchise_id,
            OrderItem.status == OrderItemStatus.pending,
            Order.status.in_([OrderStatus.confirmed, OrderStatus.preparing]),
        )
    )
    pending_items = result.scalar() or 0

    # Preparing items count
    result = await db.execute(
        select(func.count(OrderItem.id))
        .join(Order)
        .where(
            Order.franchise_id == franchise_id,
            OrderItem.status == OrderItemStatus.preparing,
            Order.status.in_([OrderStatus.confirmed, OrderStatus.preparing]),
        )
    )
    preparing_items = result.scalar() or 0

    # Ready items count
    result = await db.execute(
        select(func.count(OrderItem.id))
        .join(Order)
        .where(
            Order.franchise_id == franchise_id,
            OrderItem.status == OrderItemStatus.ready,
            Order.status.in_([OrderStatus.confirmed, OrderStatus.preparing, OrderStatus.ready]),
        )
    )
    ready_items = result.scalar() or 0

    # Active orders count
    result = await db.execute(
        select(func.count(Order.id)).where(
            Order.franchise_id == franchise_id,
            Order.status.in_([OrderStatus.confirmed, OrderStatus.preparing]),
        )
    )
    active_orders = result.scalar() or 0

    return {
        "pending_items": pending_items,
        "preparing_items": preparing_items,
        "ready_items": ready_items,
        "active_orders": active_orders,
    }
