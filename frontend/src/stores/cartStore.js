import { create } from 'zustand';

const useCartStore = create((set, get) => ({
  items: [],
  franchiseId: null,
  tableNumber: null,
  isOpen: false,

  setContext: (franchiseId, tableNumber) => set({ franchiseId, tableNumber }),

  addItem: (menuItem, quantity = 1, notes = '') => {
    const { items } = get();
    const existing = items.find(
      (i) => i.id === menuItem.id && i.notes === notes
    );
    if (existing) {
      set({
        items: items.map((i) =>
          i.id === menuItem.id && i.notes === notes
            ? { ...i, quantity: i.quantity + quantity }
            : i
        ),
      });
    } else {
      set({
        items: [
          ...items,
          {
            id: menuItem.id,
            name: menuItem.name,
            price: menuItem.price,
            image: menuItem.image_url,
            quantity,
            notes,
          },
        ],
      });
    }
  },

  removeItem: (id) => {
    set({ items: get().items.filter((i) => i.id !== id) });
  },

  updateQuantity: (id, quantity) => {
    if (quantity <= 0) {
      get().removeItem(id);
      return;
    }
    set({
      items: get().items.map((i) => (i.id === id ? { ...i, quantity } : i)),
    });
  },

  clearCart: () => set({ items: [] }),

  toggleCart: () => set({ isOpen: !get().isOpen }),
  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),

  get total() {
    return get().items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  },

  getTotal: () => get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
  getItemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
}));

export default useCartStore;
