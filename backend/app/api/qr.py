import base64
import io
import json
from typing import Annotated

import qrcode
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_admin_user
from app.models.franchise import Franchise, Table
from app.models.user import User

router = APIRouter()


def _build_qr_data(table: Table) -> str:
    """Build QR code data payload for a table."""
    return json.dumps({
        "type": "royal_steakhouse_table",
        "franchise_id": table.franchise_id,
        "table_id": table.id,
        "table_number": table.table_number,
        "url": f"https://royalsteakhouse.id/order?franchise={table.franchise_id}&table={table.id}",
    })


def generate_qr_image(data: str) -> io.BytesIO:
    """Generate a QR code image as bytes."""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
    )
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")

    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    buffer.seek(0)
    return buffer


# H-04: Read-only GET endpoint (no DB writes)
@router.get("/table/{table_id}")
async def get_table_qr(
    table_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    output_format: str = Query("image", alias="format", description="Output format: 'image' or 'json'"),
):
    """Generate QR code for a table (read-only, no DB write)."""
    result = await db.execute(select(Table).where(Table.id == table_id))
    table = result.scalar_one_or_none()
    if not table:
        raise HTTPException(status_code=404, detail="Table not found")

    qr_data = _build_qr_data(table)

    if output_format == "json":
        buffer = generate_qr_image(qr_data)
        b64 = base64.b64encode(buffer.getvalue()).decode("utf-8")
        return {
            "table_id": table.id,
            "table_number": table.table_number,
            "franchise_id": table.franchise_id,
            "qr_data": qr_data,
            "qr_image_base64": f"data:image/png;base64,{b64}",
        }

    buffer = generate_qr_image(qr_data)
    return StreamingResponse(
        buffer,
        media_type="image/png",
        headers={
            "Content-Disposition": f"inline; filename=table-{table.table_number}-qr.png"
        },
    )


# H-04: Admin-only POST endpoint for persisting QR data
@router.post("/table/{table_id}/generate")
async def generate_and_store_table_qr(
    table_id: int,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Generate and persist QR code data for a table (admin only)."""
    result = await db.execute(select(Table).where(Table.id == table_id))
    table = result.scalar_one_or_none()
    if not table:
        raise HTTPException(status_code=404, detail="Table not found")

    qr_data = _build_qr_data(table)
    table.qr_code_data = qr_data
    await db.flush()

    buffer = generate_qr_image(qr_data)
    b64 = base64.b64encode(buffer.getvalue()).decode("utf-8")

    return {
        "table_id": table.id,
        "table_number": table.table_number,
        "franchise_id": table.franchise_id,
        "qr_data": qr_data,
        "qr_image_base64": f"data:image/png;base64,{b64}",
    }


@router.get("/franchise/{franchise_id}/all")
async def get_all_table_qrs(
    franchise_id: int,
    admin: Annotated[User, Depends(get_admin_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Generate QR codes for all tables in a franchise (admin only). Persists QR data."""
    result = await db.execute(
        select(Table)
        .where(Table.franchise_id == franchise_id)
        .order_by(Table.table_number)
    )
    tables = result.scalars().all()

    if not tables:
        raise HTTPException(status_code=404, detail="No tables found for this franchise")

    f_result = await db.execute(
        select(Franchise.name).where(Franchise.id == franchise_id)
    )
    franchise_name = f_result.scalar_one_or_none() or "Unknown"

    qr_codes = []
    for table in tables:
        qr_data = _build_qr_data(table)
        table.qr_code_data = qr_data

        buffer = generate_qr_image(qr_data)
        b64 = base64.b64encode(buffer.getvalue()).decode("utf-8")

        qr_codes.append({
            "table_id": table.id,
            "table_number": table.table_number,
            "seats": table.seats,
            "qr_image_base64": f"data:image/png;base64,{b64}",
        })

    await db.flush()

    return {
        "franchise_id": franchise_id,
        "franchise_name": franchise_name,
        "tables": qr_codes,
    }
