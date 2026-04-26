import { useState } from 'react';
import Input from '../ui/Input';
import Button from '../ui/Button';

export default function GuestForm({ onSubmit, submitting }) {
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    special_requests: '',
  });

  const update = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Input
          label="First Name"
          value={form.first_name}
          onChange={(e) => update('first_name', e.target.value)}
          placeholder="John"
          required
        />
        <Input
          label="Last Name"
          value={form.last_name}
          onChange={(e) => update('last_name', e.target.value)}
          placeholder="Doe"
          required
        />
      </div>
      <Input
        label="Email"
        type="email"
        value={form.email}
        onChange={(e) => update('email', e.target.value)}
        placeholder="john@example.com"
        required
      />
      <Input
        label="Phone"
        type="tel"
        value={form.phone}
        onChange={(e) => update('phone', e.target.value)}
        placeholder="+62 812 3456 7890"
      />
      <div>
        <label className="text-text-muted text-xs uppercase tracking-widest font-sans block mb-1">
          Special Requests
        </label>
        <textarea
          value={form.special_requests}
          onChange={(e) => update('special_requests', e.target.value)}
          rows={3}
          className="w-full bg-transparent border-b border-text-muted focus:border-gold text-text-primary py-2 outline-none font-sans placeholder:text-text-muted/50 transition-colors resize-none"
          placeholder="Any allergies, celebrations, or seating preferences..."
        />
      </div>
      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={submitting || !form.first_name || !form.email}
      >
        {submitting ? 'Confirming...' : 'Confirm Reservation'}
      </Button>
    </form>
  );
}
