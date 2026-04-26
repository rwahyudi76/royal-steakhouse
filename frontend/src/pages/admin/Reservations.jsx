import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Calendar, Users, Clock, CheckCircle, XCircle, Eye } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import api from '../../api/client';

const fallbackReservations = [
  {
    id: 1,
    confirmation_number: 'RS-R001',
    guest_name: 'Alexandra Martinez',
    email: 'alex@example.com',
    date: '2026-04-25',
    time: '19:00',
    guests: 4,
    area: 'main_dining',
    status: 'confirmed',
    special_requests: 'Anniversary dinner, please prepare a cake',
    created_at: '2026-04-20T10:00:00Z',
  },
  {
    id: 2,
    confirmation_number: 'RS-R002',
    guest_name: 'David Chen',
    email: 'david@example.com',
    date: '2026-04-25',
    time: '19:30',
    guests: 2,
    area: 'terrace',
    status: 'confirmed',
    special_requests: '',
    created_at: '2026-04-21T14:00:00Z',
  },
  {
    id: 3,
    confirmation_number: 'RS-R003',
    guest_name: 'Priya Waskita',
    email: 'priya@example.com',
    date: '2026-04-25',
    time: '20:00',
    guests: 6,
    area: 'main_dining',
    status: 'pending',
    special_requests: 'Nut allergy - please flag kitchen',
    created_at: '2026-04-22T09:00:00Z',
  },
  {
    id: 4,
    confirmation_number: 'RS-R004',
    guest_name: 'Marco Rossi',
    email: 'marco@example.com',
    date: '2026-04-25',
    time: '20:30',
    guests: 3,
    area: 'chefs_counter',
    status: 'confirmed',
    special_requests: 'Birthday celebration for wife',
    created_at: '2026-04-23T16:00:00Z',
  },
  {
    id: 5,
    confirmation_number: 'RS-R005',
    guest_name: 'Sarah Kim',
    email: 'sarah@example.com',
    date: '2026-04-26',
    time: '19:00',
    guests: 2,
    area: 'lounge',
    status: 'pending',
    special_requests: '',
    created_at: '2026-04-24T11:00:00Z',
  },
  {
    id: 6,
    confirmation_number: 'RS-R006',
    guest_name: 'Tommy Santoso',
    email: 'tommy@example.com',
    date: '2026-04-25',
    time: '18:30',
    guests: 8,
    area: 'main_dining',
    status: 'cancelled',
    special_requests: 'Corporate dinner - need AV setup',
    created_at: '2026-04-19T08:00:00Z',
  },
];

const statusColors = {
  pending: 'gold',
  confirmed: 'green',
  seated: 'blue',
  completed: 'gray',
  cancelled: 'red',
  no_show: 'red',
};

export default function Reservations() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedRes, setSelectedRes] = useState(null);

  useEffect(() => {
    const fetchReservations = async () => {
      try {
        const res = await api.get('/admin/reservations', {
          params: { date: selectedDate },
        });
        if (res.data?.length > 0) {
          setReservations(res.data);
        } else {
          setReservations(fallbackReservations);
        }
      } catch {
        setReservations(fallbackReservations);
      } finally {
        setLoading(false);
      }
    };
    fetchReservations();
  }, [selectedDate]);

  const updateStatus = async (id, newStatus) => {
    setReservations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
    );
    try {
      await api.patch(`/admin/reservations/${id}`, { status: newStatus });
    } catch { /* optimistic */ }
  };

  const filtered =
    statusFilter === 'all'
      ? reservations
      : reservations.filter((r) => r.status === statusFilter);

  const todayReservations = reservations.filter(
    (r) => r.date === selectedDate && r.status !== 'cancelled'
  );
  const totalGuests = todayReservations.reduce((sum, r) => sum + r.guests, 0);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-serif text-3xl text-text-primary">
            Reservations
          </h1>
          <p className="text-text-muted text-sm mt-1">
            Manage table bookings and guest arrivals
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

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <Card>
          <div className="flex items-center gap-3">
            <Calendar size={20} className="text-gold" />
            <div>
              <p className="text-text-muted text-xs uppercase tracking-widest">
                Reservations
              </p>
              <p className="font-serif text-2xl text-text-primary">
                {todayReservations.length}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <Users size={20} className="text-gold" />
            <div>
              <p className="text-text-muted text-xs uppercase tracking-widest">
                Total Guests
              </p>
              <p className="font-serif text-2xl text-text-primary">
                {totalGuests}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <Clock size={20} className="text-gold" />
            <div>
              <p className="text-text-muted text-xs uppercase tracking-widest">
                Pending
              </p>
              <p className="font-serif text-2xl text-gold">
                {reservations.filter((r) => r.status === 'pending').length}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Status Filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto">
        {['all', 'pending', 'confirmed', 'seated', 'completed', 'cancelled'].map(
          (status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 text-xs uppercase tracking-widest font-sans border whitespace-nowrap transition-colors ${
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

      {/* Reservations List */}
      <div className="space-y-3">
        {filtered.map((res) => (
          <Card key={res.id} className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="text-center min-w-[60px]">
                <p className="font-serif text-xl text-gold">{res.time}</p>
                <p className="text-text-muted text-xs">{res.date}</p>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-text-primary font-semibold text-sm">
                    {res.guest_name}
                  </h3>
                  <Badge color={statusColors[res.status]}>{res.status}</Badge>
                </div>
                <p className="text-text-muted text-xs mt-1">
                  {res.guests} guests &middot;{' '}
                  {res.area?.replace('_', ' ')} &middot;{' '}
                  {res.confirmation_number}
                </p>
                {res.special_requests && (
                  <p className="text-gold/70 text-xs mt-1 italic">
                    {res.special_requests}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {res.status === 'pending' && (
                <>
                  <button
                    onClick={() => updateStatus(res.id, 'confirmed')}
                    className="text-green-400 hover:text-green-300 transition-colors p-1"
                    title="Confirm"
                  >
                    <CheckCircle size={18} />
                  </button>
                  <button
                    onClick={() => updateStatus(res.id, 'cancelled')}
                    className="text-red-400 hover:text-red-300 transition-colors p-1"
                    title="Cancel"
                  >
                    <XCircle size={18} />
                  </button>
                </>
              )}
              {res.status === 'confirmed' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => updateStatus(res.id, 'seated')}
                >
                  Seat Guest
                </Button>
              )}
              <button
                onClick={() => setSelectedRes(res)}
                className="text-text-muted hover:text-gold transition-colors p-1"
              >
                <Eye size={16} />
              </button>
            </div>
          </Card>
        ))}
        {filtered.length === 0 && (
          <p className="text-text-muted text-sm text-center py-12">
            No reservations found.
          </p>
        )}
      </div>

      {/* Detail Modal */}
      <Modal
        isOpen={!!selectedRes}
        onClose={() => setSelectedRes(null)}
        title={`Reservation ${selectedRes?.confirmation_number}`}
      >
        {selectedRes && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-text-muted">Guest</span>
              <span className="text-text-primary">{selectedRes.guest_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Email</span>
              <span className="text-text-primary">{selectedRes.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Date & Time</span>
              <span className="text-text-primary">
                {selectedRes.date} at {selectedRes.time}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Guests</span>
              <span className="text-text-primary">{selectedRes.guests}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Area</span>
              <span className="text-text-primary capitalize">
                {selectedRes.area?.replace('_', ' ')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Status</span>
              <Badge color={statusColors[selectedRes.status]}>
                {selectedRes.status}
              </Badge>
            </div>
            {selectedRes.special_requests && (
              <div className="pt-3 border-t border-obsidian-border">
                <p className="text-text-muted text-xs uppercase tracking-widest mb-1">
                  Special Requests
                </p>
                <p className="text-text-secondary italic">
                  {selectedRes.special_requests}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
