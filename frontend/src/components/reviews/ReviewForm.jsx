import { useState } from 'react';
import Input from '../ui/Input';
import Button from '../ui/Button';
import StarRating from '../ui/StarRating';
import api from '../../api/client';

export default function ReviewForm({ onSubmitted }) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0 || !text.trim()) return;

    setSubmitting(true);
    try {
      await api.post('/reviews', { rating, text: text.trim() });
      setRating(0);
      setText('');
      onSubmitted?.();
    } catch (err) {
      console.error('Review submission failed:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="text-text-muted text-xs uppercase tracking-widest font-sans block mb-2">
          Your Rating
        </label>
        <StarRating
          rating={rating}
          interactive
          onChange={setRating}
          size={24}
        />
      </div>
      <div>
        <label className="text-text-muted text-xs uppercase tracking-widest font-sans block mb-2">
          Your Experience
        </label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          className="w-full bg-transparent border-b border-text-muted focus:border-gold text-text-primary py-2 outline-none font-sans placeholder:text-text-muted/50 transition-colors resize-none"
          placeholder="Tell us about your dining experience..."
        />
      </div>
      <Button
        type="submit"
        variant="primary"
        disabled={submitting || rating === 0 || !text.trim()}
      >
        {submitting ? 'Submitting...' : 'Submit Review'}
      </Button>
    </form>
  );
}
