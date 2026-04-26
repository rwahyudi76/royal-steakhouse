from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_admin_user
from app.models.user import User
from app.services.analytics_service import (
    get_category_performance,
    get_dashboard_summary,
    get_hourly_order_distribution,
    get_revenue_trend,
    get_review_analytics,
    get_top_menu_items,
)

router = APIRouter()


@router.get("/dashboard")
async def dashboard(
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    franchise_id: int | None = Query(None),
):
    """Get dashboard summary with key metrics."""
    return await get_dashboard_summary(db, franchise_id)


@router.get("/revenue")
async def revenue_trend(
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    days: int = Query(30, ge=1, le=365),
    franchise_id: int | None = Query(None),
):
    """Get daily revenue trend."""
    return await get_revenue_trend(db, days, franchise_id)


@router.get("/top-items")
async def top_items(
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    limit: int = Query(10, ge=1, le=50),
    franchise_id: int | None = Query(None),
):
    """Get top selling menu items."""
    return await get_top_menu_items(db, limit, franchise_id)


@router.get("/categories")
async def category_stats(
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    franchise_id: int | None = Query(None),
):
    """Get revenue breakdown by menu category."""
    return await get_category_performance(db, franchise_id)


@router.get("/hourly")
async def hourly_distribution(
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    days: int = Query(7, ge=1, le=30),
    franchise_id: int | None = Query(None),
):
    """Get average orders per hour of day."""
    return await get_hourly_order_distribution(db, days, franchise_id)


@router.get("/reviews")
async def review_stats(
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    franchise_id: int | None = Query(None),
):
    """Get review analytics and sentiment."""
    return await get_review_analytics(db, franchise_id)
