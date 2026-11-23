import React, { useState, useEffect } from 'react';
import { IssueService, sanitizeComplaintForPublic } from '../../services/issues.service';
import { Complaint } from '../../types';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { CityMap } from '../../components/gis/CityMap';
import { Link, useLocation } from 'react-router-dom';
import { Navigation, Eye, Search, X, MapPin } from 'lucide-react';
import { COMPLAINT_CATEGORIES } from '../../lib/constants';

export const MapPage: React.FC = () => {
  const location = useLocation();
  const isCitizenPortal = location.pathname.startsWith('/citizen');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [selectedIssue, setSelectedIssue] = useState<Complaint | null>(null);
  const [mobileTab, setMobileTab] = useState<'map' | 'list'>('map');

  useEffect(() => {
    IssueService.getComplaints().then((data) => {
      // Filter out rejected and sanitize PII for public transparency
      const shareable = data
        .filter((c) => c.status !== 'rejected')
        .map(sanitizeComplaintForPublic);
      setComplaints(shareable);
      if (shareable.length > 0) setSelectedIssue(shareable[0]);
      setIsLoading(false);
    });
  }, []);

  const filtered = complaints.filter((c) => {
    const matchesStatus = statusFilter === 'all' ? true : c.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' ? true : c.category === categoryFilter;
    const q = search.toLowerCase().trim();
    const matchesSearch = !q ||
      c.title.toLowerCase().includes(q) ||
      c.ticket_number.toLowerCase().includes(q) ||
      c.location.address.toLowerCase().includes(q) ||
      (c.location.ward && c.location.ward.toLowerCase().includes(q));
    return matchesStatus && matchesCategory && matchesSearch;
  });

  if (isLoading) {
    return <LoadingSpinner fullPage message="Initializing GIS City Incident Map..." />;
  }

  return (
    <div className={`relative w-full flex flex-col md:flex-row overflow-hidden ${isCitizenPortal ? 'h-[calc(100vh-10rem)] min-h-[520px] rounded-2xl border border-slate-200/90 shadow-subtle' : 'h-[calc(100vh-4rem)]'}`}>
      {/* Mobile View Switcher Tab Bar */}
      <div className="md:hidden flex items-center justify-between px-4 py-2.5 bg-white border-b border-slate-200 z-30 shrink-0">
        <div className="flex items-center gap-2">
          <Navigation className="w-4 h-4 text-forest-700" />
          <span className="font-extrabold text-xs sm:text-sm text-navy-900">City GIS Map</span>
          <span className="text-[10px] font-bold text-forest-800 bg-forest-50 px-2 py-0.5 rounded-full border border-forest-200/60">
            {filtered.length} Points
          </span>
        </div>
        <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs font-bold">
          <button
            type="button"
            onClick={() => setMobileTab('map')}
            className={`px-3 py-1 rounded-lg transition-colors ${
              mobileTab === 'map' ? 'bg-forest-800 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            Map
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('list')}
            className={`px-3 py-1 rounded-lg transition-colors ${
              mobileTab === 'list' ? 'bg-forest-800 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            List ({filtered.length})
          </button>
        </div>
      </div>

      {/* Side Panel for Filters & Selected Issue Detail */}
      <div
        className={`w-full md:w-96 bg-white border-r border-slate-200 z-20 flex flex-col md:h-full shadow-lg md:shadow-none ${
          mobileTab === 'list' ? 'flex-1 overflow-y-auto' : 'hidden md:flex'
        }`}
      >
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-navy-900 flex items-center gap-2">
              <Navigation className="w-4 h-4 text-forest-700" />
              <span>City Incident GIS</span>
            </h2>
            <span className="text-xs font-semibold text-forest-800 bg-forest-50 px-2 py-0.5 rounded-full border border-forest-200/60">
              {filtered.length} Points
            </span>
          </div>

          {/* Search Box */}
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ward, street, ticket..."
              className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-forest-600"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Dropdown */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full py-1.5 px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-forest-600 cursor-pointer"
            >
              <option value="all">All 9 Categories</option>
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Status Filter */}
          <div className="flex gap-1.5 overflow-x-auto text-xs scrollbar-none">
            {['all', 'pending', 'in_progress', 'resolved'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg font-medium capitalize border whitespace-nowrap transition-colors ${
                  statusFilter === st
                    ? 'bg-forest-800 text-white border-forest-800'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Issue Preview or List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {selectedIssue ? (
            <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-surface-soft">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-forest-900 bg-forest-100/70 px-2 py-0.5 rounded">
                  {selectedIssue.ticket_number}
                </span>
                <StatusBadge status={selectedIssue.status} />
              </div>

              <h4 className="font-bold text-sm text-navy-900 leading-snug">
                {selectedIssue.title}
              </h4>

              <div className="text-xs text-slate-600 space-y-1">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{selectedIssue.location.address}</span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium">{selectedIssue.location.ward}</p>
              </div>

              {selectedIssue.image_url && (
                <div className="rounded-xl overflow-hidden h-32 w-full bg-slate-200">
                  <img
                    src={selectedIssue.image_url}
                    alt={selectedIssue.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <Link to={isCitizenPortal ? `/citizen/issues/${selectedIssue.id}` : `/issues/${selectedIssue.id}`} className="block pt-1">
                <button className="w-full py-2 bg-forest-800 hover:bg-forest-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors">
                  <Eye className="w-3.5 h-3.5" /> View Redressal Details
                </button>
              </Link>
            </div>
          ) : (
            <p className="text-xs text-slate-500 text-center py-6">
              Click any map marker to inspect its status and municipal assignment.
            </p>
          )}

          <div className="pt-2">
            <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              All Incidents ({filtered.length})
            </h5>
            <div className="space-y-2">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedIssue(item)}
                  className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                    selectedIssue?.id === item.id
                      ? 'border-forest-600 bg-forest-50/50'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono font-semibold text-slate-700">{item.ticket_number}</span>
                    <StatusBadge status={item.status} className="text-[10px] px-1.5 py-0.5" />
                  </div>
                  <p className="font-bold text-navy-900 truncate">{item.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Leaflet Map via Reusable CityMap Component */}
      <div className={`flex-1 h-full w-full relative ${mobileTab === 'map' ? 'block' : 'hidden md:block'}`}>
        <CityMap
          complaints={filtered}
          selectedIssue={selectedIssue}
          onSelectIssue={(issue) => setSelectedIssue(issue)}
          height="100%"
          className="h-full w-full"
          showCardOnMobile={true}
        />
      </div>
    </div>
  );
};
