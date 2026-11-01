import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  ArrowRight, 
  CheckCheck, 
  RefreshCw, 
  ShieldAlert, 
  ClipboardList, 
  HardHat 
} from 'lucide-react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { NotificationItem } from '../../types';
import { formatDate } from '../../lib/utils';

export const StaffNotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'all' | 'assignments' | 'sla' | 'instructions'>('all');

  const loadNotifications = async () => {
    try {
      const items = await IssueService.getStaffNotifications(user?.id, user?.department);
      setNotifications(items);
    } catch (err) {
      console.warn('Failed to load staff notifications:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user?.id, user?.department]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadNotifications();
  };

  const handleMarkAllRead = async () => {
    await IssueService.markAllNotificationsRead(user?.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleMarkAsRead = async (id: string) => {
    await IssueService.markNotificationRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const formatTimeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const filteredNotifs = notifications.filter((n) => {
    if (activeTab === 'assignments') return n.type === 'assignment';
    if (activeTab === 'sla') return n.type === 'sla_warning';
    if (activeTab === 'instructions') return n.type === 'instruction';
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">
              Workforce Operational Alerts
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-200">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            New assignments, approaching SLA deadlines, overdue alerts, and administrative orders.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            isLoading={refreshing}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            className="text-xs font-bold"
          >
            Refresh
          </Button>
          {unreadCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleMarkAllRead}
              leftIcon={<CheckCheck className="w-3.5 h-3.5" />}
              className="text-xs font-bold"
            >
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto text-xs pb-1">
        {[
          { key: 'all', label: 'All Alerts', count: notifications.length },
          { key: 'assignments', label: 'Assignments & Reassigned', count: notifications.filter(n => n.type === 'assignment').length },
          { key: 'sla', label: 'SLA & Deadlines', count: notifications.filter(n => n.type === 'sla_warning').length },
          { key: 'instructions', label: 'Administrative Orders', count: notifications.filter(n => n.type === 'instruction').length },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`px-3.5 py-2 rounded-xl font-bold border transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === tab.key
                ? 'bg-forest-900 text-white border-forest-900 shadow-subtle'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>{tab.label}</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              activeTab === tab.key ? 'bg-forest-800 text-forest-200' : 'bg-slate-100 text-slate-600'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Notification List */}
      <div className="space-y-3">
        {loading ? (
          <Card className="p-8 text-center text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-forest-700" />
            <p className="text-xs font-bold">Synchronizing dispatch notifications...</p>
          </Card>
        ) : filteredNotifs.length === 0 ? (
          <Card className="p-12 text-center text-slate-400 border-slate-200 bg-white">
            <Bell className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-navy-900">No operational alerts found</p>
            <p className="text-xs text-slate-500 mt-1">You are all caught up with your field orders and dispatches.</p>
          </Card>
        ) : (
          filteredNotifs.map((item) => {
            const isSlaAlert = item.type === 'sla_warning';
            const isInstruction = item.type === 'instruction';

            return (
              <Card
                key={item.id}
                hoverEffect
                className={`p-4 sm:p-5 border transition-all ${
                  !item.read
                    ? isSlaAlert
                      ? 'border-rose-300 bg-rose-50/40'
                      : 'border-forest-200 bg-forest-50/30'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Icon Badge */}
                  <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${
                    isSlaAlert
                      ? 'bg-rose-100 text-rose-700'
                      : isInstruction
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-forest-100 text-forest-800'
                  }`}>
                    {isSlaAlert ? (
                      <ShieldAlert className="w-4 h-4" />
                    ) : isInstruction ? (
                      <ClipboardList className="w-4 h-4" />
                    ) : (
                      <HardHat className="w-4 h-4" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className={`text-xs font-extrabold ${!item.read ? 'text-navy-900 font-black' : 'text-slate-800'}`}>
                          {item.title}
                        </h3>
                        {!item.read && (
                          <span className="w-2 h-2 rounded-full bg-forest-600 shrink-0" />
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {formatTimeAgo(item.created_at)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.message}
                    </p>

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                      {item.complaint_id ? (
                        <Link
                          to={`/staff/issues/${item.complaint_id}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-forest-800 hover:text-forest-900 hover:underline"
                        >
                          <span>Open Assigned Ticket ({item.ticket_number || 'Details'})</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">Administrative Notice</span>
                      )}

                      {!item.read && (
                        <button
                          onClick={() => handleMarkAsRead(item.id)}
                          className="text-[11px] font-bold text-slate-500 hover:text-navy-900 hover:underline"
                        >
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
};

export default StaffNotificationsPage;
