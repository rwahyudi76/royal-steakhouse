import { Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Menu from './pages/Menu';
import SocialFeed from './pages/SocialFeed';
import Reservation from './pages/Reservation';
import QRScan from './pages/QRScan';
import OrderTracking from './pages/OrderTracking';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';
import AdminLayout from './components/layout/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import Kitchen from './pages/admin/Kitchen';
import Orders from './pages/admin/Orders';
import MenuEditor from './pages/admin/MenuEditor';
import Reservations from './pages/admin/Reservations';
import Analytics from './pages/admin/Analytics';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/menu" element={<Menu />} />
      <Route path="/menu/:franchiseSlug/:tableNumber" element={<Menu />} />
      <Route path="/social" element={<SocialFeed />} />
      <Route path="/reserve" element={<Reservation />} />
      <Route path="/scan" element={<QRScan />} />
      <Route path="/order/:orderNumber" element={<OrderTracking />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/profile" element={<Profile />} />

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="kitchen" element={<Kitchen />} />
        <Route path="orders" element={<Orders />} />
        <Route path="menu" element={<MenuEditor />} />
        <Route path="reservations" element={<Reservations />} />
        <Route path="analytics" element={<Analytics />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
