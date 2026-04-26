export default function TimeSlots({ selectedTime, onSelect }) {
  const slots = [
    '17:00', '17:30', '18:00', '18:30', '19:00', '19:30',
    '20:00', '20:30', '21:00', '21:30', '22:00',
  ];

  return (
    <div className="flex flex-wrap gap-3">
      {slots.map((time) => (
        <button
          key={time}
          onClick={() => onSelect(time)}
          className={`px-5 py-3 text-sm font-sans tracking-wider border transition-colors ${
            selectedTime === time
              ? 'bg-gold text-obsidian-base border-gold font-semibold'
              : 'border-obsidian-border text-text-secondary hover:border-gold hover:text-gold'
          }`}
        >
          {time}
        </button>
      ))}
    </div>
  );
}
