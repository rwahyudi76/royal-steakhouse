import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import useAuthStore from '../stores/authStore';

export default function Register() {
  const navigate = useNavigate();
  const { register, isLoading, error } = useAuthStore();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    document.title = 'Create Account — Royal Steakhouse';
  }, []);

  const update = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    if (form.password !== form.confirmPassword) {
      setLocalError('Passwords do not match');
      return;
    }
    if (form.password.length < 8) {
      setLocalError('Password must be at least 8 characters');
      return;
    }

    const success = await register({
      name: form.name,
      email: form.email,
      password: form.password,
    });
    if (success) {
      navigate('/admin');
    }
  };

  const displayError = localError || error;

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
            Create Account
          </p>
        </div>

        <div className="bg-obsidian-surface border border-obsidian-border p-8">
          <h1 className="font-serif text-2xl text-text-primary mb-8 text-center">
            Register
          </h1>

          {displayError && (
            <div role="alert" aria-live="polite" className="bg-red-500/10 border border-red-500/30 p-3 mb-6">
              <p className="text-red-400 text-sm text-center">{displayError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              label="Full Name"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="John Doe"
              required
            />
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="john@example.com"
              required
            />
            <Input
              label="Password"
              type="password"
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              placeholder="Minimum 8 characters"
              required
            />
            <Input
              label="Confirm Password"
              type="password"
              value={form.confirmPassword}
              onChange={(e) => update('confirmPassword', e.target.value)}
              placeholder="Repeat your password"
              required
            />
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="text-text-muted text-sm hover:text-gold transition-colors"
            >
              Already have an account?{' '}
              <span className="text-gold">Sign In</span>
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
