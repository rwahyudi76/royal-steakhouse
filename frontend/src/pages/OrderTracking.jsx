import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, ChefHat, Flame, Check, Loader2 } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Badge from '../components/ui/Badge';
import api from '../api/client';
import { useOrderSocket } from '../hooks/useWebSocket';

const statusSteps = [
  { key: 'placed', label: 'Order Placed', icon: Clock },
  { key: 'preparing', label: 'Preparing', icon: Flame },
  { key: 'cooking', label: 'Cooking', icon: ChefHat },
  { key: 'ready', label: 'Ready', icon: Check },
];

const statusColors = {
  placed: 'gray',
  preparing: 'gold',
  cooking: 'gold',
  ready: 'green',
  served: 'green',
  cancelled: 'red',
};

export default function OrderTracking() {
  const { orderNumber } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  const handleSocketUpdate = useCallback((data) => {
    if (data.status) {
      setOrder((prev) => (prev ? { ...prev, status: data.status } : prev));
    }
    if (data.item_id && data.item_status) {
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((item) =>
                item.id === data.item_id
                  ? { ...item, status: data.item_status }
                  : item
              ),
            }
          : prev
      );
    }
  }, []);

  useOrderSocket(orderNumber, handleSocketUpdate);

  useEffect(() => {
    document.title = 'Track Your Order — Royal Steakhouse';
  }, []);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await api.get(`/orders/${orderNumber}`);
        setOrder(res.data);
      } catch {
        // Demo fallback
        setOrder({
          order_number: orderNumber,
          status: 'cooking',
          table_number: 14,
          items: [
            {
              id: 1,
              name: 'The Tomahawk',
              quantity: 1,
              price: 1850000,
              status: 'cooking',
              doneness: 'Medium Rare',
            },
            {
              id: 2,
              name: 'Wagyu Tartare',
              quantity: 1,
              price: 285000,
              status: 'ready',
            },
            {
              id: 3,
              name: 'Creme Brulee',
              quantity: 2,
              price: 135000,
              status: 'placed',
            },
          ],
          total: 2405000,
          created_at: new Date().toISOString(),
        });
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [orderNumber]);

  const formatPrice = (price) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);

  const currentStepIndex = statusSteps.findIndex(
    (s) => s.key === order?.status
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-obsidian-base flex items-center justify-center">
        <Loader2 className="animate-spin text-gold" size={32} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-obsidian-base">
      <Navbar />

      <div className="pt-28 px-6 pb-12">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-gold text-xs uppercase tracking-[0.3em] font-sans mb-2">
              Order #{order?.order_number}
            </p>
            <h1 className="font-serif text-3xl text-text-primary mb-2">
              Track Your Order
            </h1>
            <p className="text-text-secondary text-sm">
              Table {order?.table_number}
            </p>
          </div>

          {/* Status Timeline */}
          <div className="bg-obsidian-surface border border-obsidian-border p-8 mb-8">
            <div className="flex items-center justify-between relative">
              <div className="absolute top-5 left-0 right-0 h-0.5 bg-obsidian-border" />
              <div
                className="absolute top-5 left-0 h-0.5 bg-gold transition-all duration-500"
                style={{
                  width: `${(currentStepIndex / (statusSteps.length - 1)) * 100}%`,
                }}
              />
              {statusSteps.map((step, i) => {
                const isActive = i <= currentStepIndex;
                const isCurrent = i === currentStepIndex;
                return (
                  <div key={step.key} className="relative flex flex-col items-center z-10">
                    <motion.div
                      animate={
                        isCurrent
                          ? { scale: [1, 1.1, 1] }
                          : {}
                      }
                      transition={
                        isCurrent
                          ? { repeat: Infinity, duration: 2 }
                          : {}
                      }
                      className={`w-10 h-10 flex items-center justify-center ${
                        isActive
                          ? 'bg-gold text-obsidian-base'
                          : 'bg-obsidian-muted text-text-muted'
                      }`}
                    >
                      <step.icon size={18} />
                    </motion.div>
                    <span
                      className={`text-xs mt-2 font-sans ${
                        isActive ? 'text-gold' : 'text-text-muted'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Order Items */}
          <div className="bg-obsidian-surface border border-obsidian-border">
            <div className="p-6 border-b border-obsidian-border">
              <h3 className="font-serif text-lg text-text-primary">
                Order Items
              </h3>
            </div>
            <div className="divide-y divide-obsidian-border">
              {order?.items?.map((item) => (
                <div key={item.id} className="p-6 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="text-gold font-semibold">
                      {item.quantity}x
                    </span>
                    <div>
                      <p className="text-text-primary text-sm">{item.name}</p>
                      {item.doneness && (
                        <p className="text-text-muted text-xs mt-1">
                          {item.doneness}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge color={statusColors[item.status] || 'gray'}>
                      {item.status}
                    </Badge>
                    <span className="text-text-secondary text-sm">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-6 border-t border-obsidian-border flex items-center justify-between">
              <span className="text-text-muted uppercase text-sm tracking-widest font-sans">
                Total
              </span>
              <span className="font-serif text-xl text-gold">
                {formatPrice(order?.total || 0)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
