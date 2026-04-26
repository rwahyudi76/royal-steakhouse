import { motion } from 'framer-motion';
import Button from '../ui/Button';
import useCartStore from '../../stores/cartStore';

export default function MenuCard({ item }) {
  const addItem = useCartStore((s) => s.addItem);

  const formatPrice = (price) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="bg-obsidian-surface border border-obsidian-border group"
    >
      <div className="aspect-[4/3] overflow-hidden">
        <img
          src={item.image_url || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800'}
          alt={item.name}
          loading="lazy"
          width="600"
          height="450"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onError={(e) => {
            e.target.src = '/placeholder-food.svg';
          }}
        />
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="font-serif text-lg text-text-primary">{item.name}</h3>
          <span className="text-gold font-sans font-semibold text-sm whitespace-nowrap">
            {formatPrice(item.price)}
          </span>
        </div>
        <p className="text-text-secondary text-sm leading-relaxed mb-4 line-clamp-2">
          {item.description}
        </p>
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          onClick={() => addItem(item)}
        >
          Add to Order
        </Button>
      </div>
    </motion.div>
  );
}
