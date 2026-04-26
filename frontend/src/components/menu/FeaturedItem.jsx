import { motion } from 'framer-motion';

export default function FeaturedItem({ item, index }) {
  const formatPrice = (price) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.15 }}
      className="bg-obsidian-surface border border-gold group"
    >
      <div className="aspect-[3/4] overflow-hidden">
        <img
          src={item.image}
          alt={item.name}
          loading="lazy"
          width="600"
          height="800"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          onError={(e) => {
            e.target.src = '/placeholder-food.svg';
          }}
        />
      </div>
      <div className="p-6 text-center">
        <h3 className="font-serif text-xl text-text-primary mb-2">
          {item.name}
        </h3>
        <p className="text-text-secondary text-sm leading-relaxed mb-3">
          {item.description}
        </p>
        <span className="text-gold font-serif text-lg">
          {formatPrice(item.price)}
        </span>
      </div>
    </motion.div>
  );
}
