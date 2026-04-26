from fastapi import APIRouter

from app.api.admin import router as admin_router
from app.api.analytics import router as analytics_router
from app.api.auth import router as auth_router
from app.api.chatbot import router as chatbot_router
from app.api.menu import router as menu_router
from app.api.orders import router as orders_router
from app.api.qr import router as qr_router
from app.api.reservations import router as reservations_router
from app.api.reviews import router as reviews_router

api_router = APIRouter()

api_router.include_router(auth_router, prefix="/auth", tags=["Authentication"])
api_router.include_router(menu_router, prefix="/menu", tags=["Menu"])
api_router.include_router(orders_router, prefix="/orders", tags=["Orders"])
api_router.include_router(reviews_router, prefix="/reviews", tags=["Reviews"])
api_router.include_router(reservations_router, prefix="/reservations", tags=["Reservations"])
api_router.include_router(admin_router, prefix="/admin", tags=["Admin"])
api_router.include_router(qr_router, prefix="/qr", tags=["QR Codes"])
api_router.include_router(chatbot_router, prefix="/chatbot", tags=["Chatbot"])
api_router.include_router(analytics_router, prefix="/analytics", tags=["Analytics"])
