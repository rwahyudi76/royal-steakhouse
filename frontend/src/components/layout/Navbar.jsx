import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ShoppingBag } from 'lucide-react';
import useCartStore from '../../stores/cartStore';
import useAuthStore from '../../stores/authStore';

const navLinks = [
  { path: '/', label: 'Home' },
  { path: '/menu', label: 'Menu' },
  { path: '/reserve', label: 'Reservations' },
  { path: '/social', label: 'Social' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const itemCount = useCartStore((s) => s.getItemCount());
  const openCart = useCartStore((s) => s.openCart);
  const token = useAuthStore((s) => s.token);

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 bg-obsidian-base/90 backdrop-blur-md border-b border-obsidian-border">
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-20">
        <Link to="/" className="font-serif text-2xl text-gold tracking-wide">
          ROYAL STEAKHOUSE
        </Link>

        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`text-sm uppercase tracking-widest font-sans transition-colors ${
                location.pathname === link.path
                  ? 'text-gold'
                  : 'text-text-secondary hover:text-gold'
              }`}
            >
              {link.label}
            </Link>
          ))}

          {token ? (
            <Link
              to="/profile"
              className="text-sm uppercase tracking-widest font-sans text-text-secondary hover:text-gold transition-colors"
            >
              Profile
            </Link>
          ) : (
            <Link
              to="/login"
              className="text-sm uppercase tracking-widest font-sans text-text-secondary hover:text-gold transition-colors"
            >
              Sign In
            </Link>
          )}

          <button
            onClick={openCart}
            aria-label={itemCount > 0 ? `Open cart, ${itemCount} item${itemCount !== 1 ? 's' : ''}` : 'Open cart'}
            className="relative text-text-secondary hover:text-gold transition-colors"
          >
            <ShoppingBag size={20} aria-hidden="true" />
            {itemCount > 0 && (
              <span aria-hidden="true" className="absolute -top-2 -right-2 bg-gold text-obsidian-base text-xs w-5 h-5 flex items-center justify-center font-semibold">
                {itemCount}
              </span>
            )}
          </button>
        </div>

        <button
          className="md:hidden text-text-secondary"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
        >
          {mobileOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden bg-obsidian-base border-b border-obsidian-border overflow-hidden"
          >
            <div className="px-6 py-4 flex flex-col gap-4">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileOpen(false)}
                  className={`text-sm uppercase tracking-widest font-sans ${
                    location.pathname === link.path
                      ? 'text-gold'
                      : 'text-text-secondary'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                to={token ? '/profile' : '/login'}
                onClick={() => setMobileOpen(false)}
                className="text-sm uppercase tracking-widest font-sans text-text-secondary"
              >
                {token ? 'Profile' : 'Sign In'}
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
