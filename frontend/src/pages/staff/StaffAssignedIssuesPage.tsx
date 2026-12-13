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
  Play,
  RotateCcw,
  Check,
  Building2,
  Calendar,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { Complaint, ComplaintPriority, ComplaintStatus } from '../../types';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Pagination } from '../../components/common/Pagination';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { formatDate } from '../../lib/utils';
import { COMPLAINT_CATEGORIES } from '../../lib/constants';

export const StaffAssignedIssuesPage: React.FC = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [deadlineFilter, setDeadlineFilter] = useState<string>('all');
  const [assignmentScope, setAssignmentScope] = useState<'my_direct' | 'department'>('my_direct');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'deadline' | 'priority' | 'newest'>('deadline');
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 6;

  const loadData = async () => {
    try {
      const data = await IssueService.getComplaints();
      const staffName = user?.name || 'Vikram Patel';
      const staffDept = user?.department || 'Public Works Department (PWD)';

      // Filter tasks assigned to this officer directly, or unassigned departmental tasks awaiting pickup
      const relevant = data.filter((c) => {
        const isAssignedDirectly =
          c.assigned_staff_id === user?.id ||
          (user?.id === 'staff-01' && c.assigned_staff_id === 'user-staff-01') ||
          (user?.id === 'staff-02' && c.assigned_staff_id === 'user-staff-02') ||
          (c.assigned_staff_name && c.assigned_staff_name === staffName);

        // If explicitly assigned to another officer, hide from this officer
        if (c.assigned_staff_id && !isAssignedDirectly) return false;
        if (c.assigned_staff_name && c.assigned_staff_name !== staffName) return false;

        const isUnassignedDept = !c.assigned_staff_id && !c.assigned_staff_name && c.assigned_department === staffDept;

        return assignmentScope === 'my_direct' ? isAssignedDirectly : (isAssignedDirectly || isUnassignedDept);
      });

      setComplaints(relevant);
    } catch (err) {
      console.warn('Failed to load assigned issues:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user, assignmentScope]);

  const handleStartWork = async (complaintId: string, ticketNumber: string) => {
    try {
      await IssueService.startWork(complaintId, {
        id: user?.id || 'staff-01',
        name: user?.name || 'Vikram Patel',
        department: user?.department || 'Public Works Department (PWD)',
      });
      setActionSuccess(`Work started for ${ticketNumber}. Ticket marked In Progress.`);
      setTimeout(() => setActionSuccess(null), 3000);
      loadData();
    } catch (err) {
      console.warn('Failed to start work:', err);
    }
  };

  const handleResetFilters = () => {
    setStatusFilter('all');
    setCategoryFilter('all');
    setPriorityFilter('all');
    setDeadlineFilter('all');
    setSearch('');
    setCurrentPage(1);
  };

  const now = Date.now();

  const filtered = complaints.filter((c) => {
    const isOverdue = IssueService.isComplaintOverdue(c);

    // Status filter
    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'overdue'
        ? isOverdue
        : c.status === statusFilter;

    // Category filter
    const matchesCategory =
      categoryFilter === 'all' ? true : c.category === categoryFilter;

    // Priority filter
    const matchesPriority =
      priorityFilter === 'all' ? true : c.priority === priorityFilter;

    // Deadline filter
    let matchesDeadline = true;
    if (deadlineFilter === 'overdue') {
      matchesDeadline = isOverdue;
    } else if (deadlineFilter === 'due_today') {
      if (!c.target_resolution_date) matchesDeadline = false;
      else {
        const diffHours = (new Date(c.target_resolution_date).getTime() - now) / 3600000;
        matchesDeadline = diffHours > 0 && diffHours <= 24;
      }
    } else if (deadlineFilter === 'due_this_week') {
      if (!c.target_resolution_date) matchesDeadline = false;
      else {
        const diffHours = (new Date(c.target_resolution_date).getTime() - now) / 3600000;
        matchesDeadline = diffHours > 0 && diffHours <= 168;
      }
    }

    // Search query
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.ticket_number.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.location.address.toLowerCase().includes(q) ||
      (c.location.ward && c.location.ward.toLowerCase().includes(q)) ||
      c.citizen_name.toLowerCase().includes(q);

    return matchesStatus && matchesCategory && matchesPriority && matchesDeadline && matchesSearch;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'deadline') {
      const timeA = a.target_resolution_date ? new Date(a.target_resolution_date).getTime() : Infinity;
      const timeB = b.target_resolution_date ? new Date(b.target_resolution_date).getTime() : Infinity;
      return timeA - timeB;
    }
    if (sortBy === 'priority') {
      const order: Record<string, number> = { urgent: 4, high: 3, medium: 2, low: 1 };
      return (order[b.priority] || 0) - (order[a.priority] || 0);
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  if (isLoading) {
    return <LoadingSpinner fullPage message="Fetching assigned field tasks and resolution orders..." />;
  }

  const hasActiveFilters =
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    priorityFilter !== 'all' ||
    deadlineFilter !== 'all' ||
    search !== '';

  const totalPages = Math.ceil(sorted.length / itemsPerPage) || 1;
  const paginated = sorted.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-6">
      {actionSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Header & Assignment Scope Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Assigned Field Work Queue
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Execute on-site inspections, update work progress, and record verified photographic resolution evidence.
          </p>
        </div>

        {/* Scope Pill */}
        <div className="inline-flex p-1 bg-surface-soft rounded-2xl border border-slate-200 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setAssignmentScope('my_direct')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              assignmentScope === 'my_direct'
                ? 'bg-forest-900 text-white shadow-subtle'
                : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            Assigned to Me Directly
          </button>
          <button
            type="button"
            onClick={() => setAssignmentScope('department')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              assignmentScope === 'department'
                ? 'bg-forest-900 text-white shadow-subtle'
                : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            My Department Queue
          </button>
        </div>
      </div>

      {/* Filter Matrix: Status tabs + Search + Category, Priority, Deadline Dropdowns */}
      <div className="space-y-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-subtle">
        
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {[
            { key: 'all', label: 'All Tasks' },
            { key: 'assigned', label: 'New Orders' },
            { key: 'in_progress', label: 'In Progress' },
            { key: 'pending', label: 'On Hold' },
            { key: 'overdue', label: 'Overdue SLA' },
            { key: 'resolved', label: 'Resolved' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-xl font-bold border transition-colors whitespace-nowrap ${
                statusFilter === tab.key
                  ? 'bg-forest-900 text-white border-forest-900 shadow-subtle'
                  : 'bg-surface-soft text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Dropdowns Row: Search, Category, Priority, Deadline, Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-2">
          {/* Search Input */}
          <div className="relative lg:col-span-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ticket ID, ward, address, or citizen..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Dropdown */}
          <div className="lg:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
            >
              <option value="all">All Categories</option>
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Priority Dropdown */}
          <div className="lg:col-span-2">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Deadline Dropdown */}
          <div className="lg:col-span-2">
            <select
              value={deadlineFilter}
              onChange={(e) => setDeadlineFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
            >
              <option value="all">Any SLA Window</option>
              <option value="overdue">Overdue SLA</option>
              <option value="due_today">Due Today (&lt;24h)</option>
              <option value="due_this_week">Due This Week (&lt;7d)</option>
            </select>
          </div>

          {/* Sort Dropdown */}
          <div className="lg:col-span-1">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
            >
              <option value="deadline">SLA</option>
              <option value="priority">Priority</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>

        {/* Reset Filters Option if any filter is active */}
        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
            <span className="text-slate-500 font-medium">
              Showing <strong>{sorted.length}</strong> of <strong>{complaints.length}</strong> work orders
            </span>
            <button
              onClick={handleResetFilters}
              className="text-forest-800 font-bold hover:underline flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filters</span>
            </button>
          </div>
        )}
      </div>

      {/* Work items list */}
      <div className="space-y-4">
        {sorted.length === 0 ? (
          <Card className="p-12 text-center text-slate-400 border-slate-200 bg-white">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm font-bold text-navy-900">No work orders matching your filters</p>
            <p className="text-xs text-slate-500 mt-1">All assigned complaints under this criteria are cleared or filtered out.</p>
            {hasActiveFilters && (
              <Button variant="outline" size="sm" onClick={handleResetFilters} className="mt-4 text-xs font-bold">
                Clear Active Filters
              </Button>
            )}
          </Card>
        ) : (
          paginated.map((item) => {
            const isOverdue = IssueService.isComplaintOverdue(item);
            const targetTime = item.target_resolution_date ? new Date(item.target_resolution_date).getTime() : 0;
            const hoursLeft = targetTime ? Math.round((targetTime - now) / 3600000) : null;

            return (
              <Card key={item.id} hoverEffect className="p-5 border-slate-200 bg-white">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-forest-900 bg-forest-50 px-2 py-0.5 rounded border border-forest-200/50">
                        {item.ticket_number}
                      </span>
                      {isOverdue && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 flex items-center gap-1">
                          <ShieldAlert className="w-3 h-3" />
                          <span>OVERDUE SLA</span>
                        </span>
                      )}
                      {!isOverdue && hoursLeft !== null && hoursLeft <= 12 && hoursLeft > 0 && item.status !== 'resolved' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          Due in {hoursLeft}h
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
                          <span className={`flex items-center gap-1 font-semibold ${isOverdue ? 'text-rose-700 font-bold' : 'text-slate-700'}`}>
                            <Clock className={`w-3.5 h-3.5 ${isOverdue ? 'text-rose-600' : 'text-forest-700'}`} />
                            Target: {new Date(item.target_resolution_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}, {new Date(item.target_resolution_date).toLocaleDateString()}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="shrink-0 flex items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                    {item.status === 'assigned' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStartWork(item.id, item.ticket_number)}
                        leftIcon={<Play className="w-3.5 h-3.5 text-blue-600" />}
                        className="text-xs font-bold border-blue-200 text-blue-900 hover:bg-blue-50"
                      >
                        Start Work
                      </Button>
                    )}
                    <Link to={`/staff/issues/${item.id}`}>
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Camera className="w-3.5 h-3.5 text-forest-300" />}
                        className="text-xs font-bold"
                      >
                        {item.status === 'resolved' ? 'View Proof & Details' : 'Update Status & Proof'}
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })
        )}

        {/* Pagination Controls */}
        {sorted.length > 0 && (
          <Card className="border-slate-200 bg-white">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={sorted.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              itemName="assigned work orders"
            />
          </Card>
        )}
      </div>
    </div>
  );
};

export default StaffAssignedIssuesPage;
