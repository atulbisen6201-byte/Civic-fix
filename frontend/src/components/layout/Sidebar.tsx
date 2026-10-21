import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  PlusCircle, 
  FileText, 
  Bell, 
  User as UserIcon, 
  ClipboardList, 
  FolderTree, 
  Users, 
  BarChart3, 
  CheckCircle2, 
  LogOut, 
  X, 
  History, 
  Compass, 
  MapPin,
  Settings,
  ShieldCheck,
  HardHat,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { Logo } from '../common/Logo';

interface SidebarProps {
  role: UserRole;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ role, onCloseMobile }) => {
  const { user, logout } = useAuth();

  const getNavItems = () => {
    switch (role) {
      case 'admin':
        return [
          { label: 'Admin Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
          { label: 'All Complaints', path: '/admin/complaints', icon: ClipboardList },
          { label: 'Staff Assignments', path: '/admin/assignments', icon: Users },
          { label: 'Manage Citizens & Staff', path: '/admin/users', icon: UserCheck },
          { label: 'Categories & Priorities', path: '/admin/categories', icon: FolderTree },
          { label: 'Analytics & Reports', path: '/admin/analytics', icon: BarChart3 },
          { label: 'Audit Logs & History', path: '/admin/audit-logs', icon: History },
          { label: 'System Settings', path: '/admin/settings', icon: Settings },
        ];
      case 'staff':
        return [
          { label: 'Staff Dashboard', path: '/staff/dashboard', icon: LayoutDashboard },
          { label: 'Assigned Complaints', path: '/staff/assigned-issues', icon: CheckCircle2 },
          { label: 'Staff Profile', path: '/staff/profile', icon: HardHat },
        ];
      case 'citizen':
      default:
        return [
          { label: 'Citizen Dashboard', path: '/citizen/dashboard', icon: LayoutDashboard },
          { label: 'Report New Issue', path: '/citizen/report', icon: PlusCircle, highlight: true },
          { label: 'My Complaints', path: '/citizen/complaints', icon: FileText },
          { label: 'Notifications', path: '/citizen/notifications', icon: Bell },
          { label: 'My Profile', path: '/citizen/profile', icon: UserIcon },
        ];
    }
  };

  const navItems = getNavItems();

  const getRoleBadgeStyle = () => {
    switch (role) {
      case 'admin':
        return 'text-rose-700 bg-rose-50 border-rose-200';
      case 'staff':
        return 'text-sky-700 bg-sky-50 border-sky-200';
      case 'citizen':
      default:
        return 'text-forest-700 bg-forest-50 border-forest-200';
    }
  };

  return (
    <aside className="w-64 bg-white border-r border-slate-200/80 flex flex-col h-full select-none">
      {/* Brand & Mobile Close */}
      <div className="h-16 px-5 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Logo size="sm" />
          <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getRoleBadgeStyle()}`}>
            {role}
          </span>
        </div>
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Navigation
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-forest-800 text-white shadow-subtle'
                    : item.highlight
                    ? 'bg-forest-50 text-forest-800 hover:bg-forest-100'
                    : 'text-navy-700 hover:bg-slate-100 hover:text-navy-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-forest-300' : 'text-slate-500'
                    }`}
                  />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}

        {/* Public Explorer Links shortcut */}
        <div className="pt-4 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Public Views
        </div>
        <Link
          to="/explore"
          onClick={onCloseMobile}
          className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-navy-900"
        >
          <Compass className="w-4 h-4 text-slate-400" />
          <span>Public Feed</span>
        </Link>
        <Link
          to="/map"
          onClick={onCloseMobile}
          className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-navy-900"
        >
          <MapPin className="w-4 h-4 text-slate-400" />
          <span>City Incidents Map</span>
        </Link>
      </div>

      {/* Authenticated User Card & Logout (Mode Switcher Removed) */}
      <div className="p-3 border-t border-slate-100 flex items-center justify-between bg-slate-50/60">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <img
            src={user?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&q=80'}
            alt={user?.name || 'User'}
            className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
          />
          <div className="truncate">
            <p className="text-xs font-bold text-navy-900 truncate">{user?.name || 'Authorized User'}</p>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-semibold text-slate-500 truncate max-w-[100px]">
                {user?.email || 'user@civicfix.gov'}
              </span>
              <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${getRoleBadgeStyle()}`}>
                {role}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={() => logout()}
          title="Sign out of CivicFix"
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
