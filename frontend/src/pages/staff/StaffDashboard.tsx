import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  CheckCircle2, 
  Clock, 
  MapPin, 
  ArrowRight, 
  Camera, 
  HardHat, 
  ShieldAlert, 
  AlertTriangle, 
  Play, 
  Bell, 
  ClipboardCheck, 
  Radio, 
  Check, 
  Building2,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { Complaint, DutyStatus, NotificationItem } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { formatDate } from '../../lib/utils';

export const StaffDashboard: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dutyStatus, setDutyStatus] = useState<DutyStatus>(user?.duty_status || 'on_duty');
  const [isUpdatingDuty, setIsUpdatingDuty] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const data = await IssueService.getComplaints();
      const staffName = user?.name || 'Vikram Patel';
      const staffDept = user?.department || 'Public Works Department (PWD)';

      // Filter tasks assigned to this officer directly, or unassigned departmental tasks awaiting pickup
      const relevant = data.filter((c) => {
        const isAssignedToMe =
          c.assigned_staff_id === user?.id ||
          (user?.id === 'staff-01' && c.assigned_staff_id === 'user-staff-01') ||
          (user?.id === 'staff-02' && c.assigned_staff_id === 'user-staff-02') ||
          (c.assigned_staff_name && c.assigned_staff_name === staffName);

        // If the ticket is explicitly assigned to someone else, hide from this officer
        if (c.assigned_staff_id && !isAssignedToMe) return false;
        if (c.assigned_staff_name && c.assigned_staff_name !== staffName) return false;

        // Unassigned department tickets
        const isUnassignedDeptTask =
          !c.assigned_staff_id && !c.assigned_staff_name && c.assigned_department === staffDept;

        return isAssignedToMe || isUnassignedDeptTask;
      });

      setComplaints(relevant);

      const staffNotifs = await IssueService.getStaffNotifications(user?.id, staffDept);
      setNotifications(staffNotifs);
    } catch (err) {
      console.warn('Failed to load staff dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Handle duty status change
  const handleDutyChange = async (newStatus: DutyStatus) => {
    setDutyStatus(newStatus);
    setIsUpdatingDuty(true);
    try {
      await updateProfile({ duty_status: newStatus });
      setActionSuccessMessage(`Duty status changed to ${newStatus.replace('_', ' ').toUpperCase()}`);
      setTimeout(() => setActionSuccessMessage(null), 3000);
    } catch (err) {
      console.warn('Failed to persist duty status:', err);
    } finally {
      setIsUpdatingDuty(false);
    }
  };

  // Quick start work on an assigned issue
  const handleStartWork = async (complaintId: string, ticketNumber: string) => {
    try {
      await IssueService.startWork(complaintId, {
        id: user?.id || 'staff-01',
        name: user?.name || 'Vikram Patel',
        department: user?.department || 'Public Works Department (PWD)'
      });
      setActionSuccessMessage(`Started on-site work for ticket ${ticketNumber}`);
      setTimeout(() => setActionSuccessMessage(null), 3000);
      loadData();
    } catch (err) {
      console.warn('Failed to start work:', err);
    }
  };

  // Compute exact metrics requested
  const totalAssigned = complaints.length;
  const pendingTasks = complaints.filter(
    (c) => c.status === 'reported' || c.status === 'under_review' || c.status === 'assigned' || c.status === 'pending'
  );
  const inProgressTasks = complaints.filter((c) => c.status === 'in_progress');
  const resolvedTasks = complaints.filter((c) => c.status === 'resolved');
  const overdueTasks = complaints.filter((c) => IssueService.isComplaintOverdue(c));

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading field workforce terminal and dispatch queue..." />;
  }

  const getDutyBadge = (status: DutyStatus) => {
    switch (status) {
      case 'available':
        return {
          bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
          dot: 'bg-emerald-400',
          label: 'Available for Dispatch'
        };
      case 'on_duty':
        return {
          bg: 'bg-blue-500/20 text-blue-300 border-blue-400/40',
          dot: 'bg-blue-400',
          label: 'On Active Duty'
        };
      case 'off_duty':
      default:
        return {
          bg: 'bg-slate-500/20 text-slate-300 border-slate-400/40',
          dot: 'bg-slate-400',
          label: 'Off Duty (Shift Standby)'
        };
    }
  };

  const currentDutyInfo = getDutyBadge(dutyStatus);

  return (
    <div className="space-y-6">
      {actionSuccessMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionSuccessMessage}</span>
        </div>
      )}

      {/* Field Engineer Status Banner with Interactive Duty Selector */}
      <div className="rounded-3xl bg-forest-900 text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-subtle border border-forest-800">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-800 text-forest-200 text-xs font-semibold border border-forest-700">
              <HardHat className="w-3.5 h-3.5 text-forest-300" />
              <span>Field Workforce Dispatch Terminal</span>
            </div>
            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${currentDutyInfo.bg}`}>
              <span className={`w-2 h-2 rounded-full ${currentDutyInfo.dot} animate-pulse`} />
              <span>{currentDutyInfo.label}</span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Officer {user?.name || 'Vikram Patel'}
          </h1>

          <p className="text-forest-100 text-xs sm:text-sm flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-forest-300" />
              <strong>{user?.department || 'Public Works Department (PWD)'}</strong>
            </span>
            <span>•</span>
            <span>Zone: Central Municipal District</span>
          </p>
        </div>

        {/* Duty Status Selector Controls */}
        <div className="bg-forest-950/60 p-4 rounded-2xl border border-forest-800 flex flex-col gap-2 shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-forest-300 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-forest-400" />
            <span>Duty Status</span>
          </span>
          <div className="inline-flex p-1 bg-forest-900/90 rounded-xl border border-forest-700 gap-1">
            {(
              [
                { key: 'available', label: 'Available', dot: 'bg-emerald-400' },
                { key: 'on_duty', label: 'On Duty', dot: 'bg-blue-400' },
                { key: 'off_duty', label: 'Off Duty', dot: 'bg-slate-400' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                disabled={isUpdatingDuty}
                onClick={() => handleDutyChange(opt.key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  dutyStatus === opt.key
                    ? 'bg-white text-forest-900 shadow-sm'
                    : 'text-forest-200 hover:text-white hover:bg-forest-800/60'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 5 Field Metrics Grid: Total Assigned, Pending, In Progress, Resolved, Overdue */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* 1. Total Assigned Issues */}
        <Card className="p-4 sm:p-5 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Assigned</p>
            <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-navy-900 mt-2">{totalAssigned}</h3>
          <p className="text-[11px] text-slate-500 mt-1">All dispatched tasks</p>
        </Card>

        {/* 2. Pending Tasks */}
        <Card className="p-4 sm:p-5 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Pending Tasks</p>
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-navy-900 mt-2">{pendingTasks.length}</h3>
          <p className="text-[11px] text-slate-500 mt-1">Awaiting site triage</p>
        </Card>

        {/* 3. In Progress Tasks */}
        <Card className="p-4 sm:p-5 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">In Progress</p>
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-navy-900 mt-2">{inProgressTasks.length}</h3>
          <p className="text-[11px] text-slate-500 mt-1">Under active repairs</p>
        </Card>

        {/* 4. Resolved Tasks */}
        <Card className="p-4 sm:p-5 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Resolved Tasks</p>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-navy-900 mt-2">{resolvedTasks.length}</h3>
          <p className="text-[11px] text-emerald-700 font-semibold mt-1">Proof confirmed</p>
        </Card>

        {/* 5. Overdue Tasks */}
        <Card className={`p-4 sm:p-5 border col-span-2 sm:col-span-1 ${overdueTasks.length > 0 ? 'border-rose-300 bg-rose-50/60' : 'border-slate-200 bg-white'}`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-rose-700">Overdue Tasks</p>
            <div className="w-8 h-8 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-rose-700 mt-2">{overdueTasks.length}</h3>
          <p className="text-[11px] text-rose-600 font-semibold mt-1">
            {overdueTasks.length > 0 ? 'Breached SLA window' : 'Zero SLA breaches'}
          </p>
        </Card>
      </div>

      {/* Workforce Operational Alerts & Notifications */}
      {notifications.length > 0 && (
        <Card className="p-5 border-slate-200 bg-white space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-forest-700" />
              <h2 className="text-sm font-bold text-navy-900">Workforce Operational Alerts & Orders</h2>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-forest-100 text-forest-800">
                {notifications.filter(n => !n.read).length} Unread
              </span>
            </div>
            <Link to="/staff/notifications" className="text-xs font-bold text-forest-800 hover:text-forest-900 flex items-center gap-1">
              <span>View All Alerts</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {notifications.slice(0, 3).map((notif) => (
              <div
                key={notif.id}
                className={`p-3.5 rounded-2xl border text-xs space-y-1.5 transition-all ${
                  notif.type === 'sla_warning'
                    ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                    : notif.type === 'instruction'
                    ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                    : 'bg-surface-soft border-slate-200 text-navy-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[11px] truncate">{notif.title}</span>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {formatDate(notif.created_at)}
                  </span>
                </div>
                <p className="text-[11px] line-clamp-2 leading-relaxed opacity-90">
                  {notif.message}
                </p>
                {notif.complaint_id && (
                  <Link
                    to={`/staff/issues/${notif.complaint_id}`}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-forest-800 hover:underline pt-0.5"
                  >
                    <span>Inspect Ticket {notif.ticket_number}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Priority Assigned Issues & Direct Action Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-navy-900">Priority Assigned Issues & Deadlines</h2>
            <p className="text-xs text-slate-500">Respond within mandated SLA window and record resolution proof.</p>
          </div>
          <Link to="/staff/assigned-issues" className="text-xs font-bold text-forest-800 hover:text-forest-900 flex items-center gap-1">
            <span>Open Full Queue ({complaints.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {complaints.length === 0 ? (
          <Card className="p-12 text-center text-slate-400 border-slate-200 bg-white">
            <ClipboardCheck className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm font-bold text-navy-900">No assigned work orders</p>
            <p className="text-xs text-slate-500 mt-1">
              Your field dispatch queue is completely clear. When grievances are assigned to you or your department, they will appear here.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {complaints.slice(0, 4).map((c) => {
              const isOverdue = IssueService.isComplaintOverdue(c);

              return (
                <Card key={c.id} hoverEffect className="p-5 border-slate-200 bg-white flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-forest-900 bg-forest-50 px-2 py-0.5 rounded border border-forest-200/50">
                          {c.ticket_number}
                        </span>
                        {isOverdue && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 animate-pulse">
                            OVERDUE SLA
                          </span>
                        )}
                        <CategoryBadge category={c.category} />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <PriorityBadge priority={c.priority} />
                        <StatusBadge status={c.status} />
                      </div>
                    </div>

                    <h3 className="font-bold text-sm text-navy-900 line-clamp-1">{c.title}</h3>

                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{c.location.address}</span>
                    </div>

                    {c.target_resolution_date && c.status !== 'resolved' && (
                      <div className={`text-[11px] font-semibold flex items-center gap-1.5 p-2 rounded-xl border ${
                        isOverdue ? 'bg-rose-50 text-rose-900 border-rose-200' : 'bg-surface-soft text-slate-700 border-slate-100'
                      }`}>
                        <Clock className={`w-3.5 h-3.5 shrink-0 ${isOverdue ? 'text-rose-600' : 'text-forest-700'}`} />
                        <span>Target SLA: {new Date(c.target_resolution_date).toLocaleString()}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500">{c.location.ward || 'Ward Central'}</span>
                    
                    <div className="flex items-center gap-2">
                      {c.status === 'assigned' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleStartWork(c.id, c.ticket_number)}
                          leftIcon={<Play className="w-3 h-3 text-blue-600" />}
                          className="text-xs font-bold border-blue-200 text-blue-900 hover:bg-blue-50"
                        >
                          Start Work
                        </Button>
                      )}
                      <Link to={`/staff/issues/${c.id}`}>
                        <Button variant="primary" size="sm" leftIcon={<Camera className="w-3.5 h-3.5 text-forest-300" />} className="text-xs font-bold">
                          {c.status === 'in_progress' ? 'Update & Proof' : 'Inspect Task'}
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default StaffDashboard;
