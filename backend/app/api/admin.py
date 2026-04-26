from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_admin_user
from app.models.franchise import Franchise, Table
from app.models.stock import StockItem
from app.models.user import User, UserRole
from app.models.voucher import Voucher
from app.schemas.voucher import VoucherCreate, VoucherResponse, VoucherValidate, VoucherValidateResponse
from app.services.order_service import get_franchise_order_stats

router = APIRouter()


# ─── Franchise management ───


@router.get("/franchises")
async def list_franchises(
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List all franchise locations."""
    result = await db.execute(select(Franchise).order_by(Franchise.id))
    franchises = result.scalars().all()
    return [
        {
            "id": f.id,
            "name": f.name,
            "address": f.address,
            "city": f.city,
            "lat": f.lat,
            "lng": f.lng,
            "phone": f.phone,
            "is_active": f.is_active,
            "opening_time": f.opening_time,
            "closing_time": f.closing_time,
        }
        for f in franchises
    ]


@router.get("/franchises/{franchise_id}/stats")
async def get_franchise_stats(
    franchise_id: int,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Get order statistics for a franchise."""
    return await get_franchise_order_stats(db, franchise_id)


@router.get("/franchises/{franchise_id}/tables")
async def list_tables(
    franchise_id: int,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List all tables for a franchise."""
    result = await db.execute(
        select(Table)
        .where(Table.franchise_id == franchise_id)
        .order_by(Table.table_number)
    )
    tables = result.scalars().all()
    return [
        {
            "id": t.id,
            "franchise_id": t.franchise_id,
            "table_number": t.table_number,
            "seats": t.seats,
            "qr_code_data": t.qr_code_data,
            "is_available": t.is_available,
        }
        for t in tables
    ]


@router.patch("/tables/{table_id}")
async def update_table(
    table_id: int,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    seats: int | None = None,
    is_available: bool | None = None,
):
    """Update a table's details."""
    result = await db.execute(select(Table).where(Table.id == table_id))
    table = result.scalar_one_or_none()
    if not table:
        raise HTTPException(status_code=404, detail="Table not found")

    if seats is not None:
        table.seats = seats
    if is_available is not None:
        table.is_available = is_available

    await db.flush()
    await db.refresh(table)
    return {
        "id": table.id,
        "table_number": table.table_number,
        "seats": table.seats,
        "is_available": table.is_available,
    }


# ─── Stock management ───


@router.get("/stock/{franchise_id}")
async def list_stock(
    franchise_id: int,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    low_stock_only: bool = Query(False),
):
    """List stock items for a franchise."""
    query = select(StockItem).where(StockItem.franchise_id == franchise_id)
    if low_stock_only:
        query = query.where(StockItem.quantity <= StockItem.low_stock_threshold)
    query = query.order_by(StockItem.name)

    result = await db.execute(query)
    items = result.scalars().all()
    return [
        {
            "id": s.id,
            "franchise_id": s.franchise_id,
            "name": s.name,
            "quantity": s.quantity,
            "unit": s.unit,
            "low_stock_threshold": s.low_stock_threshold,
            "is_low_stock": s.is_low_stock,
            "last_restocked": s.last_restocked.isoformat() if s.last_restocked else None,
        }
        for s in items
    ]


@router.post("/stock/{franchise_id}")
async def create_stock_item(
    franchise_id: int,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    name: str = Query(...),
    quantity: float = Query(0.0),
    unit: str = Query("kg"),
    low_stock_threshold: float = Query(10.0),
):
    """Add a new stock item."""
    item = StockItem(
        franchise_id=franchise_id,
        name=name,
        quantity=quantity,
        unit=unit,
        low_stock_threshold=low_stock_threshold,
        last_restocked=datetime.now(timezone.utc),
    )
    db.add(item)
    await db.flush()
    await db.refresh(item)
    return {
        "id": item.id,
        "name": item.name,
        "quantity": item.quantity,
        "unit": item.unit,
    }


@router.patch("/stock/items/{item_id}/restock")
async def restock_item(
    item_id: int,
    quantity: float,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Restock an item (add quantity)."""
    result = await db.execute(select(StockItem).where(StockItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Stock item not found")

    item.quantity += quantity
    item.last_restocked = datetime.now(timezone.utc)
    await db.flush()
    await db.refresh(item)

    return {
        "id": item.id,
        "name": item.name,
        "quantity": item.quantity,
        "unit": item.unit,
        "last_restocked": item.last_restocked.isoformat(),
    }


# ─── Voucher management ───


@router.get("/vouchers", response_model=list[VoucherResponse])
async def list_vouchers(
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    active_only: bool = Query(False),
):
    """List all vouchers."""
    query = select(Voucher)
    if active_only:
        query = query.where(Voucher.is_active == True)  # noqa: E712
    query = query.order_by(Voucher.created_at.desc())

    result = await db.execute(query)
    vouchers = result.scalars().all()
    return [VoucherResponse.model_validate(v) for v in vouchers]


@router.post("/vouchers", response_model=VoucherResponse, status_code=201)
async def create_voucher(
    data: VoucherCreate,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create a new voucher."""
    # Check code uniqueness
    existing = await db.execute(
        select(Voucher).where(Voucher.code == data.code)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Voucher code already exists")

    voucher = Voucher(**data.model_dump())
    db.add(voucher)
    await db.flush()
    await db.refresh(voucher)
    return VoucherResponse.model_validate(voucher)


@router.delete("/vouchers/{voucher_id}", status_code=204)
async def delete_voucher(
    voucher_id: int,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Deactivate a voucher."""
    result = await db.execute(select(Voucher).where(Voucher.id == voucher_id))
    voucher = result.scalar_one_or_none()
    if not voucher:
        raise HTTPException(status_code=404, detail="Voucher not found")
    voucher.is_active = False
    await db.flush()


@router.post("/vouchers/validate", response_model=VoucherValidateResponse)
async def validate_voucher(
    data: VoucherValidate,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Validate a voucher code and calculate discount."""
    from app.services.order_service import calculate_voucher_discount

    discount, voucher = await calculate_voucher_discount(db, data.code, data.order_total)

    if not voucher:
        return VoucherValidateResponse(
            valid=False,
            message="Invalid or expired voucher code",
            discount_amount=0.0,
            final_total=data.order_total,
        )

    if discount == 0:
        return VoucherValidateResponse(
            valid=False,
            message=f"Minimum order of Rp {voucher.min_order:,.0f} required",
            discount_amount=0.0,
            final_total=data.order_total,
        )

    return VoucherValidateResponse(
        valid=True,
        message=f"Voucher applied! You save Rp {discount:,.0f}",
        discount_amount=discount,
        final_total=data.order_total - discount,
    )


# ─── User management ───


@router.get("/users")
async def list_users(
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    role: str | None = Query(None),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    """List all users (admin only)."""
    query = select(User)
    if role:
        try:
            query = query.where(User.role == UserRole(role))
        except ValueError as err:
            raise HTTPException(status_code=400, detail="Invalid role filter") from err
    query = query.order_by(User.created_at.desc()).limit(limit).offset(offset)

    result = await db.execute(query)
    users = result.scalars().all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "name": u.name,
            "phone": u.phone,
            "role": u.role.value if hasattr(u.role, "value") else u.role,
            "is_active": u.is_active,
            "created_at": u.created_at.isoformat(),
        }
        for u in users
    ]
