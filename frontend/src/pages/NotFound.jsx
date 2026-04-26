import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';

export default function NotFound() {
  useEffect(() => {
    document.title = 'Page Not Found — Royal Steakhouse';
  }, []);

  return (
    <div className="min-h-screen bg-obsidian-base flex items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <p className="font-serif text-8xl text-gold mb-4" aria-hidden="true">
          404
        </p>
        <h1 className="font-serif text-2xl text-text-primary mb-4">
          Page Not Found
        </h1>
        <p className="text-text-secondary max-w-md mx-auto mb-8">
          It seems this table has not been set yet. Let us guide you back to a
          more comfortable seat.
        </p>
        <Link to="/">
          <Button variant="primary">Return Home</Button>
        </Link>
      </motion.div>
    </div>
  );
}
