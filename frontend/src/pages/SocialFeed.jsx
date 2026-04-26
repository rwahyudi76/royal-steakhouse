import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import CartDrawer from '../components/cart/CartDrawer';
import ReviewCard from '../components/reviews/ReviewCard';
import Button from '../components/ui/Button';
import api from '../api/client';

const fallbackReviews = [
  {
    id: 1,
    username: 'Alexandra M.',
    text: 'The Tomahawk was unlike anything I have ever experienced. The char, the tenderness, the bone marrow butter melting over every slice.',
    rating: 5,
    image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600',
    likes: 42,
    comments: 8,
  },
  {
    id: 2,
    username: 'David Chen',
    text: 'Walked in skeptical. Left a devotee. The A5 Wagyu dissolved on my tongue like silk. Service was impeccable.',
    rating: 5,
    image_url: 'https://images.unsplash.com/photo-1432139555190-58524dae6a55?w=600',
    likes: 37,
    comments: 5,
  },
  {
    id: 3,
    username: 'Priya Waskita',
    text: 'The Ember is worth every rupiah. The black garlic ash crust adds this smoky depth that pairs perfectly with their cabernet.',
    rating: 4,
    image_url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80',
    likes: 29,
    comments: 3,
  },
  {
    id: 4,
    username: 'Marco R.',
    text: 'As an Italian chef, I do not give five stars easily. But the bone marrow bruschetta here rivals anything I have had in Rome. Bravo.',
    rating: 5,
    image_url: 'https://images.unsplash.com/photo-1600891964092-4316c288032e?w=600',
    likes: 56,
    comments: 12,
  },
  {
    id: 5,
    username: 'Sarah K.',
    text: 'Date night perfection. The ambiance, the wine list, and that Creme Brulee. We will be regulars.',
    rating: 5,
    image_url: 'https://images.unsplash.com/photo-1470324161839-ce2bb6fa6bc3?w=600',
    likes: 23,
    comments: 4,
  },
  {
    id: 6,
    username: 'Tommy Santoso',
    text: 'Brought my clients here for a business dinner. The private dining area and sommelier service sealed the deal. Literally.',
    rating: 5,
    image_url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600',
    likes: 18,
    comments: 2,
  },
  {
    id: 7,
    username: 'Anya P.',
    text: 'The Duck Confit was incredible but that chocolate fondant stole the show. Rich, warm, with the perfect crackle.',
    rating: 4,
    image_url: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600',
    likes: 31,
    comments: 6,
  },
  {
    id: 8,
    username: 'James L.',
    text: 'Third visit this month. The Classic Ribeye with herb butter is my comfort food now. Consistently outstanding.',
    rating: 5,
    image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600',
    likes: 15,
    comments: 1,
  },
  {
    id: 9,
    username: 'Dewi A.',
    text: 'The terrace at sunset with a glass of their recommended Malbec was magical. Food matched the view.',
    rating: 4,
    image_url: 'https://images.unsplash.com/photo-1559329007-40df8a9345d8?w=600',
    likes: 44,
    comments: 9,
  },
];

export default function SocialFeed() {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [visibleCount, setVisibleCount] = useState(6);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Reviews & Social — Royal Steakhouse';
  }, []);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await api.get('/reviews');
        if (res.data?.length > 0) {
          setReviews(res.data);
        } else {
          setReviews(fallbackReviews);
        }
      } catch {
        setReviews(fallbackReviews);
      } finally {
        setLoading(false);
      }
    };
    fetchReviews();
  }, []);

  const visibleReviews = reviews.slice(0, visibleCount);
  const hasMore = visibleCount < reviews.length;

  return (
    <div className="min-h-screen bg-obsidian-base">
      <Navbar />
      <CartDrawer />

      <div className="pt-28 pb-6 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-gold text-xs uppercase tracking-[0.3em] font-sans mb-4">
            Community
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-text-primary mb-4">
            Social Dining
          </h1>
          <p className="text-text-secondary max-w-xl mx-auto">
            Real experiences from our guests. Every review is a story of fire,
            flavor, and unforgettable moments.
          </p>
        </div>
      </div>

      <div className="px-6 py-12">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="bg-obsidian-surface border border-obsidian-border animate-pulse"
                >
                  <div className="aspect-[4/3] bg-obsidian-muted" />
                  <div className="p-5 space-y-3">
                    <div className="h-4 bg-obsidian-muted w-24" />
                    <div className="h-3 bg-obsidian-muted w-full" />
                    <div className="h-3 bg-obsidian-muted w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleReviews.map((review, i) => (
                  <ReviewCard key={review.id} review={review} index={i} />
                ))}
              </div>

              {hasMore && (
                <div className="text-center mt-12">
                  <Button
                    variant="secondary"
                    onClick={() => setVisibleCount((c) => c + 6)}
                  >
                    Load More Experiences
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Persistent CTA */}
      <section className="py-20 px-6 bg-obsidian-surface border-t border-obsidian-border">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="font-serif text-3xl text-text-primary mb-4">
            Ready for Your Own Experience?
          </h2>
          <p className="text-text-secondary mb-8">
            Join the conversation. Reserve your table and create memories worth
            sharing.
          </p>
          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate('/reserve')}
          >
            Book a Table
          </Button>
        </div>
      </section>

      <Footer />
    </div>
  );
}
