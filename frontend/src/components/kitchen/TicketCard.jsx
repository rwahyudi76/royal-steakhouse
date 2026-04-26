import { motion } from 'framer-motion';
import { Clock, AlertTriangle } from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

export default function TicketCard({ ticket, onMarkReady, onStartCooking }) {
  const isOverdue = ticket.minutes_remaining < 0;
  const timeDisplay = isOverdue
    ? `-${Math.abs(ticket.minutes_remaining)}:00`
    : `${ticket.minutes_remaining}:00`;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`bg-obsidian-surface border p-4 ${
        isOverdue ? 'border-red-500' : 'border-obsidian-border'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="font-serif text-lg text-text-primary">
            Table {ticket.table_number}
          </span>
          {ticket.is_priority && (
            <Badge color="red">VIP</Badge>
          )}
        </div>
        <div
          className={`flex items-center gap-1 text-sm font-sans ${
            isOverdue ? 'text-red-400' : 'text-text-muted'
          }`}
        >
          {isOverdue ? <AlertTriangle size={14} /> : <Clock size={14} />}
          {timeDisplay}
        </div>
      </div>

      <div className="space-y-2 mb-4">
        {ticket.items?.map((item, i) => (
          <div
            key={i}
            className="flex items-center justify-between text-sm"
          >
            <div className="flex items-center gap-2">
              <span className="text-gold font-semibold">
                {item.quantity}x
              </span>
              <span className="text-text-primary">{item.name}</span>
            </div>
            {item.doneness && (
              <span className="text-text-muted text-xs uppercase">
                {item.doneness}
              </span>
            )}
          </div>
        ))}
      </div>

      {ticket.notes && (
        <p className="text-text-muted text-xs italic mb-3 border-l-2 border-gold/30 pl-2">
          {ticket.notes}
        </p>
      )}

      <div className="flex gap-2">
        {ticket.status === 'incoming' && onStartCooking && (
          <Button
            variant="secondary"
            size="sm"
            className="flex-1"
            onClick={() => onStartCooking(ticket.id)}
          >
            Start Cooking
          </Button>
        )}
        {(ticket.status === 'cooking' || ticket.status === 'fire_now') &&
          onMarkReady && (
            <Button
              variant="primary"
              size="sm"
              className="flex-1"
              onClick={() => onMarkReady(ticket.id)}
            >
              Mark Ready
            </Button>
          )}
      </div>
    </motion.div>
  );
}
