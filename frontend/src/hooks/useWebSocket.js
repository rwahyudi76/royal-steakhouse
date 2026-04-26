import { useEffect, useRef, useCallback, useState } from 'react';
import { io } from 'socket.io-client';

// Socket.io upgrades from HTTP to WebSocket internally; use http:// not ws://
const WS_BASE = import.meta.env.VITE_WS_BASE_URL || 'http://localhost:8000';

export function useKitchenSocket(franchiseId, onUpdate) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!franchiseId) return;

    const socket = io(`${WS_BASE}/kitchen/${franchiseId}`, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('order_update', (data) => onUpdate?.(data));
    socket.on('new_order', (data) => onUpdate?.(data));
    socket.on('ticket_update', (data) => onUpdate?.(data));

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [franchiseId, onUpdate]);

  const emit = useCallback((event, data) => {
    socketRef.current?.emit(event, data);
  }, []);

  return { connected, emit };
}

export function useOrderSocket(orderNumber, onUpdate) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!orderNumber) return;

    const socket = io(`${WS_BASE}/order/${orderNumber}`, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('status_update', (data) => onUpdate?.(data));
    socket.on('item_update', (data) => onUpdate?.(data));

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [orderNumber, onUpdate]);

  return { connected };
}
