import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import useAuthStore from '../stores/authStore';

export default function Login() {
  const navigate = useNavigate();
  const { login, isLoading, error } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    document.title = 'Sign In — Royal Steakhouse';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await login(email, password);
    if (success) {
      navigate('/admin');
    }
  };

  return (
    <div className="min-h-screen bg-obsidian-base flex items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-12">
          <Link to="/" className="font-serif text-3xl text-gold">
            ROYAL STEAKHOUSE
          </Link>
          <p className="text-text-muted text-sm mt-2 uppercase tracking-widest font-sans">
            Staff Portal
          </p>
        </div>

        <div className="bg-obsidian-surface border border-obsidian-border p-8">
          <h1 className="font-serif text-2xl text-text-primary mb-8 text-center">
            Sign In
          </h1>

          {error && (
            <div role="alert" aria-live="polite" className="bg-red-500/10 border border-red-500/30 p-3 mb-6">
              <p className="text-red-400 text-sm text-center">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@royalsteakhouse.id"
              required
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? 'Signing In...' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link
              to="/register"
              className="text-text-muted text-sm hover:text-gold transition-colors"
            >
              Don&apos;t have an account?{' '}
              <span className="text-gold">Register</span>
            </Link>
          </div>
        </div>

        <div className="text-center mt-8">
          <Link
            to="/"
            className="text-text-muted text-xs hover:text-gold transition-colors uppercase tracking-widest"
          >
            &larr; Back to Website
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
