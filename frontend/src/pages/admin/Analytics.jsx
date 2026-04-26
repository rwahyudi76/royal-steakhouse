import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { TrendingUp, TrendingDown, Users, DollarSign, Clock, Star } from 'lucide-react';
import Card from '../../components/ui/Card';
import api from '../../api/client';

const revenueByDay = [
  { day: 'Mon', current: 5200, previous: 4800 },
  { day: 'Tue', current: 4800, previous: 5100 },
  { day: 'Wed', current: 6100, previous: 5400 },
  { day: 'Thu', current: 7200, previous: 6800 },
  { day: 'Fri', current: 8900, previous: 7500 },
  { day: 'Sat', current: 9500, previous: 8200 },
  { day: 'Sun', current: 7100, previous: 6900 },
];

const categoryBreakdown = [
  { name: 'Steaks', value: 58, color: '#E9C349' },
  { name: 'European Mains', value: 18, color: '#AF8D11' },
  { name: 'Starters', value: 14, color: '#8B7210' },
  { name: 'Desserts', value: 10, color: '#333535' },
];

const peakHours = [
  { hour: '17:00', covers: 12 },
  { hour: '18:00', covers: 28 },
  { hour: '19:00', covers: 45 },
  { hour: '19:30', covers: 52 },
  { hour: '20:00', covers: 48 },
  { hour: '20:30', covers: 42 },
  { hour: '21:00', covers: 35 },
  { hour: '21:30', covers: 22 },
  { hour: '22:00', covers: 15 },
];

const topDishes = [
  { name: 'The Tomahawk', orders: 156, revenue: 288600000, trend: 12.5 },
  { name: 'A5 Wagyu Striploin', orders: 89, revenue: 284800000, trend: 8.3 },
  { name: 'Classic Ribeye', orders: 234, revenue: 160290000, trend: -2.1 },
  { name: 'The Ember', orders: 67, revenue: 164150000, trend: 15.7 },
  { name: 'Duck Confit', orders: 145, revenue: 61625000, trend: 5.4 },
];

export default function Analytics() {
  const [period, setPeriod] = useState('week');

  const formatRevenue = (value) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      notation: 'compact',
    }).format(value);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-serif text-3xl text-text-primary">Analytics</h1>
          <p className="text-text-muted text-sm mt-1">
            Performance insights and trends
          </p>
        </div>
        <div className="flex gap-2">
          {['week', 'month', 'quarter'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 text-xs uppercase tracking-widest font-sans border transition-colors ${
                period === p
                  ? 'bg-gold text-obsidian-base border-gold'
                  : 'border-obsidian-border text-text-muted hover:border-text-muted'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-text-muted text-xs uppercase tracking-widest mb-1">
                Avg. Ticket
              </p>
              <p className="font-serif text-2xl text-text-primary">
                {formatRevenue(1250000)}
              </p>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp size={12} className="text-green-400" />
                <span className="text-green-400 text-xs">+6.2%</span>
              </div>
            </div>
            <DollarSign size={18} className="text-gold" />
          </div>
        </Card>
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-text-muted text-xs uppercase tracking-widest mb-1">
                Covers / Day
              </p>
              <p className="font-serif text-2xl text-text-primary">127</p>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp size={12} className="text-green-400" />
                <span className="text-green-400 text-xs">+9.1%</span>
              </div>
            </div>
            <Users size={18} className="text-gold" />
          </div>
        </Card>
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-text-muted text-xs uppercase tracking-widest mb-1">
                Avg. Wait Time
              </p>
              <p className="font-serif text-2xl text-text-primary">18 min</p>
              <div className="flex items-center gap-1 mt-1">
                <TrendingDown size={12} className="text-green-400" />
                <span className="text-green-400 text-xs">-3 min</span>
              </div>
            </div>
            <Clock size={18} className="text-gold" />
          </div>
        </Card>
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-text-muted text-xs uppercase tracking-widest mb-1">
                Avg. Rating
              </p>
              <p className="font-serif text-2xl text-text-primary">4.8</p>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp size={12} className="text-green-400" />
                <span className="text-green-400 text-xs">+0.2</span>
              </div>
            </div>
            <Star size={18} className="text-gold" />
          </div>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* Revenue Comparison */}
        <Card className="lg:col-span-2">
          <h3 className="font-serif text-lg text-text-primary mb-6">
            Revenue Comparison
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333535" />
                <XAxis dataKey="day" stroke="#8E9192" fontSize={12} />
                <YAxis
                  stroke="#8E9192"
                  fontSize={12}
                  tickFormatter={(v) => `$${v / 1000}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1A1C1C',
                    border: '1px solid #333535',
                    borderRadius: 0,
                    color: '#E2E2E2',
                  }}
                />
                <Legend />
                <Bar dataKey="current" fill="#E9C349" name="This Week" />
                <Bar dataKey="previous" fill="#333535" name="Last Week" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Category Breakdown */}
        <Card>
          <h3 className="font-serif text-lg text-text-primary mb-6">
            Category Split
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  dataKey="value"
                >
                  {categoryBreakdown.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1A1C1C',
                    border: '1px solid #333535',
                    borderRadius: 0,
                    color: '#E2E2E2',
                  }}
                  formatter={(value) => [`${value}%`, 'Share']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-4">
            {categoryBreakdown.map((cat) => (
              <div key={cat.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-text-secondary">{cat.name}</span>
                </div>
                <span className="text-text-primary">{cat.value}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Peak Hours & Top Dishes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Peak Hours */}
        <Card>
          <h3 className="font-serif text-lg text-text-primary mb-6">
            Peak Hours (Covers)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={peakHours}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333535" />
                <XAxis dataKey="hour" stroke="#8E9192" fontSize={11} />
                <YAxis stroke="#8E9192" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1A1C1C',
                    border: '1px solid #333535',
                    borderRadius: 0,
                    color: '#E2E2E2',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="covers"
                  stroke="#E9C349"
                  strokeWidth={2}
                  dot={{ fill: '#E9C349', r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Top Dishes */}
        <Card>
          <h3 className="font-serif text-lg text-text-primary mb-6">
            Top Performing Dishes
          </h3>
          <div className="overflow-x-auto -mx-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-obsidian-border">
                  <th className="text-left px-6 py-3 text-text-muted text-xs uppercase tracking-wider font-sans">
                    Dish
                  </th>
                  <th className="text-right px-3 py-3 text-text-muted text-xs uppercase tracking-wider font-sans">
                    Orders
                  </th>
                  <th className="text-right px-3 py-3 text-text-muted text-xs uppercase tracking-wider font-sans">
                    Revenue
                  </th>
                  <th className="text-right px-6 py-3 text-text-muted text-xs uppercase tracking-wider font-sans">
                    Trend
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-obsidian-border">
                {topDishes.map((dish) => (
                  <tr key={dish.name}>
                    <td className="px-6 py-3 text-text-primary font-medium">
                      {dish.name}
                    </td>
                    <td className="px-3 py-3 text-right text-text-secondary">
                      {dish.orders}
                    </td>
                    <td className="px-3 py-3 text-right text-text-secondary">
                      {formatRevenue(dish.revenue)}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <span
                        className={`flex items-center justify-end gap-1 ${
                          dish.trend >= 0
                            ? 'text-green-400'
                            : 'text-red-400'
                        }`}
                      >
                        {dish.trend >= 0 ? (
                          <TrendingUp size={12} />
                        ) : (
                          <TrendingDown size={12} />
                        )}
                        {Math.abs(dish.trend)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
