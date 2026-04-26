import { Minus, Plus, Trash2 } from 'lucide-react';
import useCartStore from '../../stores/cartStore';

export default function CartItem({ item }) {
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  const formatPrice = (price) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);

  return (
    <div className="flex gap-4 py-4 border-b border-obsidian-border">
      {item.image && (
        <img
          src={item.image}
          alt={item.name}
          className="w-16 h-16 object-cover flex-shrink-0"
        />
      )}
      <div className="flex-1 min-w-0">
        <h4 className="text-text-primary text-sm font-sans font-medium truncate">
          {item.name}
        </h4>
        <p className="text-gold text-sm mt-1">
          {formatPrice(item.price)}
        </p>
        {item.notes && (
          <p className="text-text-muted text-xs mt-1 italic">{item.notes}</p>
        )}
      </div>
      <div className="flex flex-col items-end gap-2">
        <button
          onClick={() => removeItem(item.id)}
          className="text-text-muted hover:text-red-400 transition-colors"
        >
          <Trash2 size={14} />
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => updateQuantity(item.id, item.quantity - 1)}
            className="w-7 h-7 flex items-center justify-center border border-obsidian-border text-text-secondary hover:border-gold hover:text-gold transition-colors"
          >
            <Minus size={12} />
          </button>
          <span className="text-text-primary text-sm font-sans w-5 text-center">
            {item.quantity}
          </span>
          <button
            onClick={() => updateQuantity(item.id, item.quantity + 1)}
            className="w-7 h-7 flex items-center justify-center border border-obsidian-border text-text-secondary hover:border-gold hover:text-gold transition-colors"
          >
            <Plus size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
