import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { QrCode, Camera } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

export default function QRScan() {
  const navigate = useNavigate();
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    document.title = 'Scan QR Code — Royal Steakhouse';
  }, []);

  const handleManualEntry = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    // Expected format: franchise-slug/table-number or just table number
    const parts = manualCode.trim().split('/');
    if (parts.length === 2) {
      navigate(`/menu/${parts[0]}/${parts[1]}`);
    } else {
      navigate(`/menu/downtown/${parts[0]}`);
    }
  };

  const startScan = () => {
    setScanning(true);
    // Simulate QR scan with camera permission
    // In production, this would use the camera API
    setTimeout(() => {
      setScanning(false);
      navigate('/menu/downtown/14');
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-obsidian-base">
      <Navbar />

      <div className="pt-28 px-6 min-h-[80vh] flex items-center justify-center">
        <div className="max-w-md w-full text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="w-20 h-20 bg-obsidian-surface border border-gold flex items-center justify-center mx-auto mb-8">
              <QrCode size={40} className="text-gold" />
            </div>

            <h1 className="font-serif text-3xl text-text-primary mb-4">
              Scan Table QR
            </h1>
            <p className="text-text-secondary mb-12">
              Point your camera at the QR code on your table to view the digital
              menu and place orders.
            </p>

            {scanning ? (
              <div className="aspect-square max-w-xs mx-auto bg-obsidian-surface border border-gold relative overflow-hidden mb-8">
                <div className="absolute inset-0 flex items-center justify-center">
                  <Camera size={48} className="text-gold/30" />
                </div>
                <motion.div
                  animate={{ y: ['0%', '100%', '0%'] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute left-0 right-0 h-0.5 bg-gold"
                />
                <p className="absolute bottom-4 left-0 right-0 text-text-muted text-xs">
                  Scanning...
                </p>
              </div>
            ) : (
              <Button
                variant="primary"
                size="lg"
                className="w-full mb-8"
                onClick={startScan}
              >
                <span className="flex items-center justify-center gap-2">
                  <Camera size={18} />
                  Open Camera
                </span>
              </Button>
            )}

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-obsidian-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-obsidian-base px-4 text-text-muted text-xs uppercase tracking-widest">
                  Or enter code manually
                </span>
              </div>
            </div>

            <form onSubmit={handleManualEntry} className="space-y-4">
              <Input
                label="Table Code"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="e.g., downtown/14 or just 14"
              />
              <Button
                type="submit"
                variant="secondary"
                size="md"
                className="w-full"
                disabled={!manualCode.trim()}
              >
                Go to Menu
              </Button>
            </form>
          </motion.div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
