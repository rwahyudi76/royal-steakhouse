from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models.menu import MenuItem
from app.models.review import Review
from app.models.user import User
from app.schemas.review import ReviewCreate, ReviewResponse, ReviewSummary

router = APIRouter()


@router.post("", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
async def create_review(
    data: ReviewCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create a review for a menu item (authenticated users only)."""
    # Verify menu item exists
    result = await db.execute(select(MenuItem).where(MenuItem.id == data.menu_item_id))
    menu_item = result.scalar_one_or_none()
    if not menu_item:
        raise HTTPException(status_code=404, detail="Menu item not found")

    # Check for duplicate review
    existing = await db.execute(
        select(Review).where(
            Review.user_id == current_user.id,
            Review.menu_item_id == data.menu_item_id,
            Review.order_id == data.order_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already reviewed this item for this order",
        )

    review = Review(
        user_id=current_user.id,
        menu_item_id=data.menu_item_id,
        order_id=data.order_id,
        rating=data.rating,
        comment=data.comment,
        photo_url=data.photo_url,
    )
    db.add(review)
    await db.flush()
    await db.refresh(review)

    return ReviewResponse(
        id=review.id,
        user_id=review.user_id,
        user_name=current_user.name,
        menu_item_id=review.menu_item_id,
        menu_item_name=menu_item.name,
        order_id=review.order_id,
        rating=review.rating,
        comment=review.comment,
        photo_url=review.photo_url,
        created_at=review.created_at,
    )


@router.get("/item/{menu_item_id}", response_model=list[ReviewResponse])
async def get_item_reviews(
    menu_item_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    """Get all reviews for a menu item."""
    result = await db.execute(
        select(Review)
        .where(Review.menu_item_id == menu_item_id, Review.is_visible == True)  # noqa: E712
        .order_by(Review.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    reviews = result.scalars().all()

    response = []
    for r in reviews:
        # Get user name
        user_result = await db.execute(select(User.name).where(User.id == r.user_id))
        user_name = user_result.scalar_one_or_none()

        # Get menu item name
        item_result = await db.execute(
            select(MenuItem.name).where(MenuItem.id == r.menu_item_id)
        )
        item_name = item_result.scalar_one_or_none()

        response.append(
            ReviewResponse(
                id=r.id,
                user_id=r.user_id,
                user_name=user_name,
                menu_item_id=r.menu_item_id,
                menu_item_name=item_name,
                order_id=r.order_id,
                rating=r.rating,
                comment=r.comment,
                photo_url=r.photo_url,
                created_at=r.created_at,
            )
        )

    return response


@router.get("/item/{menu_item_id}/summary", response_model=ReviewSummary)
async def get_item_review_summary(
    menu_item_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Get review summary/statistics for a menu item."""
    # Verify item exists
    item_result = await db.execute(select(MenuItem).where(MenuItem.id == menu_item_id))
    menu_item = item_result.scalar_one_or_none()
    if not menu_item:
        raise HTTPException(status_code=404, detail="Menu item not found")

    # Average rating and total
    result = await db.execute(
        select(
            func.avg(Review.rating).label("avg"),
            func.count(Review.id).label("total"),
        ).where(
            Review.menu_item_id == menu_item_id,
            Review.is_visible == True,  # noqa: E712
        )
    )
    row = result.one()

    # Rating distribution
    dist_result = await db.execute(
        select(
            Review.rating,
            func.count(Review.id).label("count"),
        )
        .where(
            Review.menu_item_id == menu_item_id,
            Review.is_visible == True,  # noqa: E712
        )
        .group_by(Review.rating)
    )
    distribution = {r.rating: r.count for r in dist_result.all()}
    # Fill in missing ratings
    for i in range(1, 6):
        if i not in distribution:
            distribution[i] = 0

    return ReviewSummary(
        menu_item_id=menu_item_id,
        menu_item_name=menu_item.name,
        avg_rating=round(row.avg, 2) if row.avg else 0.0,
        total_reviews=row.total or 0,
        rating_distribution=distribution,
    )


@router.get("/my", response_model=list[ReviewResponse])
async def get_my_reviews(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Get all reviews by the current user."""
    result = await db.execute(
        select(Review)
        .where(Review.user_id == current_user.id)
        .order_by(Review.created_at.desc())
    )
    reviews = result.scalars().all()

    response = []
    for r in reviews:
        item_result = await db.execute(
            select(MenuItem.name).where(MenuItem.id == r.menu_item_id)
        )
        item_name = item_result.scalar_one_or_none()

        response.append(
            ReviewResponse(
                id=r.id,
                user_id=r.user_id,
                user_name=current_user.name,
                menu_item_id=r.menu_item_id,
                menu_item_name=item_name,
                order_id=r.order_id,
                rating=r.rating,
                comment=r.comment,
                photo_url=r.photo_url,
                created_at=r.created_at,
            )
        )

    return response
