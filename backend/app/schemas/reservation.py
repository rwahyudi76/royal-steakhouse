from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class ReservationCreate(BaseModel):
    franchise_id: int
    reservation_date: date
    time_slot: str
    guests: int
    area: str = "main_dining"
    # M-10: Limit text field lengths
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: EmailStr
    phone: str | None = Field(None, max_length=20)
    special_requests: str | None = Field(None, max_length=1000)

    @field_validator("guests")
    @classmethod
    def validate_guests(cls, v: int) -> int:
        if v < 1 or v > 20:
            raise ValueError("Guests must be between 1 and 20")
        return v

    @field_validator("time_slot")
    @classmethod
    def validate_time_slot(cls, v: str) -> str:
        try:
            h, m = v.split(":")
            if not (0 <= int(h) <= 23 and 0 <= int(m) <= 59):
                raise ValueError
        except (ValueError, AttributeError):
            # M-12: B904 — chain exception properly
            raise ValueError("Time slot must be in HH:MM format") from None
        return v

    @field_validator("area")
    @classmethod
    def validate_area(cls, v: str) -> str:
        valid = ["main_dining", "lounge", "terrace", "chefs_counter"]
        if v not in valid:
            raise ValueError(f"Invalid area. Must be one of: {', '.join(valid)}")
        return v


class ReservationResponse(BaseModel):
    id: int
    user_id: int | None = None
    franchise_id: int
    franchise_name: str | None = None
    reservation_date: date
    time_slot: str
    guests: int
    area: str
    first_name: str
    last_name: str
    email: str
    phone: str | None = None
    special_requests: str | None = None
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ReservationStatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        valid = ["pending", "confirmed", "cancelled", "completed", "no_show"]
        if v not in valid:
            raise ValueError(f"Invalid status. Must be one of: {', '.join(valid)}")
        return v


class AvailabilityQuery(BaseModel):
    franchise_id: int
    reservation_date: date
    guests: int
    area: str = "main_dining"


class TimeSlotAvailability(BaseModel):
    time_slot: str
    available: bool
    remaining_capacity: int
