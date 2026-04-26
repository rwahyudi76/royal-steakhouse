from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.dependencies import get_admin_user
from app.models.menu import MenuCategory, MenuItem
from app.models.review import Review
from app.models.user import User
from app.schemas.menu import (
    MenuCategoryCreate,
    MenuCategoryResponse,
    MenuCategoryUpdate,
    MenuCategoryWithItems,
    MenuItemCreate,
    MenuItemResponse,
    MenuItemUpdate,
)

router = APIRouter()


# --- Helper: batch-fetch ratings for a list of menu item IDs ---

async def _get_ratings_map(
    db: AsyncSession, item_ids: list[int]
) -> dict[int, tuple[float | None, int]]:
    """Return {menu_item_id: (avg_rating, review_count)} for the given IDs."""
    if not item_ids:
        return {}

    result = await db.execute(
        select(
            Review.menu_item_id,
            func.avg(Review.rating).label("avg"),
            func.count(Review.id).label("count"),
        )
        .where(Review.menu_item_id.in_(item_ids))
        .group_by(Review.menu_item_id)
    )
    ratings = {}
    for row in result.all():
        ratings[row.menu_item_id] = (
            round(row.avg, 2) if row.avg else None,
            row.count or 0,
        )
    return ratings


# --- Public endpoints ---


@router.get("/categories", response_model=list[MenuCategoryWithItems])
async def list_categories(
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Get all menu categories with their items."""
    # M-04: Use selectinload to avoid N+1
    result = await db.execute(
        select(MenuCategory)
        .options(selectinload(MenuCategory.items))
        .order_by(MenuCategory.display_order)
    )
    categories = result.scalars().all()

    # Batch-fetch all ratings in one query
    all_item_ids = [
        item.id for cat in categories for item in cat.items if item.is_available
    ]
    ratings_map = await _get_ratings_map(db, all_item_ids)

    response = []
    for cat in categories:
        items_response = []
        for item in cat.items:
            if not item.is_available:
                continue
            avg_rating, review_count = ratings_map.get(item.id, (None, 0))
            items_response.append(
                MenuItemResponse(
                    id=item.id,
                    category_id=item.category_id,
                    category_name=cat.name,
                    name=item.name,
                    description=item.description,
                    price=item.price,
                    image_url=item.image_url,
                    cooking_duration_min=item.cooking_duration_min,
                    is_available=item.is_available,
                    is_featured=item.is_featured,
                    spice_level=item.spice_level,
                    avg_rating=avg_rating,
                    review_count=review_count,
                    created_at=item.created_at,
                )
            )

        response.append(
            MenuCategoryWithItems(
                id=cat.id,
                name=cat.name,
                display_order=cat.display_order,
                description=cat.description,
                image_url=cat.image_url,
                created_at=cat.created_at,
                items=items_response,
            )
        )

    return response


@router.get("/items", response_model=list[MenuItemResponse])
async def list_menu_items(
    db: Annotated[AsyncSession, Depends(get_db)],
    category_id: int | None = Query(None),
    featured: bool | None = Query(None),
    search: str | None = Query(None),
):
    """List menu items with optional filters."""
    # M-04: JOIN category to avoid N+1 for category name
    query = (
        select(MenuItem, MenuCategory.name.label("category_name"))
        .outerjoin(MenuCategory, MenuCategory.id == MenuItem.category_id)
        .where(MenuItem.is_available.is_(True))
    )

    if category_id:
        query = query.where(MenuItem.category_id == category_id)
    if featured is not None:
        query = query.where(MenuItem.is_featured == featured)
    if search:
        query = query.where(MenuItem.name.ilike(f"%{search}%"))

    query = query.order_by(MenuItem.name)
    result = await db.execute(query)
    rows = result.all()

    # Batch-fetch ratings
    item_ids = [row.MenuItem.id for row in rows]
    ratings_map = await _get_ratings_map(db, item_ids)

    response = []
    for row in rows:
        item = row.MenuItem
        cat_name = row.category_name
        avg_rating, review_count = ratings_map.get(item.id, (None, 0))

        response.append(
            MenuItemResponse(
                id=item.id,
                category_id=item.category_id,
                category_name=cat_name,
                name=item.name,
                description=item.description,
                price=item.price,
                image_url=item.image_url,
                cooking_duration_min=item.cooking_duration_min,
                is_available=item.is_available,
                is_featured=item.is_featured,
                spice_level=item.spice_level,
                avg_rating=avg_rating,
                review_count=review_count,
                created_at=item.created_at,
            )
        )

    return response


@router.get("/items/{item_id}", response_model=MenuItemResponse)
async def get_menu_item(
    item_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Get a single menu item by ID."""
    result = await db.execute(
        select(MenuItem, MenuCategory.name.label("category_name"))
        .outerjoin(MenuCategory, MenuCategory.id == MenuItem.category_id)
        .where(MenuItem.id == item_id)
    )
    row = result.one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Menu item not found")

    item = row.MenuItem
    cat_name = row.category_name

    rating_result = await db.execute(
        select(
            func.avg(Review.rating).label("avg"),
            func.count(Review.id).label("count"),
        ).where(Review.menu_item_id == item.id)
    )
    rating_row = rating_result.one()

    return MenuItemResponse(
        id=item.id,
        category_id=item.category_id,
        category_name=cat_name,
        name=item.name,
        description=item.description,
        price=item.price,
        image_url=item.image_url,
        cooking_duration_min=item.cooking_duration_min,
        is_available=item.is_available,
        is_featured=item.is_featured,
        spice_level=item.spice_level,
        avg_rating=round(rating_row.avg, 2) if rating_row.avg else None,
        review_count=rating_row.count or 0,
        created_at=item.created_at,
    )


# --- Admin endpoints ---


@router.post("/categories", response_model=MenuCategoryResponse, status_code=201)
async def create_category(
    data: MenuCategoryCreate,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create a new menu category (admin only)."""
    category = MenuCategory(**data.model_dump())
    db.add(category)
    await db.flush()
    await db.refresh(category)
    return MenuCategoryResponse.model_validate(category)


@router.patch("/categories/{category_id}", response_model=MenuCategoryResponse)
async def update_category(
    category_id: int,
    data: MenuCategoryUpdate,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update a menu category (admin only)."""
    result = await db.execute(select(MenuCategory).where(MenuCategory.id == category_id))
    category = result.scalar_one_or_none()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(category, field, value)

    await db.flush()
    await db.refresh(category)
    return MenuCategoryResponse.model_validate(category)


@router.delete("/categories/{category_id}", status_code=204)
async def delete_category(
    category_id: int,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Delete a menu category (admin only)."""
    result = await db.execute(select(MenuCategory).where(MenuCategory.id == category_id))
    category = result.scalar_one_or_none()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    await db.delete(category)


@router.post("/items", response_model=MenuItemResponse, status_code=201)
async def create_menu_item(
    data: MenuItemCreate,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create a new menu item (admin only)."""
    cat_result = await db.execute(
        select(MenuCategory).where(MenuCategory.id == data.category_id)
    )
    category = cat_result.scalar_one_or_none()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    item = MenuItem(**data.model_dump())
    db.add(item)
    await db.flush()
    await db.refresh(item)

    return MenuItemResponse(
        id=item.id,
        category_id=item.category_id,
        category_name=category.name,
        name=item.name,
        description=item.description,
        price=item.price,
        image_url=item.image_url,
        cooking_duration_min=item.cooking_duration_min,
        is_available=item.is_available,
        is_featured=item.is_featured,
        spice_level=item.spice_level,
        avg_rating=None,
        review_count=0,
        created_at=item.created_at,
    )


@router.patch("/items/{item_id}", response_model=MenuItemResponse)
async def update_menu_item(
    item_id: int,
    data: MenuItemUpdate,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update a menu item (admin only)."""
    result = await db.execute(select(MenuItem).where(MenuItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    await db.flush()
    await db.refresh(item)

    cat_result = await db.execute(
        select(MenuCategory.name).where(MenuCategory.id == item.category_id)
    )
    cat_name = cat_result.scalar_one_or_none()

    rating_result = await db.execute(
        select(
            func.avg(Review.rating).label("avg"),
            func.count(Review.id).label("count"),
        ).where(Review.menu_item_id == item.id)
    )
    rating_row = rating_result.one()

    return MenuItemResponse(
        id=item.id,
        category_id=item.category_id,
        category_name=cat_name,
        name=item.name,
        description=item.description,
        price=item.price,
        image_url=item.image_url,
        cooking_duration_min=item.cooking_duration_min,
        is_available=item.is_available,
        is_featured=item.is_featured,
        spice_level=item.spice_level,
        avg_rating=round(rating_row.avg, 2) if rating_row.avg else None,
        review_count=rating_row.count or 0,
        created_at=item.created_at,
    )


@router.delete("/items/{item_id}", status_code=204)
async def delete_menu_item(
    item_id: int,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Delete a menu item (admin only)."""
    result = await db.execute(select(MenuItem).where(MenuItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    await db.delete(item)
