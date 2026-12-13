import React, { useState, useEffect } from 'react';
import { Menu, Bell, Database } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { IssueService } from '../../services/issues.service';
import { Link } from 'react-router-dom';

interface TopbarProps {
  onToggleSidebar?: () => void;
  title?: string;
}

export const Topbar: React.FC<TopbarProps> = ({ onToggleSidebar, title }) => {
  const { user, role } = useAuth();
  const [unreadCount, setUnreadCount] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    const fetchUnread = async () => {
      try {
        let count = 0;
        if (user?.role === 'staff') {
          const staffNotifs = await IssueService.getStaffNotifications(user?.id, user?.department);
          count = staffNotifs.filter((n) => !n.read).length;
        } else {
          const notifs = await IssueService.getNotifications(user?.id);
          count = notifs.filter((n) => !n.read).length;
        }
        if (isMounted) {
          setUnreadCount(count);
        }
      } catch (err) {
        console.warn('Failed to fetch notifications in topbar:', err);
      }
    };

    fetchUnread();

    const handleNotifUpdate = () => {
      fetchUnread();
    };

    window.addEventListener('civicfix:notifications-updated', handleNotifUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('civicfix:notifications-updated', handleNotifUpdate);
    };
  }, [user?.id, user?.role, user?.department]);

  return (
    <div className="sticky top-3 z-30 px-4 sm:px-6 lg:px-8 w-full pt-1 mb-2 transition-all">
      <header className="h-16 border border-slate-300 bg-white/95 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between rounded-2xl shadow-subtle">
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-xl text-navy-800 hover:bg-slate-100 transition-colors"
            aria-label="Toggle navigation drawer"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        {title && (
          <h1 className="text-[16px] sm:text-[20px] font-semibold leading-7 text-[#1F2937] tracking-tight truncate max-w-[160px] xs:max-w-[220px] sm:max-w-none">
            {title}
          </h1>
        )}
      </div>

      <div className="flex items-center gap-3">
        {/* Backend Connectivity Status Pill */}
        <div
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
            isSupabaseConfigured
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
          title={isSupabaseConfigured ? 'Supabase connected' : 'Local persistent storage active (Supabase .env keys pending)'}
        >
          <Database className="w-3.5 h-3.5" />
          <span>{isSupabaseConfigured ? 'Supabase Live' : 'Demo State'}</span>
        </div>

        {/* Notifications Icon Link */}
        <Link
          to={role === 'citizen' ? '/citizen/notifications' : role === 'staff' ? '/staff/notifications' : '/admin/complaints'}
          className="relative p-2 rounded-xl text-slate-500 hover:text-navy-900 hover:bg-slate-100 transition-colors"
          title={unreadCount > 0 ? `${unreadCount} unread notification(s)` : 'Notifications'}
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-forest-600 text-white text-[10px] font-black px-1 ring-2 ring-white shadow-subtle animate-in zoom-in-75">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        {/* User Info Capsule */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <img
            src={user?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&q=80'}
            alt={user?.name || 'User avatar'}
            className="w-8 h-8 rounded-full object-cover border border-slate-200"
          />
          <div className="hidden md:block text-left">
            <p className="text-xs font-bold text-navy-900 leading-tight">{user?.name || 'Citizen'}</p>
            <p className="text-[10px] font-medium text-slate-500 capitalize">{user?.role || 'Guest'}</p>
          </div>
        </div>
      </div>
    </header>
    </div>
  );
};
