import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { 
  Search, 
  Filter, 
  Eye, 
  UserCheck, 
  ShieldAlert, 
  CheckCircle2, 
  Download, 
  ArrowUpDown,
  AlertTriangle,
  AlertCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  Building2,
  Calendar,
  MapPin,
  RotateCcw,
  X,
  CheckSquare,
  Square
} from 'lucide-react';
import { IssueService } from '../../services/issues.service';
import { Complaint, ComplaintStatus, ComplaintPriority, ComplaintCategory } from '../../types';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { Pagination } from '../../components/common/Pagination';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import { formatDate } from '../../lib/utils';
import { MUNICIPAL_DEPARTMENTS, COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES } from '../../lib/constants';

export const AdminComplaintsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [staffMembers, setStaffMembers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & State
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get('status') || 'all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>(searchParams.get('priority') || 'all');
  const [departmentFilter, setDepartmentFilter] = useState<string>(searchParams.get('department') || 'all');
  const [wardFilter, setWardFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority' | 'deadline'>('newest');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Rejection modal state
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedForReject, setSelectedForReject] = useState<Complaint | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  // SLA Scan state
  const [isScanningSla, setIsScanningSla] = useState(false);
  const [slaScanMessage, setSlaScanMessage] = useState<string | null>(null);

  const handleRunSlaScan = async () => {
    setIsScanningSla(true);
    try {
      const res = await IssueService.checkAndEscalateOverdueComplaints();
      await loadData();
      setSlaScanMessage(res.message);
      setTimeout(() => setSlaScanMessage(null), 4500);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'SLA scan failed');
    } finally {
      setIsScanningSla(false);
    }
  };

  // Multi-select & Bulk Action State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAssignModalOpen, setBulkAssignModalOpen] = useState(false);
  const [bulkStaffId, setBulkStaffId] = useState('');
  const [bulkDepartment, setBulkDepartment] = useState(MUNICIPAL_DEPARTMENTS[0]);
  const [bulkDeadlinePreset, setBulkDeadlinePreset] = useState(24);
  const [bulkNotes, setBulkNotes] = useState('');
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);
  const [bulkRejectModalOpen, setBulkRejectModalOpen] = useState(false);
  const [bulkRejectReason, setBulkRejectReason] = useState('');

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllOnPage = () => {
    const pageIds = paginatedComplaints.map((c) => c.id);
    const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allOnPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handleExecuteBulkAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkStaffId || selectedIds.length === 0) return;
    setIsBulkProcessing(true);
    try {
      const res = await IssueService.bulkAssignStaff(
        selectedIds,
        bulkStaffId,
        bulkDepartment,
        bulkDeadlinePreset,
        bulkNotes
      );
      await loadData();
      setSelectedIds([]);
      setBulkAssignModalOpen(false);
      setSlaScanMessage(res.message);
      setTimeout(() => setSlaScanMessage(null), 5000);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Bulk assignment failed');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleExecuteBulkStatus = async (status: ComplaintStatus) => {
    if (selectedIds.length === 0) return;
    if (status === 'rejected') {
      setBulkRejectModalOpen(true);
      return;
    }

    setIsBulkProcessing(true);
    try {
      const res = await IssueService.bulkUpdateStatus(selectedIds, status);
      await loadData();
      setSelectedIds([]);
      setSlaScanMessage(res.message);
      setTimeout(() => setSlaScanMessage(null), 5000);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Bulk status update failed');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleExecuteBulkReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkRejectReason.trim() || selectedIds.length === 0) return;
    setIsBulkProcessing(true);
    try {
      const res = await IssueService.bulkUpdateStatus(
        selectedIds,
        'rejected',
        bulkRejectReason.trim()
      );
      await loadData();
      setSelectedIds([]);
      setBulkRejectModalOpen(false);
      setBulkRejectReason('');
      setSlaScanMessage(res.message);
      setTimeout(() => setSlaScanMessage(null), 5000);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Bulk rejection failed');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [allComplaints, allStaff] = await Promise.all([
        IssueService.getComplaints(),
        IssueService.getStaffMembers(),
      ]);
      setComplaints(allComplaints);
      setStaffMembers(allStaff);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleQuickStatusChange = async (id: string, newStatus: ComplaintStatus) => {
    if (newStatus === 'rejected') {
      const target = complaints.find((c) => c.id === id);
      if (target) {
        setSelectedForReject(target);
        setRejectModalOpen(true);
      }
      return;
    }

    try {
      const updated = await IssueService.updateComplaint(id, { 
        status: newStatus,
        resolved_at: newStatus === 'resolved' ? new Date().toISOString() : undefined,
      });
      setComplaints((prev) => prev.map((c) => (c.id === id ? updated : c)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleConfirmReject = async () => {
    if (!selectedForReject || !rejectionReason.trim()) return;
    setIsRejecting(true);
    try {
      const updated = await IssueService.rejectComplaint(selectedForReject.id, rejectionReason, 'Elena Rostova');
      setComplaints((prev) => prev.map((c) => (c.id === selectedForReject.id ? updated : c)));
      setRejectModalOpen(false);
      setSelectedForReject(null);
      setRejectionReason('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsRejecting(false);
    }
  };

  const handleAssignDeptAndStaff = async (complaintId: string, staffName: string) => {
    const staff = staffMembers.find((s) => s.name === staffName);
    if (!staff) return;

    if (staff.account_status === 'suspended' || staff.status === 'Suspended' || staff.status === 'suspended') {
      alert(`Cannot assign tickets to suspended officer ${staff.name}.`);
      return;
    }

    try {
      const updated = await IssueService.assignStaff(
        complaintId,
        staff.id,
        staff.name,
        staff.department,
        24,
        'Direct dispatch from grievance registry',
        'Elena Rostova'
      );
      setComplaints((prev) => prev.map((c) => (c.id === complaintId ? updated : c)));
    } catch (err) {
      console.error(err);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Ticket Number,Title,Category,Department,Status,Priority,Ward,Address,Citizen,Assigned Staff,Created Date'];
    const rows = filteredComplaints.map((c) => [
      c.ticket_number,
      `"${c.title.replace(/"/g, '""')}"`,
      `"${c.category}"`,
      `"${c.assigned_department || 'Unassigned'}"`,
      c.status,
      c.priority,
      `"${c.location.ward || ''}"`,
      `"${c.location.address.replace(/"/g, '""')}"`,
      `"${c.citizen_name}"`,
      `"${c.assigned_staff_name || 'Unassigned'}"`,
      c.created_at,
    ].join(','));

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `civicfix_complaints_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Extract available wards for filter
  const availableWards = Array.from(
    new Set(complaints.map((c) => c.location.ward).filter(Boolean))
  ) as string[];

  // Filter pipeline
  const filteredComplaints = complaints.filter((c) => {
    const isOverdue = IssueService.isComplaintOverdue(c);
    if (overdueOnly && !isOverdue) return false;

    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'overdue'
        ? isOverdue
        : c.status === statusFilter;

    const matchesCategory = categoryFilter === 'all' || c.category === categoryFilter;
    const matchesPriority = priorityFilter === 'all' || c.priority === priorityFilter;
    
    const matchesDepartment =
      departmentFilter === 'all'
        ? true
        : departmentFilter === 'Unassigned'
        ? !c.assigned_department
        : c.assigned_department === departmentFilter;

    const matchesWard =
      wardFilter === 'all'
        ? true
        : c.location.ward === wardFilter;

    const matchesDate = (() => {
      if (!startDate && !endDate) return true;
      const cDate = new Date(c.created_at).getTime();
      if (startDate) {
        const sTime = new Date(startDate).getTime();
        if (cDate < sTime) return false;
      }
      if (endDate) {
        const eTime = new Date(endDate).getTime() + 24 * 3600 * 1000;
        if (cDate > eTime) return false;
      }
      return true;
    })();

    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.ticket_number.toLowerCase().includes(q) ||
      c.location.address.toLowerCase().includes(q) ||
      (c.location.ward && c.location.ward.toLowerCase().includes(q)) ||
      (c.assigned_department && c.assigned_department.toLowerCase().includes(q)) ||
      c.citizen_name.toLowerCase().includes(q) ||
      (c.assigned_staff_name && c.assigned_staff_name.toLowerCase().includes(q));

    return matchesStatus && matchesCategory && matchesPriority && matchesDepartment && matchesWard && matchesDate && matchesSearch;
  });

  // Sorting
  const sortedComplaints = [...filteredComplaints].sort((a, b) => {
    if (sortBy === 'oldest') {
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    }
    if (sortBy === 'priority') {
      const order = { urgent: 4, high: 3, medium: 2, low: 1 };
      return order[b.priority] - order[a.priority];
    }
    if (sortBy === 'deadline') {
      const timeA = a.target_resolution_date ? new Date(a.target_resolution_date).getTime() : Infinity;
      const timeB = b.target_resolution_date ? new Date(b.target_resolution_date).getTime() : Infinity;
      return timeA - timeB;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  // Pagination slice
  const totalPages = Math.ceil(sortedComplaints.length / itemsPerPage) || 1;
  const paginatedComplaints = sortedComplaints.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading municipal grievance registry..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Grievance Redressal Registry
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Supervise, triage, and route citizen complaints across municipal branches with SLA tracking.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRunSlaScan}
            isLoading={isScanningSla}
            leftIcon={<RotateCcw className="w-3.5 h-3.5 text-amber-600" />}
          >
            Run SLA Check
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Export CSV
          </Button>
          <Link to="/admin/assignments">
            <Button variant="primary" size="sm" leftIcon={<UserCheck className="w-4 h-4" />}>
              Workforce Dispatch
            </Button>
          </Link>
        </div>
      </div>

      {slaScanMessage && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{slaScanMessage}</span>
        </div>
      )}

      {/* Filter Tabs Row */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {[
          { key: 'all', label: 'All Issues' },
          { key: 'reported', label: 'Reported' },
          { key: 'under_review', label: 'Under Review' },
          { key: 'assigned', label: 'Assigned' },
          { key: 'in_progress', label: 'In Progress' },
          { key: 'resolved', label: 'Resolved' },
          { key: 'overdue', label: 'Overdue SLA' },
          { key: 'rejected', label: 'Rejected' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setStatusFilter(tab.key);
              setCurrentPage(1);
            }}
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

      {/* Filter and Search Controls Grid */}
      <div className="space-y-3">
        {/* Row 1: Search, Category, Department, Ward */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search ticket, title, citizen, staff..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
          >
            <option value="all">All Categories</option>
            {COMPLAINT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Department Filter */}
          <select
            value={departmentFilter}
            onChange={(e) => {
              setDepartmentFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
          >
            <option value="all">All Departments</option>
            <option value="Unassigned">Unassigned (Pending Routing)</option>
            {MUNICIPAL_DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          {/* Ward Filter */}
          <select
            value={wardFilter}
            onChange={(e) => {
              setWardFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
          >
            <option value="all">All Wards / Zones</option>
            {availableWards.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>

        {/* Row 2: Date From, Date To, Priority, Sort Order & Reset */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
          {/* Start Date */}
          <div className="relative">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setCurrentPage(1);
              }}
              title="Filter from submission date"
              className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
            />
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3 pointer-events-none" />
          </div>

          {/* End Date */}
          <div className="relative">
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setCurrentPage(1);
              }}
              title="Filter to submission date"
              className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
            />
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3 pointer-events-none" />
          </div>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
          >
            <option value="all">All Priorities</option>
            {COMPLAINT_PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="priority">Sort: Severity / Priority</option>
              <option value="deadline">Sort: Nearest SLA Deadline</option>
            </select>
          </div>

          {/* Reset Filters / Match Count */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
              Showing <strong>{filteredComplaints.length}</strong> of {complaints.length}
            </span>
            {(search || statusFilter !== 'all' || categoryFilter !== 'all' || priorityFilter !== 'all' || departmentFilter !== 'all' || wardFilter !== 'all' || startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                  setCategoryFilter('all');
                  setPriorityFilter('all');
                  setDepartmentFilter('all');
                  setWardFilter('all');
                  setStartDate('');
                  setEndDate('');
                  setCurrentPage(1);
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors flex items-center gap-1 shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Complaints Table Card */}
      <Card className="border-slate-200 bg-white overflow-hidden shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
                <th className="py-3.5 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    aria-label="Select all complaints on current page"
                    checked={
                      paginatedComplaints.length > 0 &&
                      paginatedComplaints.every((c) => selectedIds.includes(c.id))
                    }
                    onChange={handleSelectAllOnPage}
                    className="w-4 h-4 rounded border-slate-300 text-forest-800 focus:ring-forest-600 cursor-pointer"
                  />
                </th>
                <th className="py-3.5 px-4">Ticket & Title</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Status & SLA</th>
                <th className="py-3.5 px-4">Assigned Personnel</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedComplaints.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    No grievance records match the current filter selection.
                  </td>
                </tr>
              ) : (
                paginatedComplaints.map((item) => {
                  const isOverdue = IssueService.isComplaintOverdue(item);

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        selectedIds.includes(item.id) ? 'bg-forest-50/30' : ''
                      }`}
                    >
                      <td className="py-3.5 px-3 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Select complaint ${item.ticket_number}`}
                          checked={selectedIds.includes(item.id)}
                          onChange={() => handleToggleSelect(item.id)}
                          className="w-4 h-4 rounded border-slate-300 text-forest-800 focus:ring-forest-600 cursor-pointer"
                        />
                      </td>
                      {/* Ticket & Title */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-bold text-forest-900 bg-forest-50 px-1.5 py-0.5 rounded text-[11px] border border-forest-200/50">
                            {item.ticket_number}
                          </span>
                          {item.is_escalated && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500 text-white animate-pulse">
                              🚨 ESCALATED
                            </span>
                          )}
                          {isOverdue && !item.is_escalated && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                              OVERDUE
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-navy-900 line-clamp-1 max-w-xs mt-0.5">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-xs">
                          {item.location.address} {item.location.ward ? `(${item.location.ward})` : ''}
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4">
                        <CategoryBadge category={item.category} className="text-[11px]" />
                      </td>

                      {/* Priority */}
                      <td className="py-3.5 px-4">
                        <PriorityBadge priority={item.priority} />
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 space-y-1">
                        <StatusBadge status={item.status} />
                        {item.target_resolution_date && item.status !== 'resolved' && (
                          <div className="text-[10px] text-slate-500 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>Due: {new Date(item.target_resolution_date).toLocaleDateString()}</span>
                          </div>
                        )}
                      </td>

                      {/* Assigned Staff */}
                      <td className="py-3.5 px-4">
                        {item.assigned_staff_name ? (
                          <div className="space-y-0.5">
                            <div className="font-bold text-navy-900">{item.assigned_staff_name}</div>
                            <div className="text-[10px] text-slate-500 truncate max-w-[150px]">
                              {item.assigned_department}
                            </div>
                          </div>
                        ) : (
                          <select
                            onChange={(e) => handleAssignDeptAndStaff(item.id, e.target.value)}
                            className="text-[11px] py-1 px-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 font-semibold focus:outline-none focus:ring-1 focus:ring-forest-600 max-w-[160px] truncate"
                            defaultValue=""
                          >
                            <option value="" disabled>
                              + Assign Field Officer
                            </option>
                            {staffMembers.map((s) => {
                              const isSusp = s.account_status === 'suspended' || s.status === 'Suspended' || s.status === 'suspended';
                              return (
                                <option key={s.id} value={s.name} disabled={isSusp}>
                                  {s.name} {isSusp ? '— [SUSPENDED]' : `(${s.activeTicketsCount} active)`}
                                </option>
                              );
                            })}
                          </select>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {formatDate(item.created_at)}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link to={`/admin/complaints/${item.id}`}>
                            <Button variant="outline" size="sm" leftIcon={<Eye className="w-3.5 h-3.5" />}>
                              Manage
                            </Button>
                          </Link>
                          {item.status !== 'rejected' && item.status !== 'resolved' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedForReject(item);
                                setRejectModalOpen(true);
                              }}
                              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            >
                              Reject
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={sortedComplaints.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          itemName="complaints"
        />
      </Card>

      {/* Rejection Modal Dialog with Required Reason */}
      {rejectModalOpen && selectedForReject && (
        <ConfirmationModal
          isOpen={rejectModalOpen}
          onClose={() => {
            setRejectModalOpen(false);
            setSelectedForReject(null);
            setRejectionReason('');
          }}
          onConfirm={handleConfirmReject}
          title={`Reject Complaint ${selectedForReject.ticket_number}`}
          message="Are you sure you want to officially reject this report? This action will record an administrative rejection audit event and notify the reporting citizen."
          confirmText="Confirm Rejection"
          variant="danger"
          isLoading={isRejecting}
        >
          <div className="pt-3 space-y-2">
            <label className="block text-xs font-bold text-navy-900">
              Reason for Rejection (Mandatory)
            </label>
            <textarea
              rows={3}
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Duplicate report of CF-2025-101; location belongs to private developer property; outside municipal jurisdiction..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>
        </ConfirmationModal>
      )}

      {/* Floating Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-navy-900 text-white rounded-2xl shadow-2xl px-5 py-3 border border-slate-700 flex flex-wrap items-center gap-3 animate-in fade-in slide-in-from-bottom-5">
          <div className="flex items-center gap-2 pr-3 border-r border-slate-700">
            <span className="w-6 h-6 rounded-full bg-forest-600 text-white font-mono font-bold text-xs flex items-center justify-center">
              {selectedIds.length}
            </span>
            <span className="text-xs font-semibold whitespace-nowrap">
              {selectedIds.length === 1 ? '1 issue selected' : `${selectedIds.length} issues selected`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs py-1.5"
              onClick={() => setBulkAssignModalOpen(true)}
              disabled={isBulkProcessing}
              leftIcon={<UserCheck className="w-3.5 h-3.5" />}
            >
              Assign Officer
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 border-blue-400/30 text-xs py-1.5"
              onClick={() => handleExecuteBulkStatus('in_progress')}
              disabled={isBulkProcessing}
              leftIcon={<Clock className="w-3.5 h-3.5" />}
            >
              In Progress
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border-emerald-400/30 text-xs py-1.5"
              onClick={() => handleExecuteBulkStatus('resolved')}
              disabled={isBulkProcessing}
              leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
            >
              Resolve All
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="bg-rose-600/30 hover:bg-rose-600/50 text-rose-200 border-rose-400/30 text-xs py-1.5"
              onClick={() => setBulkRejectModalOpen(true)}
              disabled={isBulkProcessing}
              leftIcon={<ShieldAlert className="w-3.5 h-3.5" />}
            >
              Reject
            </Button>

            <button
              type="button"
              onClick={handleClearSelection}
              className="text-slate-400 hover:text-white p-1 rounded-lg ml-1 text-xs"
              title="Deselect all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Bulk Assign Modal */}
      {bulkAssignModalOpen && (
        <Modal
          isOpen={bulkAssignModalOpen}
          onClose={() => setBulkAssignModalOpen(false)}
          title={`Bulk Dispatch (${selectedIds.length} Complaints)`}
          description="Allocate the selected grievances to a departmental field officer with an SLA deadline."
          maxWidth="md"
        >
          <form onSubmit={handleExecuteBulkAssign} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-navy-900 mb-1">Target Department</label>
              <select
                value={bulkDepartment}
                onChange={(e) => {
                  setBulkDepartment(e.target.value);
                  const firstInDept = staffMembers.find((s) => s.department === e.target.value);
                  setBulkStaffId(firstInDept?.id || '');
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-forest-600"
              >
                {MUNICIPAL_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Assign to Officer</label>
              <select
                value={bulkStaffId}
                onChange={(e) => setBulkStaffId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-forest-600"
                required
              >
                <option value="">-- Choose Assigned Officer --</option>
                {staffMembers
                  .filter((s) => s.department === bulkDepartment || bulkDepartment === 'all')
                  .map((s) => {
                    const isSusp = s.account_status === 'suspended' || s.status === 'Suspended' || s.status === 'suspended';
                    return (
                      <option key={s.id} value={s.id} disabled={isSusp}>
                        {s.name} ({s.role}) • {isSusp ? 'SUSPENDED - CANNOT ASSIGN' : s.status}
                      </option>
                    );
                  })}
              </select>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">SLA Deadline Hours</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {[12, 24, 48, 72].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setBulkDeadlinePreset(h)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      bulkDeadlinePreset === h
                        ? 'bg-forest-800 text-white border-forest-800'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {h}h SLA
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Operational Instructions (Optional)</label>
              <textarea
                rows={2}
                value={bulkNotes}
                onChange={(e) => setBulkNotes(e.target.value)}
                placeholder="Batch triage notes for the field officer..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" type="button" onClick={() => setBulkAssignModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" isLoading={isBulkProcessing} disabled={!bulkStaffId}>
                Confirm Batch Dispatch
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Bulk Reject Modal */}
      {bulkRejectModalOpen && (
        <Modal
          isOpen={bulkRejectModalOpen}
          onClose={() => setBulkRejectModalOpen(false)}
          title={`Reject ${selectedIds.length} Selected Complaints`}
          description="Provide a formal municipal rejection reason explaining why these complaints cannot be redressed."
          maxWidth="md"
        >
          <form onSubmit={handleExecuteBulkReject} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-navy-900 mb-1">Formal Reason for Rejection *</label>
              <textarea
                rows={3}
                required
                value={bulkRejectReason}
                onChange={(e) => setBulkRejectReason(e.target.value)}
                placeholder="e.g. Duplicate reports, invalid municipal jurisdiction, or insufficient location details..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" type="button" onClick={() => setBulkRejectModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                type="submit"
                isLoading={isBulkProcessing}
                disabled={!bulkRejectReason.trim()}
              >
                Confirm Bulk Rejection
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
