import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { getDiscountRequests } from '../../utils/storage';
import { useStorageData } from '../../hooks/useStorageData';
import { isAdminRole } from '../../utils/helpers';
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  FileText,
  LogOut,
  Moon,
  Sun,
  Menu,
  X,
  ChevronRight,
  UserRound,
  Receipt,
} from 'lucide-react';

export default function Sidebar({ role }) {
  const { user, logout } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const discountRequests = useStorageData(getDiscountRequests);
  const pendingDiscountCount = isAdminRole(role) ? discountRequests.filter(r => r.status === 'pending').length : 0;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const adminLinks = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/admin/employees', icon: Users, label: 'Funcionários' },
    { to: '/admin/clients', icon: UserRound, label: 'Clientes' },
    { to: '/admin/products', icon: Package, label: 'Produtos' },
    { to: '/admin/sales', icon: ShoppingCart, label: 'Vendas' },
    { to: '/admin/expenses', icon: Receipt, label: 'Despesas' },
    { to: '/admin/reports', icon: FileText, label: 'Relatórios' },
  ];

  const employeeLinks = [
    { to: '/employee', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/employee/clients', icon: UserRound, label: 'Clientes' },
    { to: '/employee/sales', icon: ShoppingCart, label: 'Vendas' },
  ];

  const links = isAdminRole(role) ? adminLinks : employeeLinks;

  const navContent = (
    <>
      {/* Logo */}
      <div className="px-6 py-5">
        <div className="flex items-center gap-3">
          <img src="/logo.jpeg" alt="Empire Select" className="w-10 h-10 rounded-xl object-cover shadow-lg" />
          <div>
            <h1 className="text-lg font-bold text-gray-900 dark:text-white">Empire Select</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {isAdminRole(role) ? 'Administração' : 'Painel'}
            </p>
          </div>
        </div>
      </div>

      {/* User Info */}
      <div className="px-4 mb-4">
        <div className="px-4 py-3 rounded-xl bg-gradient-to-r from-primary-500/10 to-accent-500/10 dark:from-primary-500/20 dark:to-accent-500/20 border border-primary-200/50 dark:border-primary-800/50">
          <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{user?.name}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.username || user?.email}</p>
          <span className="inline-block mt-1 px-2 py-0.5 text-xs font-medium rounded-full bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300">
            {role === 'admin' ? 'Administrador' : role === 'manager' ? 'Gerente' : user?.position}
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all group ${
                isActive
                  ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
              }`
            }
          >
            <link.icon size={20} />
            <span>{link.label}</span>
            {link.to === '/admin' && link.end && pendingDiscountCount > 0 && (
              <span className="ml-auto mr-1 w-5 h-5 bg-red-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center animate-pulse">
                {pendingDiscountCount}
              </span>
            )}
            <ChevronRight size={16} className={`ml-auto opacity-0 group-hover:opacity-100 transition-opacity ${link.to === '/admin' && link.end && pendingDiscountCount > 0 ? 'hidden' : ''}`} />
          </NavLink>
        ))}
      </nav>

      {/* Bottom Actions */}
      <div className="px-3 pb-4 space-y-1">
        <button
          onClick={toggleTheme}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white w-full transition-all"
        >
          {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          <span>{darkMode ? 'Modo Claro' : 'Modo Escuro'}</span>
        </button>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 w-full transition-all"
        >
          <LogOut size={20} />
          <span>Sair</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2.5 rounded-xl bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-700"
      >
        {mobileOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-72 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col transform transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {navContent}
      </aside>
    </>
  );
}
