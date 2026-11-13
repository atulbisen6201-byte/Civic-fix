import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { Search, Filter, ThumbsUp, MapPin, Clock, PlusCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { Complaint, ComplaintCategory, ComplaintStatus, ComplaintPriority } from '../../types';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } from '../../lib/constants';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card, CardContent } from '../../components/common/Card';
import { EmptyState } from '../../components/feedback/EmptyState';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { formatDate } from '../../lib/utils';

export const ExplorePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isCitizenPortal = location.pathname.startsWith('/citizen');
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = (searchParams.get('category') as ComplaintCategory) || 'all';
  const initialSearch = searchParams.get('search') || '';

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<ComplaintCategory | 'all'>(initialCategory);
  const [selectedStatus, setSelectedStatus] = useState<ComplaintStatus | 'all'>('all');
  const [selectedPriority, setSelectedPriority] = useState<ComplaintPriority | 'all'>('all');

  const fetchComplaints = async () => {
    setIsLoading(true);
    try {
      const data = await IssueService.getComplaints({
        category: selectedCategory,
        status: selectedStatus,
        priority: selectedPriority,
        search,
      });
      setComplaints(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [selectedCategory, selectedStatus, selectedPriority]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchComplaints();
  };

  const handleUpvote = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/login?redirect=/explore');
      return;
    }
    try {
      const updated = await IssueService.toggleUpvote(id);
      setComplaints((prev) => prev.map((c) => (c.id === id ? updated : c)));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Explore Community Complaints
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse public civic reports across all municipal wards, upvote critical defects, and track live status.
          </p>
        </div>
        <Link to="/citizen/report">
          <Button variant="primary" size="md" leftIcon={<PlusCircle className="w-4 h-4 text-forest-300" />}>
            Report an Issue
          </Button>
        </Link>
      </div>

      {/* Filter and Search Controls */}
      <div className="space-y-4">
        {/* Search Bar & Dropdowns */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <form onSubmit={handleSearchSubmit} className="md:col-span-6 relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, location, or ticket number..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 focus:border-transparent shadow-subtle"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          </form>

          <div className="md:col-span-3">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as any)}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle cursor-pointer"
            >
              <option value="all">All Statuses</option>
              {COMPLAINT_STATUSES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value as any)}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle cursor-pointer"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        {/* Category Pills Slider */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            onClick={() => {
              setSelectedCategory('all');
              setSearchParams({});
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors border ${
              selectedCategory === 'all'
                ? 'bg-forest-800 text-white border-forest-800'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            All Categories
          </button>
          {COMPLAINT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setSearchParams({ category: cat });
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors border ${
                selectedCategory === cat
                  ? 'bg-forest-800 text-white border-forest-800'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Complaints Grid or States */}
      {isLoading ? (
        <LoadingSpinner fullPage message="Fetching live civic complaints..." />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No complaints found"
          description="Try modifying your search keywords or resetting your category filters."
          actionLabel="Clear Filters"
          onAction={() => {
            setSelectedCategory('all');
            setSelectedStatus('all');
            setSelectedPriority('all');
            setSearch('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {complaints.map((item) => (
            <Card key={item.id} hoverEffect className="flex flex-col justify-between overflow-hidden">
              <Link to={isCitizenPortal ? `/citizen/issues/${item.id}` : `/issues/${item.id}`} className="block">
                <div className="h-44 w-full bg-slate-100 relative overflow-hidden">
                  <img
                    src={item.image_url || 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=600&q=80'}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3">
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="absolute top-3 right-3">
                    <PriorityBadge priority={item.priority} />
                  </div>
                </div>

                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono font-bold text-forest-900 bg-forest-50 px-2 py-0.5 rounded border border-forest-200/50">
                      {item.ticket_number}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {formatDate(item.created_at)}
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-navy-900 line-clamp-2 hover:text-forest-800 transition-colors">
                    {item.title}
                  </h3>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>

                  <div className="pt-2 flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{item.location.address}</span>
                  </div>
                </CardContent>
              </Link>

              {/* Bottom Card Bar: Upvotes & Details */}
              <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <button
                  type="button"
                  onClick={(e) => handleUpvote(item.id, e)}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-all ${
                    item.user_has_upvoted
                      ? 'bg-forest-100/80 border-forest-300 text-forest-900'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                  title="Upvote this complaint to increase municipal priority"
                >
                  <ThumbsUp className={`w-3.5 h-3.5 ${item.user_has_upvoted ? 'fill-forest-700 text-forest-700' : ''}`} />
                  <span>{item.upvotes}</span>
                </button>

                <Link
                  to={isCitizenPortal ? `/citizen/issues/${item.id}` : `/issues/${item.id}`}
                  className="text-xs font-bold text-forest-800 hover:text-forest-900"
                >
                  View Timeline →
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
