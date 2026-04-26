from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator


class ReviewCreate(BaseModel):
    menu_item_id: int
    order_id: int | None = None
    rating: int
    comment: str | None = None
    photo_url: str | None = None

    @field_validator("rating")
    @classmethod
    def validate_rating(cls, v: int) -> int:
        if not 1 <= v <= 5:
            raise ValueError("Rating must be between 1 and 5")
        return v


class ReviewResponse(BaseModel):
    id: int
    user_id: int
    user_name: str | None = None
    menu_item_id: int
    menu_item_name: str | None = None
    order_id: int | None = None
    rating: int
    comment: str | None = None
    photo_url: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ReviewSummary(BaseModel):
    menu_item_id: int
    menu_item_name: str
    avg_rating: float
    total_reviews: int
    rating_distribution: dict[int, int]
