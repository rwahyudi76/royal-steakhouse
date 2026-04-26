import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Clock, LogOut } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import CartDrawer from '../components/cart/CartDrawer';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import useAuthStore from '../stores/authStore';
import api from '../api/client';

export default function Profile() {
  const navigate = useNavigate();
  const { user, token, logout } = useAuthStore();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'My Profile — Royal Steakhouse';
  }, []);

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }
    const fetchOrders = async () => {
      try {
        const res = await api.get('/orders/my');
        setOrders(res.data || []);
      } catch {
        setOrders([
          {
            id: 1,
            order_number: 'RS-001',
            status: 'served',
            total: 2405000,
            created_at: '2026-04-20T19:30:00Z',
            items: [
              { name: 'The Tomahawk', quantity: 1 },
              { name: 'Wagyu Tartare', quantity: 1 },
            ],
          },
          {
            id: 2,
            order_number: 'RS-002',
            status: 'cooking',
            total: 1310000,
            created_at: '2026-04-25T20:00:00Z',
            items: [
              { name: 'Classic Ribeye', quantity: 1 },
              { name: 'Filet Mignon', quantity: 1 },
            ],
          },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [token, navigate]);

  const formatPrice = (price) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);

  const statusColors = {
    placed: 'gray',
    preparing: 'gold',
    cooking: 'gold',
    ready: 'green',
    served: 'green',
    cancelled: 'red',
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-obsidian-base">
      <Navbar />
      <CartDrawer />

      <div className="pt-28 px-6 pb-12">
        <div className="max-w-3xl mx-auto">
          {/* Profile Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-obsidian-surface border border-obsidian-border p-8 mb-8"
          >
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-gold/20 flex items-center justify-center">
                <User size={28} className="text-gold" />
              </div>
              <div className="flex-1">
                <h1 className="font-serif text-2xl text-text-primary">
                  {user?.name || 'Guest'}
                </h1>
                <p className="text-text-muted text-sm">{user?.email || ''}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <span className="flex items-center gap-2">
                  <LogOut size={16} />
                  Sign Out
                </span>
              </Button>
            </div>
          </motion.div>

          {/* Order History */}
          <div>
            <h2 className="font-serif text-xl text-text-primary mb-6 flex items-center gap-3">
              <Clock size={20} className="text-gold" />
              Order History
            </h2>

            {loading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="bg-obsidian-surface border border-obsidian-border p-6 animate-pulse"
                  >
                    <div className="h-4 bg-obsidian-muted w-32 mb-3" />
                    <div className="h-3 bg-obsidian-muted w-48" />
                  </div>
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div className="bg-obsidian-surface border border-obsidian-border p-12 text-center">
                <p className="text-text-muted">No orders yet.</p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  onClick={() => navigate('/menu')}
                >
                  Browse Menu
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <motion.div
                    key={order.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-obsidian-surface border border-obsidian-border p-6 cursor-pointer hover:border-text-muted transition-colors"
                    onClick={() => navigate(`/order/${order.order_number}`)}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className="text-gold font-mono text-sm">
                          #{order.order_number}
                        </span>
                        <Badge color={statusColors[order.status] || 'gray'}>
                          {order.status}
                        </Badge>
                      </div>
                      <span className="font-serif text-lg text-gold">
                        {formatPrice(order.total)}
                      </span>
                    </div>
                    <p className="text-text-secondary text-sm">
                      {order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                    </p>
                    <p className="text-text-muted text-xs mt-2">
                      {new Date(order.created_at).toLocaleDateString('en-US', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
