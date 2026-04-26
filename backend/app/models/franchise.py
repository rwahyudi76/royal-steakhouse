from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Franchise(Base):
    __tablename__ = "franchises"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    address: Mapped[str] = mapped_column(Text, nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    lng: Mapped[float | None] = mapped_column(Float, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    opening_time: Mapped[str] = mapped_column(String(5), default="10:00", nullable=False)
    closing_time: Mapped[str] = mapped_column(String(5), default="22:00", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    # Relationships
    tables: Mapped[list["Table"]] = relationship(back_populates="franchise", lazy="selectin")
    orders: Mapped[list["Order"]] = relationship(back_populates="franchise", lazy="selectin")
    stock_items: Mapped[list["StockItem"]] = relationship(
        back_populates="franchise", lazy="selectin"
    )
    reservations: Mapped[list["Reservation"]] = relationship(
        back_populates="franchise", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<Franchise id={self.id} name={self.name}>"


class Table(Base):
    __tablename__ = "tables"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    franchise_id: Mapped[int] = mapped_column(
        ForeignKey("franchises.id", ondelete="CASCADE"), nullable=False, index=True
    )
    table_number: Mapped[int] = mapped_column(Integer, nullable=False)
    seats: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    qr_code_data: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    franchise: Mapped["Franchise"] = relationship(back_populates="tables")
    orders: Mapped[list["Order"]] = relationship(back_populates="table", lazy="selectin")

    def __repr__(self) -> str:
        return f"<Table id={self.id} number={self.table_number}>"


from app.models.order import Order  # noqa: E402, F811
from app.models.reservation import Reservation  # noqa: E402, F811
from app.models.stock import StockItem  # noqa: E402, F811
