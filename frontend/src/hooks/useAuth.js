import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/authStore';

export function useAuth() {
  const { user, token, fetchProfile } = useAuthStore();

  useEffect(() => {
    if (token && !user) {
      fetchProfile();
    }
  }, [token, user, fetchProfile]);

  return { user, token, isAuthenticated: !!token };
}

export function useRequireAuth(redirectTo = '/login') {
  const { token } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      navigate(redirectTo, { replace: true });
    }
  }, [token, navigate, redirectTo]);

  return { isAuthenticated: !!token };
}
