import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import CartDrawer from '../components/cart/CartDrawer';
import CategoryTabs from '../components/menu/CategoryTabs';
import MenuCard from '../components/menu/MenuCard';
import Button from '../components/ui/Button';
import useCartStore from '../stores/cartStore';
import api from '../api/client';

const fallbackMenu = {
  starters: {
    sectionTitle: 'Prelude',
    items: [
      {
        id: 's1',
        name: 'Wagyu Tartare',
        description: 'Hand-cut A4 wagyu, quail egg yolk, capers, shallot crisps, brioche toast',
        price: 285000,
        image_url: 'https://images.unsplash.com/photo-1504544750208-dc0358e63f7f?w=600&q=80',
      },
      {
        id: 's2',
        name: 'Bone Marrow Bruschetta',
        description: 'Roasted bone marrow, gremolata, sea salt flakes, sourdough',
        price: 195000,
        image_url: 'https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?w=600&q=80',
      },
      {
        id: 's3',
        name: 'Burrata & Heirloom',
        description: 'Creamy burrata, heirloom tomatoes, basil oil, aged balsamic reduction',
        price: 175000,
        image_url: 'https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=600&q=80',
      },
      {
        id: 's4',
        name: 'Tuna Tataki',
        description: 'Seared yellowfin, ponzu, pickled ginger, sesame, micro shiso',
        price: 225000,
        image_url: 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=600&q=80',
      },
    ],
  },
  steaks: {
    sectionTitle: 'The Block',
    items: [
      {
        id: 'st1',
        name: 'The Tomahawk',
        description: 'Bone-in ribeye, 45-day dry-aged, 1.2kg, truffle bone marrow butter',
        price: 1850000,
        image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80',
      },
      {
        id: 'st2',
        name: 'A5 Wagyu Striploin',
        description: 'Miyazaki Prefecture, seared on volcanic stone, wasabi microgreens',
        price: 3200000,
        image_url: 'https://images.unsplash.com/photo-1504973960431-1c1c6e3b4e09?w=600&q=80',
      },
      {
        id: 'st3',
        name: 'The Ember',
        description: '800g bone-in filet, black garlic ash crust, 24k gold leaf',
        price: 2450000,
        image_url: 'https://images.unsplash.com/photo-1600891964092-4316c288032e?w=600&q=80',
      },
      {
        id: 'st4',
        name: 'Classic Ribeye',
        description: '350g USDA Prime, charcoal-grilled, herb compound butter',
        price: 685000,
        image_url: 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=600&q=80',
      },
      {
        id: 'st5',
        name: 'Filet Mignon',
        description: '250g center-cut tenderloin, red wine jus, roasted garlic',
        price: 785000,
        image_url: 'https://images.unsplash.com/photo-1558030006-450675393462?w=600&q=80',
      },
      {
        id: 'st6',
        name: 'New York Strip',
        description: '400g dry-aged 28 days, peppercorn sauce, bone marrow',
        price: 625000,
        image_url: 'https://images.unsplash.com/photo-1432139555190-58524dae6a55?w=600&q=80',
      },
    ],
  },
  mains: {
    sectionTitle: 'European Mains',
    items: [
      {
        id: 'm1',
        name: 'Duck Confit',
        description: 'Slow-cooked leg, crispy skin, cherry gastrique, potato gratin',
        price: 425000,
        image_url: 'https://images.unsplash.com/photo-1580476262798-bddd9f4b7369?w=600&q=80',
      },
      {
        id: 'm2',
        name: 'Lobster Thermidor',
        description: 'Whole lobster, cognac cream, gruyere crust, asparagus',
        price: 895000,
        image_url: 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?w=600&q=80',
      },
      {
        id: 'm3',
        name: 'Rack of Lamb',
        description: 'Herb-crusted New Zealand lamb, rosemary jus, ratatouille',
        price: 595000,
        image_url: 'https://images.unsplash.com/photo-1514516345957-556ca7c90a29?w=600&q=80',
      },
    ],
  },
  desserts: {
    sectionTitle: 'Sweet Endings',
    items: [
      {
        id: 'd1',
        name: 'Obsidian Chocolate',
        description: 'Dark chocolate fondant, vanilla bean ice cream, gold leaf',
        price: 165000,
        image_url: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&q=80',
      },
      {
        id: 'd2',
        name: 'Creme Brulee',
        description: 'Tahitian vanilla, caramelized sugar, seasonal berries',
        price: 135000,
        image_url: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600&q=80',
      },
      {
        id: 'd3',
        name: 'Tiramisu Royale',
        description: 'Espresso-soaked ladyfingers, mascarpone, cocoa, Amaretto',
        price: 145000,
        image_url: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&q=80',
      },
    ],
  },
};

const categories = [
  { id: 'starters', name: 'Starters' },
  { id: 'steaks', name: 'Steaks' },
  { id: 'mains', name: 'European Mains' },
  { id: 'desserts', name: 'Desserts' },
];

export default function Menu() {
  const { franchiseSlug, tableNumber } = useParams();
  const [activeCategory, setActiveCategory] = useState('starters');
  const [menuData, setMenuData] = useState(fallbackMenu);
  const [loading, setLoading] = useState(true);
  const setContext = useCartStore((s) => s.setContext);
  const itemCount = useCartStore((s) => s.getItemCount());
  const openCart = useCartStore((s) => s.openCart);

  useEffect(() => {
    document.title = 'Digital Menu — Royal Steakhouse';
  }, []);

  useEffect(() => {
    if (franchiseSlug && tableNumber) {
      setContext(franchiseSlug, parseInt(tableNumber));
    }
  }, [franchiseSlug, tableNumber, setContext]);

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const res = await api.get('/menu', {
          params: { franchise_id: franchiseSlug || 'downtown' },
        });
        if (res.data && Object.keys(res.data).length > 0) {
          setMenuData(res.data);
        }
      } catch {
        // Use fallback data
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
  }, [franchiseSlug]);

  const currentSection = menuData[activeCategory];
  const franchiseName = franchiseSlug
    ? franchiseSlug
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    : 'Royal Steakhouse';

  return (
    <div className="min-h-screen bg-obsidian-base">
      <Navbar />
      <CartDrawer />

      {/* Header */}
      <div className="pt-28 pb-8 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-gold text-xs uppercase tracking-[0.3em] font-sans mb-2">
                {franchiseName.toUpperCase()}
              </p>
              <h1 className="font-serif text-3xl md:text-4xl text-text-primary">
                Digital Menu
              </h1>
            </div>
            {tableNumber && (
              <div className="bg-obsidian-surface border border-gold px-4 py-2 text-center">
                <p className="text-text-muted text-xs uppercase tracking-widest">
                  Table
                </p>
                <p className="font-serif text-2xl text-gold">{tableNumber}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="sticky top-20 z-30 bg-obsidian-base/95 backdrop-blur-md border-b border-obsidian-border px-6">
        <div className="max-w-7xl mx-auto">
          <CategoryTabs
            categories={categories}
            activeCategory={activeCategory}
            onChange={setActiveCategory}
          />
        </div>
      </div>

      {/* Menu Items */}
      <div className="px-6 py-12">
        <div className="max-w-7xl mx-auto">
          {currentSection && (
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <h2 className="font-serif text-2xl text-text-primary mb-8">
                {currentSection.sectionTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {currentSection.items.map((item) => (
                  <MenuCard key={item.id} item={item} />
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Floating Cart Button */}
      {itemCount > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-6 left-6 right-6 z-40 max-w-md mx-auto"
        >
          <Button
            variant="primary"
            size="lg"
            className="w-full flex items-center justify-center gap-3 shadow-lg shadow-gold/20"
            onClick={openCart}
          >
            View Order
            <span className="bg-obsidian-base/20 px-2 py-0.5 text-sm">
              {itemCount}
            </span>
          </Button>
        </motion.div>
      )}

      <Footer />
    </div>
  );
}
