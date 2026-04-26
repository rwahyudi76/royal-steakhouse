import { AnimatePresence } from 'framer-motion';
import TicketCard from './TicketCard';

const columnConfig = {
  fire_now: {
    title: 'FIRE NOW',
    color: 'text-red-400',
    borderColor: 'border-red-500',
    bgColor: 'bg-red-500/5',
  },
  cooking: {
    title: 'COOKING',
    color: 'text-gold',
    borderColor: 'border-gold',
    bgColor: 'bg-gold/5',
  },
  incoming: {
    title: 'INCOMING',
    color: 'text-text-muted',
    borderColor: 'border-obsidian-border',
    bgColor: 'bg-obsidian-elevated/30',
  },
};

export default function StatusColumn({
  status,
  tickets,
  onMarkReady,
  onStartCooking,
}) {
  const config = columnConfig[status];

  return (
    <div className={`flex flex-col ${config.bgColor} border-t-2 ${config.borderColor}`}>
      <div className="p-4 flex items-center justify-between">
        <h3
          className={`font-sans text-xs uppercase tracking-widest font-bold ${config.color}`}
        >
          {config.title}
        </h3>
        <span className={`text-xs font-sans ${config.color}`}>
          {tickets.length}
        </span>
      </div>

      <div className="p-3 space-y-3 flex-1 overflow-y-auto max-h-[calc(100vh-200px)]">
        <AnimatePresence>
          {tickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              onMarkReady={onMarkReady}
              onStartCooking={onStartCooking}
            />
          ))}
        </AnimatePresence>
        {tickets.length === 0 && (
          <p className="text-text-muted text-sm text-center py-8">
            No tickets
          </p>
        )}
      </div>
    </div>
  );
}
