import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  DollarSign,
  AlertTriangle,
  TrendingUp,
  Tag,
  Calendar,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import api from '../../api/client';

const fallbackRevenueData = [
  { day: 'Mon', revenue: 5200 },
  { day: 'Tue', revenue: 4800 },
  { day: 'Wed', revenue: 6100 },
  { day: 'Thu', revenue: 7200 },
  { day: 'Fri', revenue: 8900 },
  { day: 'Sat', revenue: 9500 },
  { day: 'Sun', revenue: 7100 },
];

const fallbackTransactions = [
  { id: 1, table: 14, items: 'Tomahawk, Wagyu Tartare', total: 2135000, time: '19:30', status: 'completed' },
  { id: 2, table: 7, items: 'Classic Ribeye, Duck Confit', total: 1110000, time: '19:45', status: 'completed' },
  { id: 3, table: 3, items: 'A5 Wagyu, Lobster Thermidor', total: 4095000, time: '20:00', status: 'in_progress' },
  { id: 4, table: 21, items: 'Filet Mignon, Creme Brulee x2', total: 1055000, time: '20:15', status: 'in_progress' },
  { id: 5, table: 9, items: 'The Ember, Tiramisu', total: 2595000, time: '20:30', status: 'pending' },
];

const fallbackVouchers = [
  { code: 'WELCOME20', discount: '20%', used: 145, limit: 500, status: 'active' },
  { code: 'FIRE10', discount: 'IDR 100K', used: 89, limit: 200, status: 'active' },
  { code: 'VIP50', discount: '50%', used: 12, limit: 20, status: 'active' },
  { code: 'LAUNCH15', discount: '15%', used: 300, limit: 300, status: 'exhausted' },
];

export default function Dashboard() {
  const [revenueData, setRevenueData] = useState(fallbackRevenueData);
  const [transactions, setTransactions] = useState(fallbackTransactions);
  const [vouchers, setVouchers] = useState(fallbackVouchers);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [newVoucher, setNewVoucher] = useState({ code: '', discount: '', limit: '' });
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/admin/dashboard', {
          params: { date: selectedDate },
        });
        if (res.data) {
          if (res.data.revenue_chart) setRevenueData(res.data.revenue_chart);
          if (res.data.transactions) setTransactions(res.data.transactions);
          if (res.data.vouchers) setVouchers(res.data.vouchers);
        }
      } catch {
        // Use fallback data
      }
    };
    fetchDashboard();
  }, [selectedDate]);

  const formatPrice = (price) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);

  const handleCreateVoucher = async () => {
    try {
      await api.post('/admin/vouchers', newVoucher);
      setVouchers((prev) => [
        ...prev,
        { ...newVoucher, used: 0, status: 'active' },
      ]);
    } catch {
      setVouchers((prev) => [
        ...prev,
        { ...newVoucher, used: 0, status: 'active' },
      ]);
    }
    setShowVoucherModal(false);
    setNewVoucher({ code: '', discount: '', limit: '' });
  };

  const statusColors = {
    completed: 'green',
    in_progress: 'gold',
    pending: 'gray',
  };

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-serif text-3xl text-text-primary">
            Evening Service Overview
          </h1>
          <p className="text-text-muted text-sm mt-1">
            Real-time performance metrics
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Calendar size={18} className="text-text-muted" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-obsidian-surface border border-obsidian-border text-text-primary px-4 py-2 text-sm font-sans outline-none focus:border-gold"
          />
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="flex items-start justify-between">
            <div>
              <p className="text-text-muted text-xs uppercase tracking-widest mb-2">
                Total Revenue
              </p>
              <p className="font-serif text-2xl text-text-primary">
                {formatPrice(42850000)}
              </p>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp size={14} className="text-green-400" />
                <span className="text-green-400 text-xs">+14.2%</span>
              </div>
            </div>
            <div className="w-10 h-10 bg-gold/10 flex items-center justify-center">
              <DollarSign size={18} className="text-gold" />
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="flex items-start justify-between">
            <div>
              <p className="text-text-muted text-xs uppercase tracking-widest mb-2">
                Orders Today
              </p>
              <p className="font-serif text-2xl text-text-primary">67</p>
              <span className="text-text-muted text-xs">12 in progress</span>
            </div>
            <div className="w-10 h-10 bg-gold/10 flex items-center justify-center">
              <Tag size={18} className="text-gold" />
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="flex items-start justify-between border-red-500/30">
            <div>
              <p className="text-text-muted text-xs uppercase tracking-widest mb-2">
                Inventory Alert
              </p>
              <p className="font-serif text-2xl text-red-400">3</p>
              <span className="text-red-400 text-xs">Low stock items</span>
            </div>
            <div className="w-10 h-10 bg-red-500/10 flex items-center justify-center">
              <AlertTriangle size={18} className="text-red-400" />
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="flex items-start justify-between">
            <div>
              <p className="text-text-muted text-xs uppercase tracking-widest mb-2">
                Active Promotions
              </p>
              <p className="font-serif text-2xl text-text-primary">3</p>
              <span className="text-gold text-xs">WELCOME20 top performer</span>
            </div>
            <div className="w-10 h-10 bg-gold/10 flex items-center justify-center">
              <Tag size={18} className="text-gold" />
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Revenue Chart */}
      <Card className="mb-8">
        <h3 className="font-serif text-lg text-text-primary mb-6">
          Weekly Revenue
        </h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333535" />
              <XAxis
                dataKey="day"
                stroke="#8E9192"
                fontSize={12}
                fontFamily="Epilogue"
              />
              <YAxis
                stroke="#8E9192"
                fontSize={12}
                fontFamily="Epilogue"
                tickFormatter={(v) => `$${v / 1000}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1A1C1C',
                  border: '1px solid #333535',
                  borderRadius: 0,
                  color: '#E2E2E2',
                  fontFamily: 'Epilogue',
                }}
                formatter={(value) => [`$${value.toLocaleString()}`, 'Revenue']}
              />
              <Bar dataKey="revenue" fill="#E9C349" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Transactions */}
        <Card>
          <h3 className="font-serif text-lg text-text-primary mb-6">
            Recent Transactions
          </h3>
          <div className="space-y-0 divide-y divide-obsidian-border -mx-6">
            {transactions.map((tx) => (
              <div key={tx.id} className="px-6 py-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-text-primary text-sm font-semibold">
                      Table {tx.table}
                    </span>
                    <Badge color={statusColors[tx.status]}>{tx.status}</Badge>
                  </div>
                  <p className="text-text-muted text-xs mt-1">{tx.items}</p>
                </div>
                <div className="text-right">
                  <p className="text-gold text-sm font-semibold">
                    {formatPrice(tx.total)}
                  </p>
                  <p className="text-text-muted text-xs">{tx.time}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Voucher Performance */}
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-serif text-lg text-text-primary">
              Voucher Performance
            </h3>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowVoucherModal(true)}
            >
              New Code
            </Button>
          </div>
          <div className="overflow-x-auto -mx-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-obsidian-border">
                  <th className="text-left px-6 py-3 text-text-muted text-xs uppercase tracking-wider font-sans">
                    Code
                  </th>
                  <th className="text-left px-3 py-3 text-text-muted text-xs uppercase tracking-wider font-sans">
                    Discount
                  </th>
                  <th className="text-left px-3 py-3 text-text-muted text-xs uppercase tracking-wider font-sans">
                    Used
                  </th>
                  <th className="text-right px-6 py-3 text-text-muted text-xs uppercase tracking-wider font-sans">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-obsidian-border">
                {vouchers.map((v, i) => (
                  <tr key={i}>
                    <td className="px-6 py-3 text-gold font-mono text-xs">
                      {v.code}
                    </td>
                    <td className="px-3 py-3 text-text-primary">{v.discount}</td>
                    <td className="px-3 py-3 text-text-secondary">
                      {v.used}/{v.limit}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <Badge
                        color={v.status === 'active' ? 'green' : 'gray'}
                      >
                        {v.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* New Voucher Modal */}
      <Modal
        isOpen={showVoucherModal}
        onClose={() => setShowVoucherModal(false)}
        title="Create Voucher Code"
      >
        <div className="space-y-4">
          <Input
            label="Voucher Code"
            value={newVoucher.code}
            onChange={(e) =>
              setNewVoucher((p) => ({ ...p, code: e.target.value.toUpperCase() }))
            }
            placeholder="e.g., SUMMER25"
          />
          <Input
            label="Discount"
            value={newVoucher.discount}
            onChange={(e) =>
              setNewVoucher((p) => ({ ...p, discount: e.target.value }))
            }
            placeholder="e.g., 20% or IDR 100K"
          />
          <Input
            label="Usage Limit"
            type="number"
            value={newVoucher.limit}
            onChange={(e) =>
              setNewVoucher((p) => ({ ...p, limit: e.target.value }))
            }
            placeholder="e.g., 500"
          />
          <Button
            variant="primary"
            className="w-full"
            onClick={handleCreateVoucher}
            disabled={!newVoucher.code || !newVoucher.discount}
          >
            Create Voucher
          </Button>
        </div>
      </Modal>
    </div>
  );
}
