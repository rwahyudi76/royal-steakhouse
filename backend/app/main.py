import json
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.api import api_router
from app.config import get_settings
from app.dependencies import decode_token
from app.reqtrace import ReqTraceMiddleware
from app.websocket.kitchen import kitchen_ws_manager

logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown events."""
    # Startup
    logger.info("Starting %s API...", settings.app_name)
    logger.info("Environment: %s", settings.app_env)
    logger.info("Database: %s:%s/%s", settings.db_host, settings.db_port, settings.db_name)
    yield
    # Shutdown — L-06: graceful WebSocket shutdown
    logger.info("Shutting down %s API...", settings.app_name)
    await kitchen_ws_manager.close_all()


app = FastAPI(
    title=settings.app_name,
    description="Premium steakhouse restaurant management API with QR ordering, kitchen display, and AI chatbot.",
    version="1.0.0",
    docs_url="/docs" if settings.debug else None,
    redoc_url="/redoc" if settings.debug else None,
    lifespan=lifespan,
)

# reqtrace: per-request tracing + N+1 detection
app.add_middleware(ReqTraceMiddleware)

# M-01: CORS — explicit methods and headers instead of wildcards
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With"],
)

# API routes
app.include_router(api_router, prefix=settings.api_prefix)


# --- WebSocket JWT validation helper ---

def _validate_ws_token(token: str | None) -> dict | None:
    """Validate a JWT token for WebSocket connections. Returns payload or None."""
    if not token:
        return None
    try:
        payload = decode_token(token)
        if payload.get("type") != "access":
            return None
        return payload
    except Exception:
        return None


# --- WebSocket endpoints ---


@app.websocket("/ws/kitchen/{franchise_id}")
async def kitchen_websocket(
    websocket: WebSocket,
    franchise_id: int,
    token: str | None = Query(None),
):
    """
    WebSocket for kitchen display.
    Requires JWT token via query param ?token=xxx.
    Kitchen staff connects to receive real-time order updates for their franchise.
    """
    # H-01: Validate JWT on WebSocket connect
    payload = _validate_ws_token(token)
    if not payload:
        await websocket.close(code=4001, reason="Authentication required")
        return

    role = payload.get("role", "")
    if role not in ("kitchen_staff", "admin"):
        await websocket.close(code=4003, reason="Kitchen staff or admin access required")
        return

    await kitchen_ws_manager.connect_kitchen(websocket, franchise_id)
    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                msg_type = msg.get("type")

                if msg_type == "ping":
                    await websocket.send_json({"type": "pong"})

                elif msg_type == "request_refresh":
                    from app.database import async_session_factory
                    from app.services.kitchen_service import get_kitchen_queue, get_kitchen_stats

                    async with async_session_factory() as db:
                        queue = await get_kitchen_queue(db, franchise_id)
                        stats = await get_kitchen_stats(db, franchise_id)

                    await websocket.send_json({
                        "type": "kitchen_refresh",
                        "data": {
                            "queue": queue,
                            "stats": stats,
                        },
                    })

            except json.JSONDecodeError:
                await websocket.send_json({
                    "type": "error",
                    "message": "Invalid JSON",
                })
    except WebSocketDisconnect:
        await kitchen_ws_manager.disconnect_kitchen(websocket, franchise_id)


@app.websocket("/ws/order/{order_number}")
async def order_tracking_websocket(websocket: WebSocket, order_number: str):
    """
    WebSocket for customer order tracking.
    Customers connect to receive real-time updates on their order status.
    """
    await kitchen_ws_manager.connect_order_tracking(websocket, order_number)
    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                if msg.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        await kitchen_ws_manager.disconnect_order_tracking(websocket, order_number)


# --- Health check ---


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": settings.app_name,
        "version": "1.0.0",
    }


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "service": settings.app_name,
        "version": "1.0.0",
        "docs": "/docs" if settings.debug else None,
        "health": "/health",
    }
