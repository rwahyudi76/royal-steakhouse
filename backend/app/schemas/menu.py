from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator


class MenuCategoryBase(BaseModel):
    name: str
    display_order: int = 0
    description: str | None = None
    image_url: str | None = None


class MenuCategoryCreate(MenuCategoryBase):
    pass


class MenuCategoryUpdate(BaseModel):
    name: str | None = None
    display_order: int | None = None
    description: str | None = None
    image_url: str | None = None


class MenuCategoryResponse(MenuCategoryBase):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MenuItemBase(BaseModel):
    name: str
    description: str | None = None
    price: float
    image_url: str | None = None
    cooking_duration_min: int = 15
    is_available: bool = True
    is_featured: bool = False
    spice_level: int = 0

    @field_validator("price")
    @classmethod
    def validate_price(cls, v: float) -> float:
        if v < 0:
            raise ValueError("Price cannot be negative")
        return v

    @field_validator("cooking_duration_min")
    @classmethod
    def validate_cooking_duration(cls, v: int) -> int:
        if v < 1:
            raise ValueError("Cooking duration must be at least 1 minute")
        return v


class MenuItemCreate(MenuItemBase):
    category_id: int


class MenuItemUpdate(BaseModel):
    category_id: int | None = None
    name: str | None = None
    description: str | None = None
    price: float | None = None
    image_url: str | None = None
    cooking_duration_min: int | None = None
    is_available: bool | None = None
    is_featured: bool | None = None
    spice_level: int | None = None


class MenuItemResponse(MenuItemBase):
    id: int
    category_id: int
    category_name: str | None = None
    avg_rating: float | None = None
    review_count: int = 0
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MenuCategoryWithItems(MenuCategoryResponse):
    items: list[MenuItemResponse] = []
