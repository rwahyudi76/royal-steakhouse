import { motion } from 'framer-motion';
import { Heart, MessageCircle } from 'lucide-react';
import StarRating from '../ui/StarRating';

export default function ReviewCard({ review, index = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1 }}
      className="bg-obsidian-surface border border-obsidian-border overflow-hidden group"
    >
      {review.image_url && (
        <div className="aspect-[4/3] overflow-hidden">
          <img
            src={review.image_url}
            alt={review.dish_name ? `${review.dish_name} review` : `Dining experience by ${review.username}`}
            loading="lazy"
            width="600"
            height="450"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              e.target.src = '/placeholder-food.svg';
            }}
          />
        </div>
      )}
      <div className="p-5">
        <StarRating rating={review.rating} className="mb-3" />
        <p className="text-text-secondary text-sm leading-relaxed mb-4 line-clamp-3">
          {review.text}
        </p>
        <div className="flex items-center justify-between">
          <span className="text-text-muted text-xs font-sans uppercase tracking-wider">
            {review.username}
          </span>
          <div className="flex items-center gap-4">
            <button
              className="flex items-center gap-1 text-text-muted hover:text-red-400 transition-colors"
              aria-label={`Like review, ${review.likes || 0} like${(review.likes || 0) !== 1 ? 's' : ''}`}
            >
              <Heart size={14} aria-hidden="true" />
              <span className="text-xs" aria-hidden="true">{review.likes || 0}</span>
            </button>
            <button
              className="flex items-center gap-1 text-text-muted hover:text-gold transition-colors"
              aria-label={`View comments, ${review.comments || 0} comment${(review.comments || 0) !== 1 ? 's' : ''}`}
            >
              <MessageCircle size={14} aria-hidden="true" />
              <span className="text-xs" aria-hidden="true">{review.comments || 0}</span>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
