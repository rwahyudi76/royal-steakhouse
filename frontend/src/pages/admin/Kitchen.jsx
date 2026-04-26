import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import KitchenBoard from '../../components/kitchen/KitchenBoard';
import Badge from '../../components/ui/Badge';
import api from '../../api/client';
import { useKitchenSocket } from '../../hooks/useWebSocket';

const fallbackTickets = [
  {
    id: 't1',
    table_number: 14,
    status: 'fire_now',
    minutes_remaining: -3,
    is_priority: true,
    notes: 'Anniversary dinner - extra care',
    items: [
      { name: 'The Tomahawk', quantity: 1, doneness: 'Medium Rare' },
      { name: 'Wagyu Tartare', quantity: 1, doneness: null },
    ],
  },
  {
    id: 't2',
    table_number: 7,
    status: 'fire_now',
    minutes_remaining: 2,
    is_priority: false,
    items: [
      { name: 'Classic Ribeye', quantity: 2, doneness: 'Medium' },
      { name: 'Bone Marrow Bruschetta', quantity: 1, doneness: null },
    ],
  },
  {
    id: 't3',
    table_number: 3,
    status: 'cooking',
    minutes_remaining: 8,
    is_priority: false,
    items: [
      { name: 'A5 Wagyu Striploin', quantity: 1, doneness: 'Rare' },
      { name: 'Lobster Thermidor', quantity: 1, doneness: null },
    ],
  },
  {
    id: 't4',
    table_number: 21,
    status: 'cooking',
    minutes_remaining: 12,
    is_priority: false,
    items: [
      { name: 'Filet Mignon', quantity: 1, doneness: 'Medium Well' },
      { name: 'Duck Confit', quantity: 1, doneness: null },
    ],
  },
  {
    id: 't5',
    table_number: 9,
    status: 'cooking',
    minutes_remaining: 15,
    is_priority: false,
    items: [
      { name: 'The Ember', quantity: 1, doneness: 'Medium Rare' },
    ],
  },
  {
    id: 't6',
    table_number: 11,
    status: 'incoming',
    minutes_remaining: 25,
    is_priority: false,
    items: [
      { name: 'Rack of Lamb', quantity: 2, doneness: 'Medium' },
      { name: 'Tuna Tataki', quantity: 1, doneness: null },
      { name: 'Burrata & Heirloom', quantity: 1, doneness: null },
    ],
  },
  {
    id: 't7',
    table_number: 5,
    status: 'incoming',
    minutes_remaining: 30,
    is_priority: true,
    notes: 'VIP table - CEO of TechCorp',
    items: [
      { name: 'A5 Wagyu Striploin', quantity: 2, doneness: 'Rare' },
      { name: 'The Tomahawk', quantity: 1, doneness: 'Medium Rare' },
      { name: 'Obsidian Chocolate', quantity: 3, doneness: null },
    ],
  },
  {
    id: 't8',
    table_number: 18,
    status: 'incoming',
    minutes_remaining: 35,
    is_priority: false,
    items: [
      { name: 'New York Strip', quantity: 1, doneness: 'Well Done' },
      { name: 'Creme Brulee', quantity: 2, doneness: null },
    ],
  },
];

export default function Kitchen() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const handleSocketUpdate = useCallback((data) => {
    if (data.type === 'new_order') {
      setTickets((prev) => [...prev, data.ticket]);
    } else if (data.type === 'ticket_update') {
      setTickets((prev) =>
        prev.map((t) => (t.id === data.ticket.id ? data.ticket : t))
      );
    } else if (data.type === 'ticket_removed') {
      setTickets((prev) => prev.filter((t) => t.id !== data.ticket_id));
    }
  }, []);

  const { connected } = useKitchenSocket('downtown', handleSocketUpdate);

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const res = await api.get('/admin/kitchen/tickets', {
          params: { franchise_id: 'downtown' },
        });
        if (res.data?.length > 0) {
          setTickets(res.data);
        } else {
          setTickets(fallbackTickets);
        }
      } catch {
        setTickets(fallbackTickets);
      } finally {
        setLoading(false);
      }
    };
    fetchTickets();
  }, []);

  const handleMarkReady = async (ticketId) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === ticketId ? { ...t, status: 'ready' } : t))
    );
    try {
      await api.patch(`/admin/kitchen/tickets/${ticketId}`, {
        status: 'ready',
      });
    } catch {
      // Optimistic update already applied
    }
    // Remove from board after brief display
    setTimeout(() => {
      setTickets((prev) => prev.filter((t) => t.id !== ticketId));
    }, 1000);
  };

  const handleStartCooking = async (ticketId) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === ticketId ? { ...t, status: 'cooking' } : t))
    );
    try {
      await api.patch(`/admin/kitchen/tickets/${ticketId}`, {
        status: 'cooking',
      });
    } catch {
      // Optimistic update already applied
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/kitchen/tickets', {
        params: { franchise_id: 'downtown' },
      });
      if (res.data?.length > 0) {
        setTickets(res.data);
      }
    } catch {
      // Keep current data
    } finally {
      setLoading(false);
    }
  };

  const activeTickets = tickets.filter(
    (t) => t.status !== 'ready' && t.status !== 'served'
  );

  return (
    <div className="p-8 h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-3xl text-text-primary">
            Live Kitchen
          </h1>
          <p className="text-text-muted text-sm mt-1">
            Franchise Downtown &middot; {activeTickets.length} active tickets
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {connected ? (
              <>
                <Wifi size={16} className="text-green-400" />
                <span className="text-green-400 text-xs">Live</span>
              </>
            ) : (
              <>
                <WifiOff size={16} className="text-red-400" />
                <span className="text-red-400 text-xs">Disconnected</span>
              </>
            )}
          </div>
          <button
            onClick={handleRefresh}
            className="text-text-muted hover:text-gold transition-colors p-2"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      <KitchenBoard
        tickets={activeTickets}
        onMarkReady={handleMarkReady}
        onStartCooking={handleStartCooking}
      />
    </div>
  );
}
