from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_admin_user, get_current_user, get_optional_user
from app.models.franchise import Franchise
from app.models.reservation import Reservation, ReservationArea, ReservationStatus
from app.models.user import User
from app.schemas.reservation import (
    ReservationCreate,
    ReservationResponse,
    ReservationStatusUpdate,
    TimeSlotAvailability,
)

router = APIRouter()

# Max reservations per time slot per area
SLOT_CAPACITY = {
    "main_dining": 15,
    "lounge": 8,
    "terrace": 10,
    "chefs_counter": 4,
}

# Available time slots (every 30 min from 10:00 to 21:00)
TIME_SLOTS = [
    f"{h:02d}:{m:02d}"
    for h in range(10, 22)
    for m in (0, 30)
]


def _build_reservation_response(
    reservation: Reservation, franchise_name: str | None = None
) -> ReservationResponse:
    return ReservationResponse(
        id=reservation.id,
        user_id=reservation.user_id,
        franchise_id=reservation.franchise_id,
        franchise_name=franchise_name,
        reservation_date=reservation.reservation_date,
        time_slot=reservation.time_slot,
        guests=reservation.guests,
        area=reservation.area.value if hasattr(reservation.area, "value") else reservation.area,
        first_name=reservation.first_name,
        last_name=reservation.last_name,
        email=reservation.email,
        phone=reservation.phone,
        special_requests=reservation.special_requests,
        status=(
            reservation.status.value
            if hasattr(reservation.status, "value")
            else reservation.status
        ),
        created_at=reservation.created_at,
    )


@router.post("", response_model=ReservationResponse, status_code=status.HTTP_201_CREATED)
async def create_reservation(
    data: ReservationCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User | None, Depends(get_optional_user)] = None,
):
    """Create a new reservation. Authentication is optional."""
    # Verify franchise exists
    result = await db.execute(
        select(Franchise).where(Franchise.id == data.franchise_id, Franchise.is_active.is_(True))
    )
    franchise = result.scalar_one_or_none()
    if not franchise:
        raise HTTPException(status_code=404, detail="Franchise location not found")

    # Validate date is not in the past
    if data.reservation_date < date.today():
        raise HTTPException(status_code=400, detail="Cannot book in the past")

    # Check availability for the time slot
    area_capacity = SLOT_CAPACITY.get(data.area, 10)
    existing_count = await db.execute(
        select(func.count(Reservation.id)).where(
            Reservation.franchise_id == data.franchise_id,
            Reservation.reservation_date == data.reservation_date,
            Reservation.time_slot == data.time_slot,
            Reservation.area == ReservationArea(data.area),
            Reservation.status.in_([
                ReservationStatus.pending,
                ReservationStatus.confirmed,
            ]),
        )
    )
    count = existing_count.scalar() or 0
    if count >= area_capacity:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"No availability for {data.area} at {data.time_slot}",
        )

    reservation = Reservation(
        user_id=current_user.id if current_user else None,
        franchise_id=data.franchise_id,
        reservation_date=data.reservation_date,
        time_slot=data.time_slot,
        guests=data.guests,
        area=ReservationArea(data.area),
        first_name=data.first_name,
        last_name=data.last_name,
        email=data.email,
        phone=data.phone,
        special_requests=data.special_requests,
        status=ReservationStatus.pending,
    )
    db.add(reservation)
    await db.flush()
    await db.refresh(reservation)

    return _build_reservation_response(reservation, franchise.name)


@router.get("/availability", response_model=list[TimeSlotAvailability])
async def check_availability(
    franchise_id: int,
    reservation_date: date,
    db: Annotated[AsyncSession, Depends(get_db)],
    guests: int = Query(2, ge=1, le=20),
    area: str = Query("main_dining"),
):
    """Check available time slots for a given date and area."""
    area_capacity = SLOT_CAPACITY.get(area, 10)

    # Count existing reservations per slot
    result = await db.execute(
        select(
            Reservation.time_slot,
            func.count(Reservation.id).label("count"),
        )
        .where(
            Reservation.franchise_id == franchise_id,
            Reservation.reservation_date == reservation_date,
            Reservation.area == ReservationArea(area),
            Reservation.status.in_([
                ReservationStatus.pending,
                ReservationStatus.confirmed,
            ]),
        )
        .group_by(Reservation.time_slot)
    )
    booked = {row.time_slot: row.count for row in result.all()}

    slots = []
    for slot in TIME_SLOTS:
        used = booked.get(slot, 0)
        remaining = area_capacity - used
        slots.append(
            TimeSlotAvailability(
                time_slot=slot,
                available=remaining > 0,
                remaining_capacity=max(remaining, 0),
            )
        )

    return slots


# H-03: Reservation detail requires auth, verifies ownership
@router.get("/{reservation_id}", response_model=ReservationResponse)
async def get_reservation(
    reservation_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    """Get reservation details (authenticated, owner or admin only)."""
    result = await db.execute(
        select(Reservation).where(Reservation.id == reservation_id)
    )
    reservation = result.scalar_one_or_none()
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")

    # Verify ownership or admin
    from app.models.user import UserRole
    if (
        current_user.role == UserRole.customer
        and reservation.user_id != current_user.id
    ):
        raise HTTPException(status_code=403, detail="Not authorized to view this reservation")

    # Get franchise name
    f_result = await db.execute(
        select(Franchise.name).where(Franchise.id == reservation.franchise_id)
    )
    franchise_name = f_result.scalar_one_or_none()

    return _build_reservation_response(reservation, franchise_name)


# M-04: Fixed N+1 — use JOIN to fetch franchise names in one query
@router.get("", response_model=list[ReservationResponse])
async def list_reservations(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    franchise_id: Annotated[int | None, Query()] = None,
    reservation_date: Annotated[date | None, Query()] = None,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    """List reservations. Customers see their own; admin sees all."""
    from app.models.user import UserRole

    query = select(Reservation, Franchise.name.label("franchise_name")).outerjoin(
        Franchise, Franchise.id == Reservation.franchise_id
    )

    if current_user.role == UserRole.customer:
        query = query.where(Reservation.user_id == current_user.id)
    else:
        if franchise_id:
            query = query.where(Reservation.franchise_id == franchise_id)
        if reservation_date:
            query = query.where(Reservation.reservation_date == reservation_date)

    query = query.order_by(
        Reservation.reservation_date.desc(), Reservation.time_slot.desc()
    ).limit(limit).offset(offset)

    result = await db.execute(query)
    rows = result.all()

    return [
        _build_reservation_response(row.Reservation, row.franchise_name)
        for row in rows
    ]


@router.patch("/{reservation_id}/status", response_model=ReservationResponse)
async def update_reservation_status(
    reservation_id: int,
    body: ReservationStatusUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[User, Depends(get_admin_user)],
):
    """Update reservation status (admin only)."""
    result = await db.execute(
        select(Reservation).where(Reservation.id == reservation_id)
    )
    reservation = result.scalar_one_or_none()
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")

    reservation.status = ReservationStatus(body.status)
    await db.flush()
    await db.refresh(reservation)

    f_result = await db.execute(
        select(Franchise.name).where(Franchise.id == reservation.franchise_id)
    )
    fname = f_result.scalar_one_or_none()

    return _build_reservation_response(reservation, fname)


@router.delete("/{reservation_id}", status_code=204)
async def cancel_reservation(
    reservation_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    """Cancel a reservation (own reservation or admin)."""
    from app.models.user import UserRole

    result = await db.execute(
        select(Reservation).where(Reservation.id == reservation_id)
    )
    reservation = result.scalar_one_or_none()
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")

    if current_user.role != UserRole.admin and reservation.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to cancel this reservation")

    reservation.status = ReservationStatus.cancelled
    await db.flush()
