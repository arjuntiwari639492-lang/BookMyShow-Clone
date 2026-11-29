import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Building2,
  Armchair,
  Ticket,
  CreditCard,
  History,
  ArrowLeft,
  Shield,
  Film
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const AdminSidebar = () => {
  const { user, logout } = useAuth();

  const links = [
    { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/shows', icon: Calendar, label: 'Shows Schedule' },
    { to: '/admin/theaters', icon: Building2, label: 'Theaters & Screens' },
    { to: '/admin/seats', icon: Armchair, label: 'Seat Management' },
    { to: '/admin/bookings', icon: Ticket, label: 'Bookings & Orders' },
    { to: '/admin/payments', icon: CreditCard, label: 'Payments & Revenue' },
    { to: '/admin/logs', icon: History, label: 'Audit Logs' },
  ];

  return (
    <aside className="w-64 bg-darkNav-900 text-gray-300 flex flex-col flex-shrink-0 border-r border-darkNav-800 min-h-[calc(100vh-64px)]">
      {/* Brand Header */}
      <div className="p-5 border-b border-darkNav-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center text-white shadow-md">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-wide">
              Cine<span className="text-brand-500">Pass</span> Admin
            </h1>
            <p className="text-[10px] text-brand-100/80 font-medium">Operations Center</p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                  isActive
                    ? 'bg-brand-500 text-white shadow-md shadow-brand-500/30'
                    : 'text-gray-300 hover:text-white hover:bg-darkNav-800'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Admin User Profile & Back to Store */}
      <div className="p-4 border-t border-darkNav-800 bg-subnav space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-brand-500/20 text-brand-500 border border-brand-500/30 flex items-center justify-center text-xs font-bold">
            {user?.name?.charAt(0) || 'A'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-white truncate">{user?.name || 'Admin'}</p>
            <p className="text-[10px] text-gray-400 truncate">{user?.email}</p>
          </div>
        </div>

        <Link
          to="/"
          className="flex items-center justify-center gap-2 w-full py-2 px-3 bg-darkNav-800 hover:bg-brand-500 text-gray-200 hover:text-white rounded-lg text-xs font-medium transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit to Customer Store</span>
        </Link>
      </div>
    </aside>
  );
};

export default AdminSidebar;
