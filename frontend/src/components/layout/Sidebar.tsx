import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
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
  HardHat,
  UserCheck,
  Building2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { Logo } from '../common/Logo';
import { IssueService } from '../../services/issues.service';

interface SidebarProps {
  role: UserRole;
  onCloseMobile?: () => void;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  highlight?: boolean;
  badge?: number | string;
}

interface NavGroup {
  groupTitle: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({ role, onCloseMobile }) => {
  const { user, logout } = useAuth();
  const [unreadNotifs, setUnreadNotifs] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    const fetchUnread = async () => {
      try {
        const notifs = await IssueService.getNotifications(user?.id);
        if (isMounted) {
          setUnreadNotifs(notifs.filter((n) => !n.read).length);
        }
      } catch (err) {
        console.warn('Failed to load notifications in sidebar:', err);
      }
    };

    fetchUnread();
    const handleUpdate = () => fetchUnread();
    window.addEventListener('civicfix:notifications-updated', handleUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('civicfix:notifications-updated', handleUpdate);
    };
  }, [user?.id]);

  const getNavGroups = (): NavGroup[] => {
    switch (role) {
      case 'admin':
        return [
          {
            groupTitle: 'Command & Analytics',
            items: [
              { label: 'Admin Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
              { label: 'Analytics & Reports', path: '/admin/analytics', icon: BarChart3 },
            ],
          },
          {
            groupTitle: 'Grievance Operations',
            items: [
              { label: 'All Complaints', path: '/admin/complaints', icon: ClipboardList },
              { label: 'Staff Assignments', path: '/admin/assignments', icon: Users },
            ],
          },
          {
            groupTitle: 'Municipal Directory',
            items: [
              { label: 'Departments', path: '/admin/departments', icon: Building2 },
              { label: 'Citizens & Staff', path: '/admin/users', icon: UserCheck },
              { label: 'Categories & Priorities', path: '/admin/categories', icon: FolderTree },
            ],
          },
          {
            groupTitle: 'Governance & System',
            items: [
              { label: 'Audit Logs & Trail', path: '/admin/audit-logs', icon: History },
              { label: 'System Settings', path: '/admin/settings', icon: Settings },
            ],
          },
        ];

      case 'staff':
        return [
          {
            groupTitle: 'Field Workspace',
            items: [
              { label: 'Field Dashboard', path: '/staff/dashboard', icon: LayoutDashboard },
              { label: 'Assigned Issues', path: '/staff/assigned-issues', icon: CheckCircle2 },
            ],
          },
          {
            groupTitle: 'Communications',
            items: [
              { 
                label: 'Workforce Alerts', 
                path: '/staff/notifications', 
                icon: Bell, 
                badge: unreadNotifs > 0 ? (unreadNotifs > 9 ? '9+' : unreadNotifs) : undefined 
              },
            ],
          },
          {
            groupTitle: 'Account & Identity',
            items: [
              { label: 'Staff Profile & Duty', path: '/staff/profile', icon: HardHat },
            ],
          },
        ];

      case 'citizen':
      default:
        return [
          {
            groupTitle: 'Citizen Services',
            items: [
              { label: 'Citizen Dashboard', path: '/citizen/dashboard', icon: LayoutDashboard },
              { label: 'Report New Issue', path: '/citizen/report', icon: PlusCircle, highlight: true },
              { label: 'My Complaints', path: '/citizen/complaints', icon: FileText },
            ],
          },
          {
            groupTitle: 'Updates & Account',
            items: [
              { 
                label: 'Notifications', 
                path: '/citizen/notifications', 
                icon: Bell, 
                badge: unreadNotifs > 0 ? (unreadNotifs > 9 ? '9+' : unreadNotifs) : undefined 
              },
              { label: 'My Profile', path: '/citizen/profile', icon: UserIcon },
            ],
          },
          {
            groupTitle: 'Public Views',
            items: [
              { label: 'Public Feed', path: '/citizen/explore', icon: Compass },
              { label: 'City Incidents Map', path: '/citizen/map', icon: MapPin },
            ],
          },
        ];
    }
  };

  const navGroups = getNavGroups();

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

      {/* Grouped Navigation Links */}
      <div className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.groupTitle} className="space-y-1">
            <div className="px-3 py-1 text-[12px] font-semibold uppercase tracking-wider text-[#687280]">
              {group.groupTitle}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `group relative flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all duration-150 ${
                      isActive
                        ? 'text-[14px] leading-5 font-semibold bg-[#108981] text-white shadow-subtle'
                        : item.highlight
                        ? 'text-[14px] leading-5 font-medium bg-forest-50 text-[#108981] hover:bg-forest-100 border border-forest-200/60'
                        : 'text-[14px] leading-5 font-medium text-[#1F2937] hover:bg-slate-100 hover:text-[#1F2937]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-2.5 min-w-0">
                        {/* Active Route Left Indicator Line */}
                        {isActive && (
                          <span className="absolute left-1 top-2.5 bottom-2.5 w-1 bg-white/70 rounded-full" />
                        )}
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isActive ? 'text-white' : 'text-[#687280] group-hover:text-[#1F2937]'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge !== undefined && (
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full leading-tight shrink-0 ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-[#108981] text-white shadow-subtle'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </div>

      {/* Authenticated User Card & Logout */}
      <div className="p-3 border-t border-slate-100 flex items-center justify-between bg-slate-50/60">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="relative shrink-0">
            <img
              src={user?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&q=80'}
              alt={user?.name || 'User'}
              className="w-8 h-8 rounded-full object-cover border border-slate-200"
            />
            {role === 'staff' && (
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-white ${
                  user?.duty_status === 'available'
                    ? 'bg-emerald-500'
                    : user?.duty_status === 'off_duty'
                    ? 'bg-slate-400'
                    : 'bg-blue-500'
                }`}
                title={`Duty Status: ${user?.duty_status || 'on_duty'}`}
              />
            )}
          </div>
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
