import { motion } from 'framer-motion';

export default function CategoryTabs({
  categories,
  activeCategory,
  onChange,
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      {categories.map((cat) => (
        <button
          key={cat.id || cat}
          onClick={() => onChange(cat.id || cat)}
          className={`relative px-6 py-3 text-xs uppercase tracking-widest font-sans font-semibold whitespace-nowrap transition-colors ${
            (cat.id || cat) === activeCategory
              ? 'text-gold'
              : 'text-text-muted hover:text-text-secondary'
          }`}
        >
          {cat.name || cat}
          {(cat.id || cat) === activeCategory && (
            <motion.div
              layoutId="categoryUnderline"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold"
            />
          )}
        </button>
      ))}
    </div>
  );
}
