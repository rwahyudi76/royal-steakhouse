import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-obsidian-surface border-t border-obsidian-border">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="md:col-span-2">
            <h3 className="font-serif text-2xl text-gold mb-4">
              ROYAL STEAKHOUSE
            </h3>
            <p className="text-text-secondary text-sm leading-relaxed max-w-md">
              An obsidian sanctuary where premium cuts meet artisanal
              craftsmanship. Every dish is a testament to the primal beauty of
              fire-kissed perfection.
            </p>
          </div>

          <div>
            <h4 className="font-serif text-sm uppercase tracking-widest text-gold mb-4">
              Navigation
            </h4>
            <div className="flex flex-col gap-3">
              <Link
                to="/menu"
                className="text-text-secondary text-sm hover:text-gold transition-colors"
              >
                Menu
              </Link>
              <Link
                to="/reserve"
                className="text-text-secondary text-sm hover:text-gold transition-colors"
              >
                Reservations
              </Link>
              <Link
                to="/social"
                className="text-text-secondary text-sm hover:text-gold transition-colors"
              >
                Social Dining
              </Link>
              <Link
                to="/scan"
                className="text-text-secondary text-sm hover:text-gold transition-colors"
              >
                Scan QR
              </Link>
            </div>
          </div>

          <div>
            <h4 className="font-serif text-sm uppercase tracking-widest text-gold mb-4">
              Contact
            </h4>
            <div className="flex flex-col gap-3 text-text-secondary text-sm">
              <p>Jl. Sudirman No. 88</p>
              <p>Jakarta Selatan, 12190</p>
              <p>+62 21 5555 8888</p>
              <p>reserve@royalsteakhouse.id</p>
            </div>
          </div>
        </div>

        <div className="border-t border-obsidian-border mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-text-muted text-xs">
            &copy; {new Date().getFullYear()} Royal Steakhouse. All rights
            reserved.
          </p>
          <div className="flex gap-6">
            <a
              href="#"
              className="text-text-muted text-xs hover:text-gold transition-colors"
            >
              Privacy Policy
            </a>
            <a
              href="#"
              className="text-text-muted text-xs hover:text-gold transition-colors"
            >
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
