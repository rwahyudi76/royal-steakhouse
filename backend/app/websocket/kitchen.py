"""
WebSocket manager for real-time kitchen display and order updates.
Supports multiple franchise rooms so kitchen staff only see their location's orders.
"""

from collections import defaultdict
from datetime import datetime, timezone

from fastapi import WebSocket


class KitchenWebSocketManager:
    """Manages WebSocket connections for kitchen displays, grouped by franchise."""

    def __init__(self):
        # franchise_id -> set of WebSocket connections
        self._connections: dict[int, set[WebSocket]] = defaultdict(set)
        # order tracking connections (customer-facing): order_number -> set of WebSocket
        self._order_connections: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect_kitchen(self, websocket: WebSocket, franchise_id: int):
        """Connect a kitchen display client."""
        await websocket.accept()
        self._connections[franchise_id].add(websocket)
        await websocket.send_json({
            "type": "connected",
            "franchise_id": franchise_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "message": "Connected to kitchen display",
        })

    async def disconnect_kitchen(self, websocket: WebSocket, franchise_id: int):
        """Disconnect a kitchen display client."""
        self._connections[franchise_id].discard(websocket)
        if not self._connections[franchise_id]:
            del self._connections[franchise_id]

    async def connect_order_tracking(self, websocket: WebSocket, order_number: str):
        """Connect a customer tracking their order."""
        await websocket.accept()
        self._order_connections[order_number].add(websocket)
        await websocket.send_json({
            "type": "connected",
            "order_number": order_number,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "message": "Connected to order tracking",
        })

    async def disconnect_order_tracking(
        self, websocket: WebSocket, order_number: str
    ):
        """Disconnect an order tracking client."""
        self._order_connections[order_number].discard(websocket)
        if not self._order_connections[order_number]:
            del self._order_connections[order_number]

    async def broadcast_to_kitchen(self, franchise_id: int, data: dict):
        """Send update to all kitchen display connections for a franchise."""
        dead_connections = set()
        for ws in self._connections.get(franchise_id, set()):
            try:
                await ws.send_json(data)
            except Exception:
                dead_connections.add(ws)
        # Clean up dead connections
        for ws in dead_connections:
            self._connections[franchise_id].discard(ws)

    async def broadcast_order_update(self, order_number: str, data: dict):
        """Send update to all clients tracking a specific order."""
        dead_connections = set()
        for ws in self._order_connections.get(order_number, set()):
            try:
                await ws.send_json(data)
            except Exception:
                dead_connections.add(ws)
        for ws in dead_connections:
            self._order_connections[order_number].discard(ws)

    async def notify_new_order(self, franchise_id: int, order_data: dict):
        """Notify kitchen of a new order."""
        await self.broadcast_to_kitchen(franchise_id, {
            "type": "new_order",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "data": order_data,
        })

    async def notify_order_status_change(
        self,
        franchise_id: int,
        order_number: str,
        order_id: int,
        new_status: str,
    ):
        """Notify both kitchen and customer of order status change."""
        payload = {
            "type": "order_status_update",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "data": {
                "order_id": order_id,
                "order_number": order_number,
                "status": new_status,
            },
        }
        await self.broadcast_to_kitchen(franchise_id, payload)
        await self.broadcast_order_update(order_number, payload)

    async def notify_item_status_change(
        self,
        franchise_id: int,
        order_number: str,
        item_id: int,
        item_name: str,
        new_status: str,
    ):
        """Notify kitchen and customer of an individual item status change."""
        payload = {
            "type": "item_status_update",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "data": {
                "order_number": order_number,
                "item_id": item_id,
                "item_name": item_name,
                "status": new_status,
            },
        }
        await self.broadcast_to_kitchen(franchise_id, payload)
        await self.broadcast_order_update(order_number, payload)

    def get_connection_count(self, franchise_id: int) -> int:
        """Get number of active kitchen connections for a franchise."""
        return len(self._connections.get(franchise_id, set()))


# Singleton instance
kitchen_ws_manager = KitchenWebSocketManager()
