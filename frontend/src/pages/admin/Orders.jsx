import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Eye, Loader2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import api from '../../api/client';

const fallbackOrders = [
  {
    id: 1,
    order_number: 'RS-2026-001',
    table_number: 14,
    status: 'cooking',
    total: 2135000,
    items: [
      { name: 'The Tomahawk', quantity: 1, price: 1850000 },
      { name: 'Wagyu Tartare', quantity: 1, price: 285000 },
    ],
    created_at: '2026-04-25T19:30:00Z',
    customer_name: 'Walk-in',
  },
  {
    id: 2,
    order_number: 'RS-2026-002',
    table_number: 7,
    status: 'served',
    total: 1110000,
    items: [
      { name: 'Classic Ribeye', quantity: 1, price: 685000 },
      { name: 'Duck Confit', quantity: 1, price: 425000 },
    ],
    created_at: '2026-04-25T19:15:00Z',
    customer_name: 'David Chen',
  },
  {
    id: 3,
    order_number: 'RS-2026-003',
    table_number: 3,
    status: 'preparing',
    total: 4095000,
    items: [
      { name: 'A5 Wagyu Striploin', quantity: 1, price: 3200000 },
      { name: 'Lobster Thermidor', quantity: 1, price: 895000 },
    ],
    created_at: '2026-04-25T20:00:00Z',
    customer_name: 'Reservation - Priya',
  },
  {
    id: 4,
    order_number: 'RS-2026-004',
    table_number: 21,
    status: 'placed',
    total: 1055000,
    items: [
      { name: 'Filet Mignon', quantity: 1, price: 785000 },
      { name: 'Creme Brulee', quantity: 2, price: 135000 },
    ],
    created_at: '2026-04-25T20:15:00Z',
    customer_name: 'Walk-in',
  },
  {
    id: 5,
    order_number: 'RS-2026-005',
    table_number: 9,
    status: 'completed',
    total: 2595000,
    items: [
      { name: 'The Ember', quantity: 1, price: 2450000 },
      { name: 'Tiramisu Royale', quantity: 1, price: 145000 },
    ],
    created_at: '2026-04-25T18:30:00Z',
    customer_name: 'Marco R.',
  },
];

const statusColors = {
  placed: 'gray',
  preparing: 'blue',
  cooking: 'gold',
  ready: 'green',
  served: 'green',
  completed: 'green',
  cancelled: 'red',
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    document.title = 'Order Management — Admin | Royal Steakhouse';
  }, []);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await api.get('/admin/orders');
        if (res.data?.length > 0) {
          setOrders(res.data);
        } else {
          setOrders(fallbackOrders);
        }
      } catch {
        setOrders(fallbackOrders);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  const formatPrice = (price) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);

  const filtered = orders.filter((order) => {
    const matchesSearch =
      !search ||
      order.order_number.toLowerCase().includes(search.toLowerCase()) ||
      order.customer_name?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const updateStatus = async (orderId, newStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
    try {
      await api.patch(`/admin/orders/${orderId}`, { status: newStatus });
    } catch {
      // Optimistic update applied
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <Loader2 className="animate-spin text-gold" size={32} aria-label="Loading orders" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-serif text-3xl text-text-primary">
            Order Management
          </h1>
          <p className="text-text-muted text-sm mt-1">
            {orders.length} total orders today
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order number or customer..."
            className="w-full bg-obsidian-surface border border-obsidian-border pl-10 pr-4 py-3 text-sm text-text-primary font-sans outline-none focus:border-gold"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {['all', 'placed', 'preparing', 'cooking', 'served', 'completed'].map(
            (status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-3 text-xs uppercase tracking-widest font-sans whitespace-nowrap border transition-colors ${
                  statusFilter === status
                    ? 'bg-gold text-obsidian-base border-gold'
                    : 'border-obsidian-border text-text-muted hover:border-text-muted'
                }`}
              >
                {status}
              </button>
            )
          )}
        </div>
      </div>

      {/* Orders Table */}
      <Card>
        <div className="overflow-x-auto -mx-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-obsidian-border">
                <th className="text-left px-6 py-4 text-text-muted text-xs uppercase tracking-wider font-sans">
                  Order
                </th>
                <th className="text-left px-3 py-4 text-text-muted text-xs uppercase tracking-wider font-sans">
                  Table
                </th>
                <th className="text-left px-3 py-4 text-text-muted text-xs uppercase tracking-wider font-sans">
                  Customer
                </th>
                <th className="text-left px-3 py-4 text-text-muted text-xs uppercase tracking-wider font-sans">
                  Status
                </th>
                <th className="text-right px-3 py-4 text-text-muted text-xs uppercase tracking-wider font-sans">
                  Total
                </th>
                <th className="text-right px-6 py-4 text-text-muted text-xs uppercase tracking-wider font-sans">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-obsidian-border">
              {filtered.map((order) => (
                <tr key={order.id} className="hover:bg-obsidian-elevated/30">
                  <td className="px-6 py-4 text-gold font-mono text-xs">
                    {order.order_number}
                  </td>
                  <td className="px-3 py-4 text-text-primary">
                    {order.table_number}
                  </td>
                  <td className="px-3 py-4 text-text-secondary">
                    {order.customer_name}
                  </td>
                  <td className="px-3 py-4">
                    <Badge color={statusColors[order.status]}>
                      {order.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-4 text-right text-text-primary">
                    {formatPrice(order.total)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="text-text-muted hover:text-gold transition-colors"
                    >
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-text-muted text-sm text-center py-12">
              No orders found.
            </p>
          )}
        </div>
      </Card>

      {/* Order Detail Modal */}
      <Modal
        isOpen={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.order_number}`}
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Table</span>
              <span className="text-text-primary">
                {selectedOrder.table_number}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Customer</span>
              <span className="text-text-primary">
                {selectedOrder.customer_name}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Status</span>
              <Badge color={statusColors[selectedOrder.status]}>
                {selectedOrder.status}
              </Badge>
            </div>

            <div className="border-t border-obsidian-border pt-4">
              <p className="text-text-muted text-xs uppercase tracking-widest mb-3">
                Items
              </p>
              {selectedOrder.items.map((item, i) => (
                <div
                  key={i}
                  className="flex justify-between py-2 text-sm"
                >
                  <span className="text-text-primary">
                    {item.quantity}x {item.name}
                  </span>
                  <span className="text-text-secondary">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between pt-3 border-t border-obsidian-border mt-2">
                <span className="text-text-muted uppercase text-xs tracking-widest">
                  Total
                </span>
                <span className="text-gold font-serif text-lg">
                  {formatPrice(selectedOrder.total)}
                </span>
              </div>
            </div>

            {selectedOrder.status !== 'completed' &&
              selectedOrder.status !== 'cancelled' && (
                <div className="flex gap-2 pt-4">
                  {selectedOrder.status === 'placed' && (
                    <Button
                      variant="primary"
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        updateStatus(selectedOrder.id, 'preparing');
                        setSelectedOrder(null);
                      }}
                    >
                      Start Preparing
                    </Button>
                  )}
                  {selectedOrder.status === 'served' && (
                    <Button
                      variant="primary"
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        updateStatus(selectedOrder.id, 'completed');
                        setSelectedOrder(null);
                      }}
                    >
                      Mark Completed
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      updateStatus(selectedOrder.id, 'cancelled');
                      setSelectedOrder(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              )}
          </div>
        )}
      </Modal>
    </div>
  );
}
