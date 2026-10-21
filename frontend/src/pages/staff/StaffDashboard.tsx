import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  CheckCircle2, 
  Clock, 
  MapPin, 
  AlertCircle, 
  ArrowRight, 
  Camera, 
  Sparkles,
  HardHat,
  ShieldAlert,
  Calendar,
  AlertTriangle,
  Compass
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { Complaint } from '../../types';
import { Card, CardContent } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { formatDate } from '../../lib/utils';

export const StaffDashboard: React.FC = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    IssueService.getComplaints().then((data) => {
      // Find tasks assigned to this staff member or staff's department
      const staffName = user?.name || 'Vikram Patel';
      const staffDept = user?.department || 'Public Works Department (PWD)';

      // Filter tasks assigned to this officer or department
      const relevant = data.filter(
        (c) =>
          c.assigned_staff_name === staffName ||
          c.assigned_staff_id === user?.id ||
          c.assigned_department === staffDept
      );

      setComplaints(relevant);
      setIsLoading(false);
    });
  }, [user]);

  const activeAssigned = complaints.filter((c) => c.status === 'in_progress' || c.status === 'assigned');
  const pendingWork = complaints.filter((c) => c.status === 'reported' || c.status === 'under_review' || c.status === 'pending');
  const completed = complaints.filter((c) => c.status === 'resolved');
  const overdueTasks = complaints.filter((c) => IssueService.isComplaintOverdue(c));

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading field workforce terminal and dispatch queue..." />;
  }

  return (
    <div className="space-y-6">
      {/* Field Engineer Status Banner */}
      <div className="rounded-3xl bg-forest-900 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-subtle border border-forest-800">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-800 text-forest-200 text-xs font-semibold border border-forest-700">
            <HardHat className="w-3.5 h-3.5 text-forest-300" />
            <span>Field Workforce Dispatch Terminal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Officer {user?.name || 'Vikram Patel'}
          </h1>
          <p className="text-forest-100 text-xs sm:text-sm">
            Municipal Department: <strong>{user?.department || 'Public Works Department (PWD)'}</strong> • Status:{' '}
            <span className="text-emerald-300 font-bold">On Active Field Duty</span>
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link to="/staff/assigned-issues">
            <Button variant="secondary" className="bg-white text-forest-900 hover:bg-forest-50 font-bold shadow-subtle">
              Open Work Queue ({activeAssigned.length} Active)
            </Button>
          </Link>
        </div>
      </div>

      {/* Field Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* In-Progress */}
        <Card className="p-4 sm:p-5 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Active On-Site</p>
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-2">{activeAssigned.length}</h3>
          <p className="text-[11px] text-slate-500 mt-1">Under inspection or repair</p>
        </Card>

        {/* Pending Triage */}
        <Card className="p-4 sm:p-5 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Pending Triage</p>
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-2">{pendingWork.length}</h3>
          <p className="text-[11px] text-slate-500 mt-1">Ready for site assessment</p>
        </Card>

        {/* Overdue Warnings */}
        <Card className={`p-4 sm:p-5 border ${overdueTasks.length > 0 ? 'border-rose-200 bg-rose-50/40' : 'border-slate-200 bg-white'}`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-rose-700">Overdue SLA</p>
            <div className="w-8 h-8 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-rose-700 mt-2">{overdueTasks.length}</h3>
          <p className="text-[11px] text-rose-600 font-semibold mt-1">
            {overdueTasks.length > 0 ? 'Urgent attention required' : 'All within target SLA'}
          </p>
        </Card>

        {/* Completed */}
        <Card className="p-4 sm:p-5 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Completed & Verified</p>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-2">{completed.length}</h3>
          <p className="text-[11px] text-emerald-700 font-semibold mt-1">Evidence confirmed</p>
        </Card>
      </div>

      {/* Immediate Priority Work Queue */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-navy-900">Priority Assigned Issues & Deadlines</h2>
            <p className="text-xs text-slate-500">Respond within mandated SLA window and record resolution proof.</p>
          </div>
          <Link to="/staff/assigned-issues" className="text-xs font-bold text-forest-800 hover:text-forest-900 flex items-center gap-1">
            <span>View All Tasks ({complaints.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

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
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                          OVERDUE
                        </span>
                      )}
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
                    <div className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5 bg-surface-soft p-2 rounded-xl border border-slate-100">
                      <Clock className="w-3.5 h-3.5 text-forest-700 shrink-0" />
                      <span>Target SLA: {new Date(c.target_resolution_date).toLocaleString()}</span>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500">{c.location.ward || 'Ward Central'}</span>
                  <Link to={`/staff/issues/${c.id}`}>
                    <Button variant="primary" size="sm" leftIcon={<Camera className="w-3.5 h-3.5 text-forest-300" />}>
                      Update Status & Proof
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};
