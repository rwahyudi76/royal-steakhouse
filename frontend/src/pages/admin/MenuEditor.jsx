import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit3, Trash2, Save, X, Image, Loader2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import api from '../../api/client';

const fallbackMenuItems = [
  { id: 1, name: 'The Tomahawk', category: 'steaks', price: 1850000, description: 'Bone-in ribeye, 45-day dry-aged', is_available: true, image_url: 'https://images.unsplash.com/photo-1558030006-450675393462?w=200' },
  { id: 2, name: 'A5 Wagyu Striploin', category: 'steaks', price: 3200000, description: 'Miyazaki Prefecture A5 grade', is_available: true, image_url: 'https://images.unsplash.com/photo-1504973960431-1c1c6e3b4e09?w=200' },
  { id: 3, name: 'The Ember', category: 'steaks', price: 2450000, description: '800g bone-in filet, black garlic ash', is_available: true, image_url: 'https://images.unsplash.com/photo-1600891964092-4316c288032e?w=200' },
  { id: 4, name: 'Classic Ribeye', category: 'steaks', price: 685000, description: '350g USDA Prime, charcoal-grilled', is_available: true, image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=200' },
  { id: 5, name: 'Wagyu Tartare', category: 'starters', price: 285000, description: 'Hand-cut A4 wagyu, quail egg yolk', is_available: true, image_url: 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=200' },
  { id: 6, name: 'Bone Marrow Bruschetta', category: 'starters', price: 195000, description: 'Roasted bone marrow, gremolata', is_available: false, image_url: 'https://images.unsplash.com/photo-1608039829572-9b8d1e10dcae?w=200' },
  { id: 7, name: 'Duck Confit', category: 'mains', price: 425000, description: 'Slow-cooked leg, cherry gastrique', is_available: true, image_url: 'https://images.unsplash.com/photo-1580476262798-bddd9f4b7369?w=200' },
  { id: 8, name: 'Obsidian Chocolate', category: 'desserts', price: 165000, description: 'Dark chocolate fondant, gold leaf', is_available: true, image_url: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=200' },
];

const categoryOptions = ['starters', 'steaks', 'mains', 'desserts'];

export default function MenuEditor() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [form, setForm] = useState({
    name: '',
    category: 'steaks',
    price: '',
    description: '',
    image_url: '',
    is_available: true,
  });

  useEffect(() => {
    document.title = 'Menu Editor — Admin | Royal Steakhouse';
  }, []);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await api.get('/admin/menu');
        if (res.data?.length > 0) setItems(res.data);
        else setItems(fallbackMenuItems);
      } catch {
        setItems(fallbackMenuItems);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const formatPrice = (price) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);

  const updateForm = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const openCreate = () => {
    setEditingItem(null);
    setForm({
      name: '',
      category: 'steaks',
      price: '',
      description: '',
      image_url: '',
      is_available: true,
    });
    setShowForm(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      price: String(item.price),
      description: item.description,
      image_url: item.image_url || '',
      is_available: item.is_available,
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    const payload = {
      ...form,
      price: parseInt(form.price),
    };

    if (editingItem) {
      setItems((prev) =>
        prev.map((i) => (i.id === editingItem.id ? { ...i, ...payload } : i))
      );
      try {
        await api.put(`/admin/menu/${editingItem.id}`, payload);
      } catch { /* optimistic */ }
    } else {
      const newItem = { ...payload, id: Date.now() };
      setItems((prev) => [...prev, newItem]);
      try {
        await api.post('/admin/menu', payload);
      } catch { /* optimistic */ }
    }
    setShowForm(false);
  };

  const handleDelete = async (id) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    try {
      await api.delete(`/admin/menu/${id}`);
    } catch { /* optimistic */ }
  };

  const toggleAvailability = async (item) => {
    const newValue = !item.is_available;
    setItems((prev) =>
      prev.map((i) =>
        i.id === item.id ? { ...i, is_available: newValue } : i
      )
    );
    try {
      await api.patch(`/admin/menu/${item.id}`, { is_available: newValue });
    } catch { /* optimistic */ }
  };

  const filtered =
    categoryFilter === 'all'
      ? items
      : items.filter((i) => i.category === categoryFilter);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <Loader2 className="animate-spin text-gold" size={32} aria-label="Loading menu items" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-serif text-3xl text-text-primary">
            Menu Editor
          </h1>
          <p className="text-text-muted text-sm mt-1">
            {items.length} items &middot;{' '}
            {items.filter((i) => !i.is_available).length} unavailable
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={openCreate}>
          <span className="flex items-center gap-2">
            <Plus size={16} />
            Add Item
          </span>
        </Button>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto">
        {['all', ...categoryOptions].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-4 py-2 text-xs uppercase tracking-widest font-sans border whitespace-nowrap transition-colors ${
              categoryFilter === cat
                ? 'bg-gold text-obsidian-base border-gold'
                : 'border-obsidian-border text-text-muted hover:border-text-muted'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {filtered.map((item) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Card
                className={`relative ${
                  !item.is_available ? 'opacity-50' : ''
                }`}
              >
                <div className="flex gap-4">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="w-20 h-20 object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-obsidian-muted flex items-center justify-center flex-shrink-0">
                      <Image size={24} className="text-text-muted" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-text-primary text-sm font-semibold truncate">
                      {item.name}
                    </h3>
                    <p className="text-gold text-sm mt-1">
                      {formatPrice(item.price)}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge color={item.is_available ? 'green' : 'red'}>
                        {item.is_available ? 'Available' : 'Unavailable'}
                      </Badge>
                      <span className="text-text-muted text-xs capitalize">
                        {item.category}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 mt-4 pt-4 border-t border-obsidian-border">
                  <button
                    onClick={() => openEdit(item)}
                    className="flex items-center gap-1 text-text-muted hover:text-gold text-xs transition-colors"
                  >
                    <Edit3 size={12} />
                    Edit
                  </button>
                  <button
                    onClick={() => toggleAvailability(item)}
                    className="flex items-center gap-1 text-text-muted hover:text-gold text-xs transition-colors"
                  >
                    {item.is_available ? 'Mark Unavailable' : 'Mark Available'}
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="flex items-center gap-1 text-text-muted hover:text-red-400 text-xs transition-colors ml-auto"
                  >
                    <Trash2 size={12} />
                    Delete
                  </button>
                </div>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={editingItem ? 'Edit Menu Item' : 'New Menu Item'}
      >
        <div className="space-y-4">
          <Input
            label="Name"
            value={form.name}
            onChange={(e) => updateForm('name', e.target.value)}
            placeholder="e.g., The Tomahawk"
          />
          <div>
            <label className="text-text-muted text-xs uppercase tracking-widest font-sans block mb-1">
              Category
            </label>
            <select
              value={form.category}
              onChange={(e) => updateForm('category', e.target.value)}
              className="w-full bg-transparent border-b border-text-muted focus:border-gold text-text-primary py-2 outline-none font-sans"
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat} className="bg-obsidian-base capitalize">
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Price (IDR)"
            type="number"
            value={form.price}
            onChange={(e) => updateForm('price', e.target.value)}
            placeholder="e.g., 1850000"
          />
          <div>
            <label className="text-text-muted text-xs uppercase tracking-widest font-sans block mb-1">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) => updateForm('description', e.target.value)}
              rows={3}
              className="w-full bg-transparent border-b border-text-muted focus:border-gold text-text-primary py-2 outline-none font-sans placeholder:text-text-muted/50 transition-colors resize-none"
              placeholder="Describe the dish..."
            />
          </div>
          <Input
            label="Image URL"
            value={form.image_url}
            onChange={(e) => updateForm('image_url', e.target.value)}
            placeholder="https://..."
          />
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_available}
              onChange={(e) => updateForm('is_available', e.target.checked)}
              className="accent-gold w-4 h-4"
            />
            <span className="text-text-secondary text-sm">Available</span>
          </label>
          <Button
            variant="primary"
            className="w-full"
            onClick={handleSave}
            disabled={!form.name || !form.price}
          >
            <span className="flex items-center justify-center gap-2">
              <Save size={16} />
              {editingItem ? 'Update Item' : 'Create Item'}
            </span>
          </Button>
        </div>
      </Modal>
    </div>
  );
}
