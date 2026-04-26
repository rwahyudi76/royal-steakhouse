import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Flame,
  ClipboardList,
  BookOpen,
  CalendarDays,
  BarChart3,
  LogOut,
} from 'lucide-react';
import useAuthStore from '../../stores/authStore';

const links = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/admin/kitchen', icon: Flame, label: 'Live Kitchen' },
  { to: '/admin/orders', icon: ClipboardList, label: 'Orders' },
  { to: '/admin/menu', icon: BookOpen, label: 'Menu Editor' },
  { to: '/admin/reservations', icon: CalendarDays, label: 'Reservations' },
  { to: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
];

export default function AdminSidebar() {
  const logout = useAuthStore((s) => s.logout);

  return (
    <aside className="w-64 min-h-screen bg-obsidian-surface border-r border-obsidian-border flex flex-col">
      <div className="p-6 border-b border-obsidian-border">
        <h2 className="font-serif text-xl text-gold">ROYAL</h2>
        <p className="text-text-muted text-xs uppercase tracking-widest mt-1">
          Command Center
        </p>
      </div>

      <nav className="flex-1 p-4 flex flex-col gap-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 text-sm font-sans transition-colors ${
                isActive
                  ? 'bg-gold/10 text-gold border-l-2 border-gold'
                  : 'text-text-secondary hover:text-gold hover:bg-obsidian-muted/30'
              }`
            }
          >
            <link.icon size={18} />
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-obsidian-border">
        <button
          onClick={logout}
          className="flex items-center gap-3 px-4 py-3 text-sm text-text-muted hover:text-red-400 transition-colors w-full"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
