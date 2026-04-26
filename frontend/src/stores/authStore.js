import { create } from 'zustand';
import api from '../api/client';

const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('rs_token') || null,
  isLoading: false,
  error: null,

  setUser: (user) => set({ user }),

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/auth/login', { email, password });
      const { access_token, user } = res.data;
      localStorage.setItem('rs_token', access_token);
      set({ token: access_token, user, isLoading: false });
      return true;
    } catch (err) {
      set({
        error: err.response?.data?.detail || 'Login failed',
        isLoading: false,
      });
      return false;
    }
  },

  register: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/auth/register', data);
      const { access_token, user } = res.data;
      localStorage.setItem('rs_token', access_token);
      set({ token: access_token, user, isLoading: false });
      return true;
    } catch (err) {
      set({
        error: err.response?.data?.detail || 'Registration failed',
        isLoading: false,
      });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem('rs_token');
    set({ user: null, token: null });
  },

  fetchProfile: async () => {
    const { token } = get();
    if (!token) return;
    try {
      const res = await api.get('/auth/me');
      set({ user: res.data });
    } catch {
      get().logout();
    }
  },
}));

export default useAuthStore;
