import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  PlusCircle, 
  Search, 
  Clock, 
  MapPin, 
  Eye, 
  ThumbsUp, 
  Calendar, 
  Filter, 
  ChevronLeft, 
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { Complaint, ComplaintCategory, ComplaintStatus } from '../../types';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Skeleton } from '../../components/feedback/Skeleton';
import { EmptyState } from '../../components/feedback/EmptyState';
import { formatDate } from '../../lib/utils';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } from '../../lib/constants';

export const MyComplaintsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ComplaintCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority' | 'upvotes'>('newest');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const fetchComplaints = async () => {
    setIsLoading(true);
    try {
      const data = await IssueService.getComplaints({
        citizen_id: user?.id,
        category: categoryFilter,
        status: statusFilter,
        search,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        sortBy,
      });

      setComplaints(data);
      setCurrentPage(1);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [categoryFilter, statusFilter, startDate, endDate, sortBy]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchComplaints();
  };

  const clearFilters = () => {
    setSearch('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setStartDate('');
    setEndDate('');
    setSortBy('newest');
  };

  // Pagination calculation
  const totalPages = Math.ceil(complaints.length / itemsPerPage) || 1;
  const paginatedComplaints = complaints.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            My Submitted Complaints
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track real-time status milestones, inspection photos, and municipal resolution evidence.
          </p>
        </div>
        <Link to="/citizen/report">
          <Button variant="primary" size="md" leftIcon={<PlusCircle className="w-4 h-4 text-forest-300" />} className="font-bold">
            Report New Issue
          </Button>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <Card className="border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-subtle">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Box */}
          <form onSubmit={handleSearchSubmit} className="md:col-span-5 relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ticket # (e.g. CF-2025-101) or title..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </form>

          {/* Category Dropdown */}
          <div className="md:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as any)}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle cursor-pointer"
            >
              <option value="all">All 9 Categories</option>
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By Dropdown */}
          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle cursor-pointer"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="priority">Sort: High Priority</option>
              <option value="upvotes">Sort: Most Upvoted</option>
            </select>
          </div>
        </div>

        {/* Status Pills & Date Range Filter Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          
          {/* Status Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl font-bold border transition-colors whitespace-nowrap ${
                statusFilter === 'all'
                  ? 'bg-forest-800 text-white border-forest-800'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              All Statuses
            </button>
            {COMPLAINT_STATUSES.map((st) => (
              <button
                key={st.value}
                onClick={() => setStatusFilter(st.value)}
                className={`px-3 py-1.5 rounded-xl font-bold border transition-colors whitespace-nowrap capitalize ${
                  statusFilter === st.value
                    ? 'bg-forest-800 text-white border-forest-800'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Date Range Inputs & Clear Button */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-slate-400 font-medium hidden sm:inline">Date:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="py-1 px-2 border border-slate-300 rounded-lg text-xs text-slate-600 bg-white"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="py-1 px-2 border border-slate-300 rounded-lg text-xs text-slate-600 bg-white"
            />
            {(search || categoryFilter !== 'all' || statusFilter !== 'all' || startDate || endDate) && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                title="Clear all filters"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Complaints List Feed */}
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 rounded-2xl w-full" />
          <Skeleton className="h-32 rounded-2xl w-full" />
          <Skeleton className="h-32 rounded-2xl w-full" />
        </div>
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No complaints found matching filters"
          description="Try broadening your search term, clearing date filters, or choose 'All Categories'."
          actionLabel="Clear Filters"
          onAction={clearFilters}
        />
      ) : (
        <div className="space-y-4">
          {paginatedComplaints.map((item) => (
            <Card
              key={item.id}
              hoverEffect
              className="p-5 border-slate-200 bg-white hover:border-forest-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              {/* Left Item Details */}
              <div className="space-y-2.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-forest-900 bg-forest-50 px-2.5 py-0.5 rounded-lg border border-forest-200/50">
                    {item.ticket_number}
                  </span>
                  <CategoryBadge category={item.category} />
                  <StatusBadge status={item.status} />
                  <PriorityBadge priority={item.priority} />
                  {item.reopen_reason && (
                    <span className="text-[10px] font-bold text-orange-800 bg-orange-100 px-2 py-0.5 rounded">
                      Reopened Issue
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-base text-navy-900">
                  {item.title}
                </h3>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Reported on {formatDate(item.created_at)}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {item.location.address} ({item.location.ward})
                  </span>
                  {item.assigned_department && (
                    <>
                      <span>•</span>
                      <span className="text-forest-800 font-semibold">{item.assigned_department}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Right Action & Photos */}
              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                {item.image_url && (
                  <div className="hidden sm:block w-20 h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                    <img src={item.image_url} alt="Thumbnail" className="w-full h-full object-cover" />
                  </div>
                )}
                <Link to={`/citizen/complaints/${item.id}`}>
                  <Button
                    variant="primary"
                    size="sm"
                    className="font-bold text-xs"
                    rightIcon={<Eye className="w-3.5 h-3.5" />}
                  >
                    Details & Timeline
                  </Button>
                </Link>
              </div>
            </Card>
          ))}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="pt-4 flex items-center justify-between text-xs text-slate-600">
              <span>
                Showing {(currentPage - 1) * itemsPerPage + 1}–
                {Math.min(currentPage * itemsPerPage, complaints.length)} of {complaints.length} complaints
              </span>

              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                >
                  Previous
                </Button>
                <span className="px-3 py-1 font-bold text-navy-900 bg-slate-100 rounded-lg">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
