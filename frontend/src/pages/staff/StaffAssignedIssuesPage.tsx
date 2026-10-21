import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Search, 
  MapPin, 
  Clock, 
  Camera, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert,
  ArrowUpDown,
  Filter
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { Complaint, ComplaintStatus } from '../../types';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { formatDate } from '../../lib/utils';

export const StaffAssignedIssuesPage: React.FC = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'deadline' | 'priority' | 'newest'>('deadline');

  useEffect(() => {
    IssueService.getComplaints().then((data) => {
      const staffName = user?.name || 'Vikram Patel';
      const staffDept = user?.department || 'Public Works Department (PWD)';

      // Filter tasks for this staff officer or department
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

  const filtered = complaints.filter((c) => {
    const isOverdue = IssueService.isComplaintOverdue(c);
    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'overdue'
        ? isOverdue
        : c.status === statusFilter;

    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.ticket_number.toLowerCase().includes(q) ||
      c.location.address.toLowerCase().includes(q) ||
      (c.location.ward && c.location.ward.toLowerCase().includes(q)) ||
      c.citizen_name.toLowerCase().includes(q);

    return matchesStatus && matchesSearch;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'deadline') {
      const timeA = a.target_resolution_date ? new Date(a.target_resolution_date).getTime() : Infinity;
      const timeB = b.target_resolution_date ? new Date(b.target_resolution_date).getTime() : Infinity;
      return timeA - timeB;
    }
    if (sortBy === 'priority') {
      const order = { urgent: 4, high: 3, medium: 2, low: 1 };
      return order[b.priority] - order[a.priority];
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  if (isLoading) {
    return <LoadingSpinner fullPage message="Fetching assigned field tasks and resolution orders..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Assigned Field Work Queue
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Execute on-site inspections, update work progress, and record verified photographic resolution evidence.
          </p>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs pb-1 sm:pb-0">
          {[
            { key: 'all', label: 'All Assigned' },
            { key: 'in_progress', label: 'In Progress' },
            { key: 'assigned', label: 'New Work Orders' },
            { key: 'overdue', label: 'Overdue SLA' },
            { key: 'resolved', label: 'Resolved' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-xl font-semibold capitalize border transition-colors whitespace-nowrap ${
                statusFilter === tab.key
                  ? 'bg-forest-800 text-white border-forest-800 shadow-subtle'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tickets, ward, title..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle shrink-0"
          >
            <option value="deadline">Sort: Nearest SLA</option>
            <option value="priority">Sort: Severity</option>
            <option value="newest">Sort: Newest</option>
          </select>
        </div>
      </div>

      {/* Work items list */}
      <div className="space-y-4">
        {sorted.length === 0 ? (
          <Card className="p-12 text-center text-slate-400 border-slate-200 bg-white">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm font-bold text-navy-900">No work orders matching selection</p>
            <p className="text-xs text-slate-500 mt-1">All assigned incidents in this view are completed or clear.</p>
          </Card>
        ) : (
          sorted.map((item) => {
            const isOverdue = IssueService.isComplaintOverdue(item);

            return (
              <Card key={item.id} hoverEffect className="p-5 border-slate-200 bg-white">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-forest-900 bg-forest-50 px-2 py-0.5 rounded border border-forest-200/50">
                        {item.ticket_number}
                      </span>
                      {isOverdue && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                          OVERDUE SLA
                        </span>
                      )}
                      <CategoryBadge category={item.category} />
                      <PriorityBadge priority={item.priority} />
                      <StatusBadge status={item.status} />
                    </div>

                    <h3 className="font-bold text-base text-navy-900">{item.title}</h3>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {item.location.address} {item.location.ward ? `(${item.location.ward})` : ''}
                      </span>
                      <span>•</span>
                      <span>Citizen: {item.citizen_name}</span>
                      {item.target_resolution_date && item.status !== 'resolved' && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-1 font-semibold text-slate-700">
                            <Clock className="w-3.5 h-3.5 text-forest-700" />
                            Target: {new Date(item.target_resolution_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}, {new Date(item.target_resolution_date).toLocaleDateString()}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                    <Link to={`/staff/issues/${item.id}`}>
                      <Button variant="primary" size="sm" leftIcon={<Camera className="w-3.5 h-3.5 text-forest-300" />}>
                        Update Status & Evidence
                      </Button>
                    </Link>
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
