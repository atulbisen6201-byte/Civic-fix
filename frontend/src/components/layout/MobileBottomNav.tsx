import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Compass, Plus, MapPin, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const MobileBottomNav: React.FC = () => {
  const { user, role } = useAuth();
  const location = useLocation();

  const getDashboardPath = () => {
    if (!user) return '/login';
    switch (role) {
      case 'admin':
        return '/admin/dashboard';
      case 'staff':
        return '/staff/dashboard';
      case 'citizen':
      default:
        return '/citizen/dashboard';
    }
  };

  const navItems = [
    {
      label: 'Home',
      path: '/',
      icon: Home,
      exact: true,
    },
    {
      label: 'Explore',
      path: '/explore',
      icon: Compass,
      exact: false,
    },
    {
      label: 'Report',
      path: user ? '/citizen/report' : '/login?redirect=/citizen/report',
      icon: Plus,
      isFab: true,
    },
    {
      label: 'Map',
      path: '/map',
      icon: MapPin,
      exact: false,
    },
    {
      label: user ? 'Account' : 'Log In',
      path: getDashboardPath(),
      icon: User,
      exact: false,
    },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-lg border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] transition-transform"
      aria-label="Mobile Navigation"
    >
      <div className="flex items-center justify-around max-w-md mx-auto relative">
        {navItems.map((item) => {
          const Icon = item.icon;

          if (item.isFab) {
            return (
              <NavLink
                key={item.label}
                to={item.path}
                className="flex flex-col items-center justify-center -translate-y-4 group focus:outline-none"
                aria-label="Report an Issue"
              >
                <div className="w-13 h-13 rounded-full bg-forest-800 text-white flex items-center justify-center shadow-elevated border-4 border-white group-active:scale-95 transition-transform duration-150 ring-2 ring-forest-700/20">
                  <Icon className="w-6 h-6 stroke-[2.5]" />
                </div>
                <span className="text-[10px] font-bold text-forest-900 mt-0.5 tracking-tight">
                  Report
                </span>
              </NavLink>
            );
          }

          const isActive = item.exact
            ? location.pathname === item.path
            : location.pathname.startsWith(item.path);

          return (
            <NavLink
              key={item.label}
              to={item.path}
              className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all duration-150 relative ${
                isActive
                  ? 'text-forest-800 font-bold'
                  : 'text-slate-500 hover:text-navy-900 font-medium'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform duration-150 ${isActive ? 'scale-110' : ''}`} />
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-forest-700" />
                )}
              </div>
              <span className={`text-[10px] mt-1 tracking-tight ${isActive ? 'text-forest-800' : 'text-slate-500'}`}>
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
