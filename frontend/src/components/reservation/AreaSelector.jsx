import { motion } from 'framer-motion';

const areas = [
  {
    id: 'main_dining',
    name: 'Main Dining',
    description: 'Classic elegance under dim chandeliers',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600',
    capacity: '2-8 guests',
  },
  {
    id: 'lounge',
    name: 'Lounge',
    description: 'Relaxed atmosphere with craft cocktails',
    image: 'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=600',
    capacity: '2-4 guests',
  },
  {
    id: 'terrace',
    name: 'Terrace',
    description: 'Open air dining under the stars',
    image: 'https://images.unsplash.com/photo-1559329007-40df8a9345d8?w=600',
    capacity: '2-6 guests',
  },
  {
    id: 'chefs_counter',
    name: "Chef's Counter",
    description: 'Front-row seat to culinary artistry',
    image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600',
    capacity: '1-4 guests',
  },
];

export default function AreaSelector({ selectedArea, onSelect }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {areas.map((area) => (
        <motion.button
          key={area.id}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onSelect(area.id)}
          className={`relative overflow-hidden border text-left ${
            selectedArea === area.id
              ? 'border-gold'
              : 'border-obsidian-border hover:border-text-muted'
          }`}
        >
          <div className="aspect-[16/9] overflow-hidden">
            <img
              src={area.image}
              alt={area.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-obsidian-base/90 to-transparent" />
          </div>
          <div className="absolute bottom-0 left-0 right-0 p-4">
            <h4 className="font-serif text-lg text-text-primary">
              {area.name}
            </h4>
            <p className="text-text-muted text-xs mt-1">{area.description}</p>
            <span className="text-gold text-xs mt-1 block">
              {area.capacity}
            </span>
          </div>
          {selectedArea === area.id && (
            <div className="absolute top-3 right-3 w-6 h-6 bg-gold flex items-center justify-center">
              <svg
                className="w-4 h-4 text-obsidian-base"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
          )}
        </motion.button>
      ))}
    </div>
  );
}
