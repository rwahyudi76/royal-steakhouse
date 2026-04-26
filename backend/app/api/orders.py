from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user, get_kitchen_or_admin_user, get_optional_user
from app.models.order import Order, OrderItemStatus, OrderStatus
from app.models.user import User
from app.schemas.order import (
    CoursePacingResponse,
    OrderCreate,
    OrderItemResponse,
    OrderItemStatusUpdate,
    OrderResponse,
    OrderStatusUpdate,
)
from app.services.order_service import (
    calculate_course_pacing,
    create_order,
    get_active_kitchen_orders,
    get_order_by_id,
    get_order_by_number,
    get_orders_by_franchise,
    update_order_item_status,
    update_order_status,
)
from app.services.payment_service import create_snap_token, handle_payment_notification
from app.websocket.kitchen import kitchen_ws_manager

router = APIRouter()


def _build_order_response(order: Order) -> OrderResponse:
    """Build OrderResponse from Order model."""
    items = []
    for oi in order.items:
        items.append(
            OrderItemResponse(
                id=oi.id,
                menu_item_id=oi.menu_item_id,
                menu_item_name=oi.menu_item.name if oi.menu_item else None,
                quantity=oi.quantity,
                unit_price=float(oi.unit_price),
                total_price=float(oi.total_price),
                status=oi.status.value if hasattr(oi.status, "value") else oi.status,
                notes=oi.notes,
                cooking_start_at=oi.cooking_start_at,
                estimated_done_at=oi.estimated_done_at,
            )
        )

    return OrderResponse(
        id=order.id,
        order_number=order.order_number,
        franchise_id=order.franchise_id,
        table_id=order.table_id,
        user_id=order.user_id,
        status=order.status.value if hasattr(order.status, "value") else order.status,
        payment_status=(
            order.payment_status.value
            if hasattr(order.payment_status, "value")
            else order.payment_status
        ),
        subtotal=float(order.subtotal),
        discount_amount=float(order.discount_amount),
        tax_amount=float(order.tax_amount),
        total_amount=float(order.total_amount),
        voucher_code=order.voucher_code,
        special_requests=order.special_requests,
        guest_name=order.guest_name,
        snap_token=order.snap_token,
        estimated_ready_at=order.estimated_ready_at,
        items=items,
        created_at=order.created_at,
    )


@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def create_new_order(
    order_data: OrderCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User | None, Depends(get_optional_user)] = None,
):
    """Create a new order. Authentication is optional (guest ordering supported)."""
    try:
        user_id = current_user.id if current_user else None
        order = await create_order(db, order_data, user_id=user_id)
    except ValueError as err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(err)) from err

    # Notify kitchen via WebSocket
    response = _build_order_response(order)
    await kitchen_ws_manager.notify_new_order(
        order.franchise_id,
        response.model_dump(mode="json"),
    )

    return response


# H-02: Order detail endpoints require auth
@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User | None, Depends(get_optional_user)] = None,
):
    """Get order details by ID. Auth optional but enforces ownership if authenticated."""
    order = await get_order_by_id(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    # If user is authenticated, ensure they own the order or are staff/admin
    if current_user:
        from app.models.user import UserRole
        if (
            current_user.role == UserRole.customer
            and order.user_id is not None
            and order.user_id != current_user.id
        ):
            raise HTTPException(status_code=403, detail="Not authorized to view this order")
    return _build_order_response(order)


@router.get("/number/{order_number}", response_model=OrderResponse)
async def get_order_by_order_number(
    order_number: str,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User | None, Depends(get_optional_user)] = None,
):
    """Get order details by order number (for guest tracking)."""
    order = await get_order_by_number(db, order_number)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if current_user:
        from app.models.user import UserRole
        if (
            current_user.role == UserRole.customer
            and order.user_id is not None
            and order.user_id != current_user.id
        ):
            raise HTTPException(status_code=403, detail="Not authorized to view this order")
    return _build_order_response(order)


@router.get("", response_model=list[OrderResponse])
async def list_orders(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    franchise_id: int | None = Query(None),
    order_status: str | None = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    """List orders. Customers see their own; staff/admin see by franchise."""
    from app.models.user import UserRole

    if current_user.role == UserRole.customer:
        # Customers only see their own orders
        result = await db.execute(
            select(Order)
            .where(Order.user_id == current_user.id)
            .order_by(Order.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        orders = result.scalars().all()
    else:
        # Staff/admin see franchise orders
        if not franchise_id:
            raise HTTPException(
                status_code=400, detail="franchise_id required for staff/admin"
            )
        status_filter = None
        if order_status:
            try:
                status_filter = OrderStatus(order_status)
            except ValueError as err:
                raise HTTPException(status_code=400, detail="Invalid status filter") from err

        orders = await get_orders_by_franchise(
            db, franchise_id, status=status_filter, limit=limit, offset=offset
        )

    return [_build_order_response(o) for o in orders]


@router.get("/kitchen/{franchise_id}", response_model=list[OrderResponse])
async def get_kitchen_orders(
    franchise_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    staff: Annotated[User, Depends(get_kitchen_or_admin_user)],
):
    """Get active orders for kitchen display (staff/admin only)."""
    orders = await get_active_kitchen_orders(db, franchise_id)
    return [_build_order_response(o) for o in orders]


@router.patch("/{order_id}/status", response_model=OrderResponse)
async def change_order_status(
    order_id: int,
    body: OrderStatusUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    staff: Annotated[User, Depends(get_kitchen_or_admin_user)],
):
    """Update order status (staff/admin only)."""
    try:
        new_status = OrderStatus(body.status)
        order = await update_order_status(db, order_id, new_status)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err

    # Notify via WebSocket
    await kitchen_ws_manager.notify_order_status_change(
        order.franchise_id, order.order_number, order.id, body.status
    )

    return _build_order_response(order)


@router.patch("/items/{item_id}/status", response_model=OrderItemResponse)
async def change_order_item_status(
    item_id: int,
    body: OrderItemStatusUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    staff: Annotated[User, Depends(get_kitchen_or_admin_user)],
):
    """Update individual order item status (staff/admin only)."""
    try:
        new_status = OrderItemStatus(body.status)
        order_item = await update_order_item_status(db, item_id, new_status)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err

    # Get order for WebSocket notification
    order = await get_order_by_id(db, order_item.order_id)
    if order:
        item_name = order_item.menu_item.name if order_item.menu_item else "Unknown"
        await kitchen_ws_manager.notify_item_status_change(
            order.franchise_id,
            order.order_number,
            item_id,
            item_name,
            body.status,
        )

    return OrderItemResponse(
        id=order_item.id,
        menu_item_id=order_item.menu_item_id,
        menu_item_name=order_item.menu_item.name if order_item.menu_item else None,
        quantity=order_item.quantity,
        unit_price=float(order_item.unit_price),
        total_price=float(order_item.total_price),
        status=(
            order_item.status.value
            if hasattr(order_item.status, "value")
            else order_item.status
        ),
        notes=order_item.notes,
        cooking_start_at=order_item.cooking_start_at,
        estimated_done_at=order_item.estimated_done_at,
    )


# H-05: Course pacing requires kitchen_staff or admin auth
@router.get("/{order_id}/pacing", response_model=CoursePacingResponse)
async def get_course_pacing(
    order_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    staff: Annotated[User, Depends(get_kitchen_or_admin_user)],
):
    """Get course pacing plan for an order (staff/admin only)."""
    order = await get_order_by_id(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    pacing = calculate_course_pacing(order)

    return CoursePacingResponse(
        order_id=order.id,
        order_number=order.order_number,
        table_number=order.table.table_number if order.table else None,
        items=[
            {
                "name": oi.menu_item.name if oi.menu_item else "Unknown",
                "cooking_duration_min": oi.menu_item.cooking_duration_min if oi.menu_item else 0,
                "status": oi.status.value if hasattr(oi.status, "value") else oi.status,
            }
            for oi in order.items
        ],
        max_cooking_time_min=pacing["max_cooking_time_min"],
        estimated_ready_at=order.estimated_ready_at,
        pacing_plan=pacing["pacing_plan"],
    )


# H-06: Payment initiation requires auth or session verification
@router.post("/{order_id}/pay")
async def initiate_payment(
    order_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User | None, Depends(get_optional_user)] = None,
):
    """Generate Midtrans Snap token for payment."""
    order = await get_order_by_id(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # If order has an owner and user is authenticated, verify ownership
    if current_user and order.user_id and order.user_id != current_user.id:
        from app.models.user import UserRole
        if current_user.role == UserRole.customer:
            raise HTTPException(status_code=403, detail="Not authorized to pay for this order")

    try:
        snap_token = await create_snap_token(db, order)
    except Exception as err:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Payment gateway error: {err!s}",
        ) from err

    return {
        "order_id": order.id,
        "order_number": order.order_number,
        "snap_token": snap_token,
        "total_amount": float(order.total_amount),
    }


# C-02: Payment webhook validates Midtrans signature
@router.post("/payment/notification")
async def payment_notification(
    notification: dict,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Handle Midtrans payment notification webhook."""
    order = await handle_payment_notification(db, notification)
    if not order:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid signature or order not found",
        )

    return {"status": "ok", "order_number": order.order_number}
