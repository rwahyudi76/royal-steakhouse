import { Outlet } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import { useRequireAuth } from '../../hooks/useAuth';

export default function AdminLayout() {
  const { isAuthenticated } = useRequireAuth();

  if (!isAuthenticated) return null;

  return (
    <div className="flex min-h-screen bg-obsidian-base">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
