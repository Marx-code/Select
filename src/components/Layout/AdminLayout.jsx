import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useAuth } from '../../context/AuthContext';
import BirthdayBell from '../UI/BirthdayBell';

export default function AdminLayout() {
  const { user } = useAuth();
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950">
      <Sidebar role={user?.role || 'admin'} />
      <main className="flex-1 overflow-y-auto relative">
        {/* Top-right notification bell */}
        <div className="fixed top-4 right-4 z-30 lg:absolute lg:top-6 lg:right-6">
          <BirthdayBell />
        </div>
        <div className="p-4 lg:p-8 pt-16 lg:pt-8 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
