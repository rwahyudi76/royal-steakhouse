"""
Analytics service for Royal Steakhouse admin dashboard.
Provides revenue, order, and menu performance insights.
"""

from datetime import datetime, timedelta, timezone

from sqlalchemy import extract, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.menu import MenuCategory, MenuItem
from app.models.order import Order, OrderItem, OrderStatus, PaymentStatus
from app.models.reservation import Reservation, ReservationStatus
from app.models.review import Review
from app.models.user import User


async def get_dashboard_summary(
    db: AsyncSession, franchise_id: int | None = None
) -> dict:
    """Get high-level dashboard metrics."""
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=today_start.weekday())
    month_start = today_start.replace(day=1)

    base_filter = []
    if franchise_id:
        base_filter.append(Order.franchise_id == franchise_id)

    # Today's revenue
    result = await db.execute(
        select(func.sum(Order.total_amount)).where(
            *base_filter,
            Order.payment_status == PaymentStatus.paid,
            Order.created_at >= today_start,
        )
    )
    today_revenue = result.scalar() or 0.0

    # This week revenue
    result = await db.execute(
        select(func.sum(Order.total_amount)).where(
            *base_filter,
            Order.payment_status == PaymentStatus.paid,
            Order.created_at >= week_start,
        )
    )
    week_revenue = result.scalar() or 0.0

    # This month revenue
    result = await db.execute(
        select(func.sum(Order.total_amount)).where(
            *base_filter,
            Order.payment_status == PaymentStatus.paid,
            Order.created_at >= month_start,
        )
    )
    month_revenue = result.scalar() or 0.0

    # Today's order count
    result = await db.execute(
        select(func.count(Order.id)).where(
            *base_filter,
            Order.created_at >= today_start,
        )
    )
    today_orders = result.scalar() or 0

    # Active orders right now
    result = await db.execute(
        select(func.count(Order.id)).where(
            *base_filter,
            Order.status.in_([
                OrderStatus.pending,
                OrderStatus.confirmed,
                OrderStatus.preparing,
                OrderStatus.ready,
            ]),
        )
    )
    active_orders = result.scalar() or 0

    # Today's reservations
    res_filter = []
    if franchise_id:
        res_filter.append(Reservation.franchise_id == franchise_id)
    result = await db.execute(
        select(func.count(Reservation.id)).where(
            *res_filter,
            Reservation.reservation_date == today_start.date(),
            Reservation.status.in_([
                ReservationStatus.pending,
                ReservationStatus.confirmed,
            ]),
        )
    )
    today_reservations = result.scalar() or 0

    # Total customers
    result = await db.execute(select(func.count(User.id)))
    total_customers = result.scalar() or 0

    return {
        "today_revenue": round(today_revenue, 2),
        "week_revenue": round(week_revenue, 2),
        "month_revenue": round(month_revenue, 2),
        "today_orders": today_orders,
        "active_orders": active_orders,
        "today_reservations": today_reservations,
        "total_customers": total_customers,
    }


async def get_revenue_trend(
    db: AsyncSession,
    days: int = 30,
    franchise_id: int | None = None,
) -> list[dict]:
    """Get daily revenue trend for the last N days."""
    start_date = datetime.now(timezone.utc) - timedelta(days=days)

    base_filter = [
        Order.payment_status == PaymentStatus.paid,
        Order.created_at >= start_date,
    ]
    if franchise_id:
        base_filter.append(Order.franchise_id == franchise_id)

    result = await db.execute(
        select(
            func.date(Order.created_at).label("date"),
            func.sum(Order.total_amount).label("revenue"),
            func.count(Order.id).label("orders"),
        )
        .where(*base_filter)
        .group_by(func.date(Order.created_at))
        .order_by(func.date(Order.created_at))
    )

    return [
        {
            "date": str(row.date),
            "revenue": round(row.revenue, 2),
            "orders": row.orders,
        }
        for row in result.all()
    ]


async def get_top_menu_items(
    db: AsyncSession,
    limit: int = 10,
    franchise_id: int | None = None,
) -> list[dict]:
    """Get top selling menu items by quantity."""
    base_filter = [Order.payment_status == PaymentStatus.paid]
    if franchise_id:
        base_filter.append(Order.franchise_id == franchise_id)

    result = await db.execute(
        select(
            MenuItem.id,
            MenuItem.name,
            MenuItem.price,
            func.sum(OrderItem.quantity).label("total_sold"),
            func.sum(OrderItem.total_price).label("total_revenue"),
        )
        .join(OrderItem, OrderItem.menu_item_id == MenuItem.id)
        .join(Order, Order.id == OrderItem.order_id)
        .where(*base_filter)
        .group_by(MenuItem.id, MenuItem.name, MenuItem.price)
        .order_by(func.sum(OrderItem.quantity).desc())
        .limit(limit)
    )

    return [
        {
            "id": row.id,
            "name": row.name,
            "price": row.price,
            "total_sold": int(row.total_sold),
            "total_revenue": round(row.total_revenue, 2),
        }
        for row in result.all()
    ]


async def get_category_performance(
    db: AsyncSession,
    franchise_id: int | None = None,
) -> list[dict]:
    """Get revenue breakdown by menu category."""
    base_filter = [Order.payment_status == PaymentStatus.paid]
    if franchise_id:
        base_filter.append(Order.franchise_id == franchise_id)

    result = await db.execute(
        select(
            MenuCategory.id,
            MenuCategory.name,
            func.sum(OrderItem.total_price).label("revenue"),
            func.sum(OrderItem.quantity).label("items_sold"),
        )
        .join(MenuItem, MenuItem.category_id == MenuCategory.id)
        .join(OrderItem, OrderItem.menu_item_id == MenuItem.id)
        .join(Order, Order.id == OrderItem.order_id)
        .where(*base_filter)
        .group_by(MenuCategory.id, MenuCategory.name)
        .order_by(func.sum(OrderItem.total_price).desc())
    )

    return [
        {
            "id": row.id,
            "name": row.name,
            "revenue": round(row.revenue, 2),
            "items_sold": int(row.items_sold),
        }
        for row in result.all()
    ]


async def get_hourly_order_distribution(
    db: AsyncSession,
    days: int = 7,
    franchise_id: int | None = None,
) -> list[dict]:
    """Get average orders per hour of day."""
    start_date = datetime.now(timezone.utc) - timedelta(days=days)

    base_filter = [Order.created_at >= start_date]
    if franchise_id:
        base_filter.append(Order.franchise_id == franchise_id)

    result = await db.execute(
        select(
            extract("hour", Order.created_at).label("hour"),
            func.count(Order.id).label("order_count"),
        )
        .where(*base_filter)
        .group_by(extract("hour", Order.created_at))
        .order_by(extract("hour", Order.created_at))
    )

    return [
        {
            "hour": int(row.hour),
            "avg_orders": round(row.order_count / days, 1),
        }
        for row in result.all()
    ]


async def get_review_analytics(
    db: AsyncSession,
    franchise_id: int | None = None,
) -> dict:
    """Get review statistics and sentiment overview."""
    # Overall rating
    result = await db.execute(
        select(
            func.avg(Review.rating).label("avg_rating"),
            func.count(Review.id).label("total_reviews"),
        )
    )
    row = result.one()
    avg_rating = round(row.avg_rating, 2) if row.avg_rating else 0.0
    total_reviews = row.total_reviews or 0

    # Rating distribution
    result = await db.execute(
        select(
            Review.rating,
            func.count(Review.id).label("count"),
        )
        .group_by(Review.rating)
        .order_by(Review.rating)
    )
    distribution = {r.rating: r.count for r in result.all()}

    # Lowest rated items
    result = await db.execute(
        select(
            MenuItem.id,
            MenuItem.name,
            func.avg(Review.rating).label("avg_rating"),
            func.count(Review.id).label("review_count"),
        )
        .join(Review, Review.menu_item_id == MenuItem.id)
        .group_by(MenuItem.id, MenuItem.name)
        .having(func.count(Review.id) >= 3)
        .order_by(func.avg(Review.rating).asc())
        .limit(5)
    )
    lowest_rated = [
        {
            "id": r.id,
            "name": r.name,
            "avg_rating": round(r.avg_rating, 2),
            "review_count": r.review_count,
        }
        for r in result.all()
    ]

    return {
        "avg_rating": avg_rating,
        "total_reviews": total_reviews,
        "rating_distribution": distribution,
        "lowest_rated_items": lowest_rated,
    }
