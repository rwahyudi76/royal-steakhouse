import { motion, AnimatePresence } from 'framer-motion';
import { X, ShoppingBag } from 'lucide-react';
import Button from '../ui/Button';
import CartItem from './CartItem';
import useCartStore from '../../stores/cartStore';
import api from '../../api/client';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Simple toast helper (no external dep needed)
function showErrorToast(message) {
  const el = document.createElement('div');
  el.setAttribute('role', 'alert');
  el.setAttribute('aria-live', 'assertive');
  el.style.cssText =
    'position:fixed;bottom:1.5rem;left:50%;transform:translateX(-50%);background:#ef4444;color:#fff;padding:0.75rem 1.5rem;z-index:9999;font-family:sans-serif;font-size:0.875rem;max-width:90vw;text-align:center;';
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => document.body.removeChild(el), 4000);
}

export default function CartDrawer() {
  const { items, isOpen, closeCart, clearCart, getTotal, franchiseId, tableNumber } =
    useCartStore();
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const formatPrice = (price) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setSubmitting(true);
    try {
      const payload = {
        franchise_id: franchiseId || 'downtown',
        table_number: tableNumber || 1,
        items: items.map((item) => ({
          menu_item_id: item.id,
          quantity: item.quantity,
          notes: item.notes || '',
        })),
      };
      const res = await api.post('/orders', payload);
      clearCart();
      closeCart();
      navigate(`/order/${res.data.order_number}`);
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Order failed:', err);
      }
      showErrorToast('Order failed. Please try again or ask staff for assistance.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50"
            onClick={closeCart}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.3 }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-obsidian-base border-l border-obsidian-border z-50 flex flex-col"
          >
            <div className="flex items-center justify-between p-6 border-b border-obsidian-border">
              <div className="flex items-center gap-3">
                <ShoppingBag size={20} className="text-gold" />
                <h3 className="font-serif text-xl text-text-primary">
                  Your Order
                </h3>
              </div>
              <button
                onClick={closeCart}
                aria-label="Close cart"
                className="text-text-muted hover:text-gold transition-colors"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <ShoppingBag size={48} className="text-obsidian-border mb-4" />
                  <p className="text-text-muted">Your cart is empty</p>
                </div>
              ) : (
                items.map((item) => (
                  <CartItem key={item.id} item={item} />
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 border-t border-obsidian-border space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-text-secondary font-sans uppercase text-sm tracking-widest">
                    Total
                  </span>
                  <span className="text-gold font-serif text-xl">
                    {formatPrice(getTotal())}
                  </span>
                </div>
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={handleCheckout}
                  disabled={submitting}
                >
                  {submitting ? 'Placing Order...' : 'Place Order'}
                </Button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
