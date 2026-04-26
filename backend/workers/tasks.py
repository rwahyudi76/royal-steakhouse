"""
Celery worker tasks for Royal Steakhouse.
Handles background jobs: cooking timers, notifications, report generation.
"""

import logging
from datetime import datetime, timezone

from app.config import get_settings
from celery import Celery

logger = logging.getLogger(__name__)

settings = get_settings()

celery_app = Celery(
    "royal_steakhouse",
    broker=settings.rabbitmq_url,
    backend=settings.redis_url,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
)


@celery_app.task(name="tasks.cooking_timer_alert")
def cooking_timer_alert(
    order_id: int,
    order_item_id: int,
    item_name: str,
    cooking_duration_min: int,
):
    """
    Background task to track cooking timers.
    When an item should start cooking (based on pacing), this task fires
    and can trigger a notification to the kitchen display.
    """
    logger.info(
        "Cooking timer: Order #%d - Item '%s' (#%d): Start cooking now! Duration: %d min",
        order_id, item_name, order_item_id, cooking_duration_min,
    )
    # In production, this would push a WebSocket notification
    # or update the order item status via the API
    return {
        "order_id": order_id,
        "order_item_id": order_item_id,
        "item_name": item_name,
        "action": "start_cooking",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@celery_app.task(name="tasks.send_order_confirmation")
def send_order_confirmation(
    order_number: str,
    customer_email: str | None,
    customer_name: str | None,
    total_amount: float,
):
    """
    Send order confirmation notification.
    In production, this would send email/SMS/push notification.
    """
    logger.info(
        "Order confirmation: %s for %s - Total: Rp %.0f",
        order_number, customer_name or "Guest", total_amount,
    )
    if customer_email:
        logger.info("  -> Would send email to %s", customer_email)
    return {
        "order_number": order_number,
        "notification_sent": True,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@celery_app.task(name="tasks.send_reservation_confirmation")
def send_reservation_confirmation(
    reservation_id: int,
    email: str,
    first_name: str,
    last_name: str,
    date: str,
    time_slot: str,
    guests: int,
    franchise_name: str,
):
    """Send reservation confirmation email."""
    logger.info(
        "Reservation confirmation: #%d for %s %s at %s on %s at %s (%d guests)",
        reservation_id, first_name, last_name, franchise_name, date, time_slot, guests,
    )
    logger.info("  -> Would send email to %s", email)
    return {
        "reservation_id": reservation_id,
        "notification_sent": True,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@celery_app.task(name="tasks.check_low_stock")
def check_low_stock(franchise_id: int):
    """
    Periodic task to check stock levels and alert if low.
    Should be scheduled via Celery Beat.
    """
    logger.info("Low stock check: Checking stock for franchise #%d", franchise_id)
    # In production: query DB, check thresholds, send alerts
    return {
        "franchise_id": franchise_id,
        "checked_at": datetime.now(timezone.utc).isoformat(),
    }


@celery_app.task(name="tasks.generate_daily_report")
def generate_daily_report(franchise_id: int, date_str: str):
    """
    Generate end-of-day report for a franchise.
    Includes revenue, orders, popular items, etc.
    """
    logger.info(
        "Daily report: Generating report for franchise #%d on %s",
        franchise_id, date_str,
    )
    # In production: query analytics, generate PDF, store/email
    return {
        "franchise_id": franchise_id,
        "date": date_str,
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }


# Celery Beat schedule (periodic tasks)
celery_app.conf.beat_schedule = {
    "check-low-stock-franchise-1": {
        "task": "tasks.check_low_stock",
        "schedule": 3600.0,  # Every hour
        "args": (1,),
    },
    "check-low-stock-franchise-2": {
        "task": "tasks.check_low_stock",
        "schedule": 3600.0,
        "args": (2,),
    },
}
