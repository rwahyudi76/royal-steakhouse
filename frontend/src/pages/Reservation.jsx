import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Minus, Plus } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import CartDrawer from '../components/cart/CartDrawer';
import Calendar from '../components/reservation/Calendar';
import AreaSelector from '../components/reservation/AreaSelector';
import TimeSlots from '../components/reservation/TimeSlots';
import GuestForm from '../components/reservation/GuestForm';
import api from '../api/client';

export default function Reservation() {
  const [step, setStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedArea, setSelectedArea] = useState(null);
  const [guestCount, setGuestCount] = useState(2);
  const [selectedTime, setSelectedTime] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [confirmationData, setConfirmationData] = useState(null);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    document.title = 'Reserve Your Table — Royal Steakhouse Jakarta';
  }, []);

  const handleGuestSubmit = async (guestData) => {
    setSubmitting(true);
    setSubmitError('');
    try {
      const payload = {
        ...guestData,
        date: format(selectedDate, 'yyyy-MM-dd'),
        time: selectedTime,
        guests: guestCount,
        area: selectedArea,
      };
      const res = await api.post('/reservations', payload);
      setConfirmationData(res.data);
      setConfirmed(true);
    } catch (err) {
      setSubmitError(
        'Reservation failed. Please try again or call us at +62 21 5555 8888.'
      );
      if (import.meta.env.DEV) {
        console.error('Reservation error:', err);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="min-h-screen bg-obsidian-base">
        <Navbar />
        <CartDrawer />
        <div className="pt-28 px-6 min-h-[80vh] flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full text-center"
          >
            <div className="w-20 h-20 bg-gold/20 flex items-center justify-center mx-auto mb-8">
              <svg className="w-10 h-10 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="font-serif text-3xl text-text-primary mb-4">
              Reservation Confirmed
            </h1>
            <p className="text-text-secondary mb-6">
              Your table awaits. We have sent a confirmation to your email.
            </p>
            <div className="bg-obsidian-surface border border-gold p-6 space-y-3 text-left">
              <div className="flex justify-between">
                <span className="text-text-muted text-sm">Confirmation</span>
                <span className="text-gold font-mono text-sm">
                  {confirmationData?.confirmation_number}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted text-sm">Date</span>
                <span className="text-text-primary text-sm">
                  {selectedDate && format(selectedDate, 'EEEE, MMMM d, yyyy')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted text-sm">Time</span>
                <span className="text-text-primary text-sm">{selectedTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted text-sm">Guests</span>
                <span className="text-text-primary text-sm">{guestCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted text-sm">Area</span>
                <span className="text-text-primary text-sm capitalize">
                  {selectedArea?.replace('_', ' ')}
                </span>
              </div>
            </div>
          </motion.div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-obsidian-base">
      <Navbar />
      <CartDrawer />

      <div className="pt-28 pb-6 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-gold text-xs uppercase tracking-[0.3em] font-sans mb-4">
            Table Booking
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-text-primary mb-4">
            Reserve Your Experience
          </h1>
          <p className="text-text-secondary max-w-xl mx-auto">
            Select your preferred date, dining area, party size, and time. We
            will prepare your perfect evening.
          </p>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="px-6 mb-12" role="navigation" aria-label="Reservation steps">
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-2">
          {['Date', 'Area', 'Guests', 'Time', 'Details'].map((label, i) => (
            <div key={label} className="flex items-center gap-2">
              <button
                onClick={() => i + 1 < step && setStep(i + 1)}
                aria-label={`Step ${i + 1}: ${label}${i + 1 === step ? ' (current)' : i + 1 < step ? ' (completed)' : ' (upcoming)'}`}
                aria-current={i + 1 === step ? 'step' : undefined}
                disabled={i + 1 > step}
                className={`w-8 h-8 flex items-center justify-center text-xs font-sans font-semibold transition-colors ${
                  i + 1 === step
                    ? 'bg-gold text-obsidian-base'
                    : i + 1 < step
                    ? 'bg-gold/20 text-gold'
                    : 'bg-obsidian-muted text-text-muted'
                }`}
              >
                {i + 1}
              </button>
              <span
                className={`text-xs font-sans hidden sm:block ${
                  i + 1 === step ? 'text-gold' : 'text-text-muted'
                }`}
              >
                {label}
              </span>
              {i < 4 && (
                <div
                  className={`w-8 h-px ${
                    i + 1 < step ? 'bg-gold' : 'bg-obsidian-border'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 pb-24">
        <div className="max-w-4xl mx-auto">
          {/* Step 1: Date */}
          {step === 1 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="max-w-md mx-auto"
            >
              <h2 className="font-serif text-2xl text-text-primary mb-6 text-center">
                Select a Date
              </h2>
              <Calendar
                selectedDate={selectedDate}
                onSelect={(date) => {
                  setSelectedDate(date);
                  setStep(2);
                }}
              />
            </motion.div>
          )}

          {/* Step 2: Area */}
          {step === 2 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <h2 className="font-serif text-2xl text-text-primary mb-6 text-center">
                Choose Your Area
              </h2>
              <AreaSelector
                selectedArea={selectedArea}
                onSelect={(area) => {
                  setSelectedArea(area);
                  setStep(3);
                }}
              />
            </motion.div>
          )}

          {/* Step 3: Guest Count */}
          {step === 3 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="max-w-sm mx-auto text-center"
            >
              <h2 className="font-serif text-2xl text-text-primary mb-8">
                Number of Guests
              </h2>
              <div className="flex items-center justify-center gap-8">
                <button
                  onClick={() => setGuestCount(Math.max(1, guestCount - 1))}
                  className="w-12 h-12 border border-obsidian-border text-text-secondary hover:border-gold hover:text-gold transition-colors flex items-center justify-center"
                >
                  <Minus size={20} />
                </button>
                <span className="font-serif text-5xl text-gold w-16 text-center">
                  {guestCount}
                </span>
                <button
                  onClick={() => setGuestCount(Math.min(12, guestCount + 1))}
                  className="w-12 h-12 border border-obsidian-border text-text-secondary hover:border-gold hover:text-gold transition-colors flex items-center justify-center"
                >
                  <Plus size={20} />
                </button>
              </div>
              <p className="text-text-muted text-sm mt-4">
                {guestCount === 1 ? '1 Guest' : `${guestCount} Guests`}
              </p>
              <button
                onClick={() => setStep(4)}
                className="mt-8 bg-gold text-obsidian-base px-8 py-3 text-sm uppercase tracking-widest font-sans font-semibold hover:bg-gold-container transition-colors"
              >
                Continue
              </button>
            </motion.div>
          )}

          {/* Step 4: Time */}
          {step === 4 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="max-w-lg mx-auto"
            >
              <h2 className="font-serif text-2xl text-text-primary mb-6 text-center">
                Select a Time
              </h2>
              <p className="text-text-muted text-sm text-center mb-8">
                {selectedDate && format(selectedDate, 'EEEE, MMMM d, yyyy')}
              </p>
              <TimeSlots
                selectedTime={selectedTime}
                onSelect={(time) => {
                  setSelectedTime(time);
                  setStep(5);
                }}
              />
            </motion.div>
          )}

          {/* Step 5: Guest Details */}
          {step === 5 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="max-w-lg mx-auto"
            >
              <h2 className="font-serif text-2xl text-text-primary mb-2 text-center">
                Guest Details
              </h2>
              <p className="text-text-muted text-sm text-center mb-8">
                {selectedDate && format(selectedDate, 'EEE, MMM d')} at{' '}
                {selectedTime} &middot; {guestCount} guest
                {guestCount > 1 ? 's' : ''} &middot;{' '}
                {selectedArea?.replace('_', ' ')}
              </p>
              {submitError && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="bg-red-500/10 border border-red-500/30 p-3 mb-4"
                >
                  <p className="text-red-400 text-sm text-center">{submitError}</p>
                </div>
              )}
              <GuestForm onSubmit={handleGuestSubmit} submitting={submitting} />
            </motion.div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}
