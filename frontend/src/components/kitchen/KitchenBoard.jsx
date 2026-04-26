import StatusColumn from './StatusColumn';

export default function KitchenBoard({
  tickets,
  onMarkReady,
  onStartCooking,
}) {
  const fireNow = tickets.filter((t) => t.status === 'fire_now');
  const cooking = tickets.filter((t) => t.status === 'cooking');
  const incoming = tickets.filter((t) => t.status === 'incoming');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full">
      <StatusColumn
        status="fire_now"
        tickets={fireNow}
        onMarkReady={onMarkReady}
        onStartCooking={onStartCooking}
      />
      <StatusColumn
        status="cooking"
        tickets={cooking}
        onMarkReady={onMarkReady}
        onStartCooking={onStartCooking}
      />
      <StatusColumn
        status="incoming"
        tickets={incoming}
        onMarkReady={onMarkReady}
        onStartCooking={onStartCooking}
      />
    </div>
  );
}
