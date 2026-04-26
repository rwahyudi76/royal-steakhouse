import hashlib
import logging

import midtransclient
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.order import Order, PaymentStatus

logger = logging.getLogger(__name__)
settings = get_settings()


def get_midtrans_snap() -> midtransclient.Snap:
    return midtransclient.Snap(
        is_production=settings.midtrans_is_production,
        server_key=settings.midtrans_server_key,
        client_key=settings.midtrans_client_key,
    )


def verify_midtrans_signature(notification_data: dict) -> bool:
    """Verify Midtrans webhook signature using SHA512.

    Signature = SHA512(order_id + status_code + gross_amount + server_key)
    """
    order_id = notification_data.get("order_id", "")
    status_code = notification_data.get("status_code", "")
    gross_amount = notification_data.get("gross_amount", "")
    signature_key = notification_data.get("signature_key", "")

    if not all([order_id, status_code, gross_amount, signature_key]):
        return False

    raw = f"{order_id}{status_code}{gross_amount}{settings.midtrans_server_key}"
    expected = hashlib.sha512(raw.encode("utf-8")).hexdigest()
    return expected == signature_key


async def create_snap_token(db: AsyncSession, order: Order) -> str:
    """Generate Midtrans Snap token for payment."""
    snap = get_midtrans_snap()

    # Build item details for Midtrans
    item_details = []
    for oi in order.items:
        item_details.append({
            "id": str(oi.menu_item_id),
            "price": int(oi.unit_price),
            "quantity": oi.quantity,
            "name": (
                oi.menu_item.name[:50] if oi.menu_item else f"Item #{oi.menu_item_id}"
            ),
        })

    # Add tax as line item
    if order.tax_amount > 0:
        item_details.append({
            "id": "TAX",
            "price": int(order.tax_amount),
            "quantity": 1,
            "name": "PPN 11%",
        })

    # Add discount as negative line item
    if order.discount_amount > 0:
        item_details.append({
            "id": "DISCOUNT",
            "price": -int(order.discount_amount),
            "quantity": 1,
            "name": f"Discount ({order.voucher_code})",
        })

    transaction_data = {
        "transaction_details": {
            "order_id": order.order_number,
            "gross_amount": int(order.total_amount),
        },
        "item_details": item_details,
        "callbacks": {
            "finish": f"{settings.frontend_url}/order/{order.order_number}/status",
        },
    }

    # Add customer details if user is known
    if order.user:
        transaction_data["customer_details"] = {
            "first_name": order.user.name,
            "email": order.user.email,
            "phone": order.user.phone or "",
        }
    elif order.guest_name:
        transaction_data["customer_details"] = {
            "first_name": order.guest_name,
        }

    snap_response = snap.create_transaction(transaction_data)
    snap_token = snap_response["token"]

    # Store snap token on order
    order.snap_token = snap_token
    order.payment_status = PaymentStatus.pending
    await db.flush()

    return snap_token


async def handle_payment_notification(
    db: AsyncSession, notification_data: dict
) -> Order | None:
    """Handle Midtrans payment notification webhook."""
    from sqlalchemy import select

    # C-02: Verify Midtrans signature
    if not verify_midtrans_signature(notification_data):
        logger.warning(
            "Invalid Midtrans signature for order_id=%s",
            notification_data.get("order_id"),
        )
        return None

    order_id = notification_data.get("order_id")
    transaction_status = notification_data.get("transaction_status")
    fraud_status = notification_data.get("fraud_status", "accept")

    if not order_id:
        return None

    result = await db.execute(
        select(Order).where(Order.order_number == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        return None

    order.payment_id = notification_data.get("transaction_id")

    if transaction_status == "capture":
        if fraud_status == "accept":
            order.payment_status = PaymentStatus.paid
        else:
            order.payment_status = PaymentStatus.failed
    elif transaction_status == "settlement":
        order.payment_status = PaymentStatus.paid
    elif transaction_status in ("cancel", "deny", "expire"):
        order.payment_status = PaymentStatus.failed
    elif transaction_status == "pending":
        order.payment_status = PaymentStatus.pending
    elif transaction_status == "refund":
        order.payment_status = PaymentStatus.refunded

    await db.flush()
    return order
