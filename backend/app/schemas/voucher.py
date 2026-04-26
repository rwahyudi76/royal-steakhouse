from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator


class VoucherCreate(BaseModel):
    code: str
    discount_type: str
    discount_value: float
    min_order: float = 0.0
    max_discount: float | None = None
    max_uses: int = 100
    valid_from: datetime
    valid_until: datetime

    @field_validator("discount_type")
    @classmethod
    def validate_discount_type(cls, v: str) -> str:
        if v not in ["percentage", "fixed"]:
            raise ValueError("Discount type must be 'percentage' or 'fixed'")
        return v

    @field_validator("discount_value")
    @classmethod
    def validate_discount_value(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("Discount value must be positive")
        return v


class VoucherResponse(BaseModel):
    id: int
    code: str
    discount_type: str
    discount_value: float
    min_order: float
    max_discount: float | None = None
    max_uses: int
    used_count: int
    valid_from: datetime
    valid_until: datetime
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class VoucherValidate(BaseModel):
    code: str
    order_total: float


class VoucherValidateResponse(BaseModel):
    valid: bool
    message: str
    discount_amount: float = 0.0
    final_total: float = 0.0
