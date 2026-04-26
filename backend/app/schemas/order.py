from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class OrderItemCreate(BaseModel):
    menu_item_id: int
    # M-05: Enforce quantity limit 1-100
    quantity: int = Field(1, ge=1, le=100)
    # M-10: Limit notes length
    notes: str | None = Field(None, max_length=500)


class OrderItemResponse(BaseModel):
    id: int
    menu_item_id: int
    menu_item_name: str | None = None
    quantity: int
    unit_price: float
    total_price: float
    status: str
    notes: str | None = None
    cooking_start_at: datetime | None = None
    estimated_done_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class OrderCreate(BaseModel):
    franchise_id: int
    table_id: int | None = None
    items: list[OrderItemCreate]
    # M-10: Limit text field lengths
    special_requests: str | None = Field(None, max_length=1000)
    guest_name: str | None = Field(None, max_length=255)
    voucher_code: str | None = Field(None, max_length=50)


class OrderResponse(BaseModel):
    id: int
    order_number: str
    franchise_id: int
    table_id: int | None = None
    user_id: int | None = None
    status: str
    payment_status: str
    subtotal: float
    discount_amount: float
    tax_amount: float
    total_amount: float
    voucher_code: str | None = None
    special_requests: str | None = None
    guest_name: str | None = None
    snap_token: str | None = None
    estimated_ready_at: datetime | None = None
    items: list[OrderItemResponse] = []
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OrderStatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        valid = ["pending", "confirmed", "preparing", "ready", "served", "paid", "cancelled"]
        if v not in valid:
            raise ValueError(f"Invalid status. Must be one of: {', '.join(valid)}")
        return v


class OrderItemStatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        valid = ["pending", "preparing", "ready", "served"]
        if v not in valid:
            raise ValueError(f"Invalid status. Must be one of: {', '.join(valid)}")
        return v


class CoursePacingResponse(BaseModel):
    order_id: int
    order_number: str
    table_number: int | None = None
    items: list[dict]
    max_cooking_time_min: int
    estimated_ready_at: datetime | None = None
    pacing_plan: list[dict]
