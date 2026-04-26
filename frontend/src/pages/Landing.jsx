import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import CartDrawer from '../components/cart/CartDrawer';
import Button from '../components/ui/Button';
import FeaturedItem from '../components/menu/FeaturedItem';
import StarRating from '../components/ui/StarRating';
import Input from '../components/ui/Input';
import api from '../api/client';

const featuredItems = [
  {
    name: 'The Tomahawk',
    description:
      'A bone-in ribeye masterpiece, dry-aged 45 days, kissed by open flame. Served with truffle bone marrow butter.',
    price: 1850000,
    image:
      'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80',
  },
  {
    name: 'A5 Wagyu Striploin',
    description:
      'Miyazaki Prefecture A5 grade. Seared tableside on volcanic stone. Served with wasabi microgreens.',
    price: 3200000,
    image:
      'https://images.unsplash.com/photo-1504973960431-1c1c6e3b4e09?w=800&q=80',
  },
  {
    name: 'The Ember',
    description:
      'Our signature 800g bone-in filet, encrusted with black garlic ash and finished with 24k gold leaf.',
    price: 2450000,
    image:
      'https://images.unsplash.com/photo-1600891964092-4316c288032e?w=800&q=80',
  },
];

const reviews = [
  {
    id: 1,
    username: 'Alexandra M.',
    text: 'The Tomahawk was unlike anything I have ever experienced. The char, the tenderness, the bone marrow butter melting over every slice. This is not just dinner, it is theater.',
    rating: 5,
    image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600',
  },
  {
    id: 2,
    username: 'David Chen',
    text: 'Walked in skeptical. Left a devotee. The A5 Wagyu dissolved on my tongue like silk. Service was impeccable. The obsidian interior sets a mood that is hard to forget.',
    rating: 5,
    image_url: 'https://images.unsplash.com/photo-1432139555190-58524dae6a55?w=600',
  },
  {
    id: 3,
    username: 'Priya Waskita',
    text: 'The Ember is worth every rupiah. The black garlic ash crust adds this smoky depth that pairs perfectly with their cabernet. A Jakarta gem.',
    rating: 4,
    image_url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600',
  },
];

const restaurantSchema = {
  '@context': 'https://schema.org',
  '@type': 'Restaurant',
  name: 'Royal Steakhouse',
  description:
    'Premium steakhouse in Jakarta featuring A5 Wagyu and dry-aged steaks',
  servesCuisine: 'Steakhouse',
  priceRange: '$$$',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Jl. Sudirman No. 88',
    addressLocality: 'Jakarta Selatan',
    postalCode: '12190',
    addressCountry: 'ID',
  },
  telephone: '+62-21-5555-8888',
  url: 'https://royalsteakhouse.id',
};

export default function Landing() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Royal Steakhouse — Premium A5 Wagyu Jakarta';
  }, []);

  const [reservationForm, setReservationForm] = useState({
    name: '',
    email: '',
    date: '',
    guests: '2',
    time: '19:00',
  });
  const [reservationSubmitting, setReservationSubmitting] = useState(false);
  const [reservationSuccess, setReservationSuccess] = useState(false);
  const [reservationError, setReservationError] = useState('');

  const updateField = (field, value) =>
    setReservationForm((prev) => ({ ...prev, [field]: value }));

  const handleReservation = async (e) => {
    e.preventDefault();
    setReservationSubmitting(true);
    setReservationError('');
    try {
      await api.post('/reservations', {
        guest_name: reservationForm.name,
        email: reservationForm.email,
        date: reservationForm.date,
        time: reservationForm.time,
        guests: parseInt(reservationForm.guests),
        area: 'main_dining',
      });
      setReservationSuccess(true);
    } catch (err) {
      setReservationError(
        'Reservation failed. Please try again or call us directly at +62 21 5555 8888.'
      );
      if (import.meta.env.DEV) {
        console.error('Reservation error:', err);
      }
    } finally {
      setReservationSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian-base overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantSchema) }}
      />
      <Navbar />
      <CartDrawer />

      {/* Hero */}
      <section id="main-content" className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1920"
            alt="Steakhouse atmosphere"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-obsidian-base/40 via-transparent to-obsidian-base" />
        </div>

        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-gold text-xs uppercase tracking-[0.3em] font-sans mb-6"
          >
            Est. 2019 &mdash; Jakarta
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="font-serif text-5xl md:text-7xl lg:text-8xl text-text-primary leading-tight mb-8"
          >
            SMOKE. FIRE.
            <br />
            <span className="text-gold">PERFECTION.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="text-text-secondary text-lg md:text-xl font-sans max-w-2xl mx-auto mb-12 leading-relaxed"
          >
            Where premium cuts meet artisanal fire. An obsidian sanctuary
            devoted to the primal beauty of flame-kissed perfection.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate('/reserve')}
            >
              Reserve a Table
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => navigate('/menu')}
            >
              Explore the Menu
            </Button>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="absolute bottom-12 left-1/2 -translate-x-1/2"
          aria-hidden="true"
        >
          <div className="w-px h-16 bg-gradient-to-b from-transparent to-gold/50" />
        </motion.div>
      </section>

      {/* Obsidian & Amber */}
      <section className="section-spacing overflow-hidden">
        <div className="container-narrow">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <p className="text-gold text-xs uppercase tracking-[0.3em] font-sans mb-4">
                The Experience
              </p>
              <h2 className="font-serif text-4xl md:text-5xl text-text-primary mb-6 leading-tight">
                Obsidian &amp; Amber
              </h2>
              <p className="text-text-secondary leading-relaxed mb-6">
                Step into a world where darkness meets warmth. Our interior is
                carved from volcanic inspiration — obsidian walls absorbing the
                amber glow of open flames, hand-forged iron fixtures casting
                dancing shadows, and the intoxicating aroma of oak-fired
                perfection surrounding every table.
              </p>
              <p className="text-text-secondary leading-relaxed mb-8">
                Every detail has been considered: the weight of the cutlery in
                your hand, the temperature of the stone beneath your plate, the
                precise moment your steak reaches your table — seared, rested,
                and ready.
              </p>
              <Button variant="ghost" onClick={() => navigate('/reserve')}>
                Experience It Yourself &rarr;
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              <img
                src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80"
                alt="Restaurant interior"
                loading="lazy"
                width="800"
                height="1000"
                className="w-full aspect-[4/5] object-cover"
                onError={(e) => {
                  e.target.src = '/placeholder-food.svg';
                }}
              />
              <div className="absolute -bottom-6 -left-6 bg-obsidian-surface border border-gold p-6">
                <p className="font-serif text-3xl text-gold">7+</p>
                <p className="text-text-muted text-xs uppercase tracking-widest mt-1">
                  Years of Excellence
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Masterpieces in Meat */}
      <section className="section-spacing bg-obsidian-surface">
        <div className="container-narrow">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-gold text-xs uppercase tracking-[0.3em] font-sans mb-4">
              From Our Block
            </p>
            <h2 className="font-serif text-4xl md:text-5xl text-text-primary">
              Masterpieces in Meat
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredItems.map((item, i) => (
              <FeaturedItem key={item.name} item={item} index={i} />
            ))}
          </div>

          <div className="text-center mt-12">
            <Button variant="secondary" onClick={() => navigate('/menu')}>
              View Full Menu
            </Button>
          </div>
        </div>
      </section>

      {/* Whispers in the Dark — Reviews */}
      <section className="section-spacing">
        <div className="container-narrow">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-gold text-xs uppercase tracking-[0.3em] font-sans mb-4">
              Testimonials
            </p>
            <h2 className="font-serif text-4xl md:text-5xl text-text-primary">
              Whispers in the Dark
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((review, i) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="bg-obsidian-surface border border-obsidian-border p-6"
              >
                {review.image_url && (
                  <div className="aspect-video overflow-hidden mb-4 -mx-6 -mt-6">
                    <img
                      src={review.image_url}
                      alt={`Dining experience reviewed by ${review.username}`}
                      loading="lazy"
                      width="600"
                      height="400"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.src = '/placeholder-food.svg';
                      }}
                    />
                  </div>
                )}
                <StarRating rating={review.rating} className="mb-3" />
                <p className="text-text-secondary text-sm leading-relaxed mb-4 italic">
                  &ldquo;{review.text}&rdquo;
                </p>
                <p className="text-text-muted text-xs uppercase tracking-widest font-sans">
                  {review.username}
                </p>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Button variant="ghost" onClick={() => navigate('/social')}>
              Read More Reviews &rarr;
            </Button>
          </div>
        </div>
      </section>

      {/* Secure Your Table — Inline Reservation */}
      <section className="section-spacing bg-obsidian-surface">
        <div className="container-narrow max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <p className="text-gold text-xs uppercase tracking-[0.3em] font-sans mb-4">
              Don&apos;t Wait
            </p>
            <h2 className="font-serif text-4xl md:text-5xl text-text-primary">
              Secure Your Table
            </h2>
          </motion.div>

          {reservationSuccess ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-12"
            >
              <div className="w-16 h-16 bg-gold/20 flex items-center justify-center mx-auto mb-6">
                <svg
                  className="w-8 h-8 text-gold"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h3 className="font-serif text-2xl text-text-primary mb-2">
                Reservation Confirmed
              </h3>
              <p className="text-text-secondary">
                We&apos;ll send a confirmation to your email shortly.
              </p>
            </motion.div>
          ) : (
            <motion.form
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              onSubmit={handleReservation}
              className="space-y-6"
            >
              {reservationError && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="bg-red-500/10 border border-red-500/30 p-3"
                >
                  <p className="text-red-400 text-sm text-center">
                    {reservationError}
                  </p>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Input
                  label="Full Name"
                  value={reservationForm.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="Your name"
                  required
                />
                <Input
                  label="Email"
                  type="email"
                  value={reservationForm.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="your@email.com"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <Input
                  label="Date"
                  type="date"
                  value={reservationForm.date}
                  onChange={(e) => updateField('date', e.target.value)}
                  required
                />
                <div>
                  <label className="text-text-muted text-xs uppercase tracking-widest font-sans block mb-1">
                    Guests
                  </label>
                  <select
                    value={reservationForm.guests}
                    onChange={(e) => updateField('guests', e.target.value)}
                    className="w-full bg-transparent border-b border-text-muted focus:border-gold text-text-primary py-2 outline-none font-sans"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n} className="bg-obsidian-base">
                        {n} {n === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-text-muted text-xs uppercase tracking-widest font-sans block mb-1">
                    Time
                  </label>
                  <select
                    value={reservationForm.time}
                    onChange={(e) => updateField('time', e.target.value)}
                    className="w-full bg-transparent border-b border-text-muted focus:border-gold text-text-primary py-2 outline-none font-sans"
                  >
                    {[
                      '17:00', '17:30', '18:00', '18:30', '19:00',
                      '19:30', '20:00', '20:30', '21:00', '21:30',
                    ].map((t) => (
                      <option key={t} value={t} className="bg-obsidian-base">
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="text-center pt-4">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={reservationSubmitting}
                >
                  {reservationSubmitting
                    ? 'Reserving...'
                    : 'Reserve a Table'}
                </Button>
              </div>
            </motion.form>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
