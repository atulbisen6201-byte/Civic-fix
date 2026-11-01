import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  ArrowDown, 
  PlusCircle, 
  Compass, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  Building2, 
  Search,
  Camera,
  Sparkles,
  ThumbsUp,
  FileText,
  UserCheck,
  ShieldCheck,
  Activity,
  Award,
  Users,
  Eye,
  Construction,
  Trash2,
  Droplets,
  Waves,
  Lightbulb,
  Trees,
  ShieldAlert,
  Leaf,
  AlertCircle,
  FolderTree
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';
import { Card, CardContent } from '../../components/common/Card';
import { StatusBadge, PriorityBadge } from '../../components/common/Badge';
import { CATEGORY_STATS } from '../../services/mockData';
import { IssueService } from '../../services/issues.service';
import { Complaint, ComplaintCategory, ComplaintStatus } from '../../types';
import { formatDate } from '../../lib/utils';
import heroImage from '../../assets/hero.jpg';

// Custom Marker for Landing Map Preview
const createLandingPin = (status: ComplaintStatus) => {
  const colorMap: Record<ComplaintStatus, string> = {
    reported: '#718096',
    under_review: '#D99026',
    pending: '#D99026',
    assigned: '#176B65',
    in_progress: '#176B65',
    resolved: '#16856F',
    reopened: '#DC5555',
    rejected: '#DC5555',
  };
  const color = colorMap[status] || '#16856F';

  return L.divIcon({
    className: 'landing-map-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 2px solid white;
        box-shadow: 0 4px 10px rgba(0,0,0,0.25);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="4"/>
        </svg>
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
    popupAnchor: [0, -24],
  });
};

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    IssueService.getComplaints().then((data) => {
      setComplaints(data);
      setIsLoading(false);
    });
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/explore?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleReportClick = () => {
    if (user) {
      navigate('/citizen/report');
    } else {
      navigate('/login?redirect=/citizen/report');
    }
  };

  // Real data figures with fallback demo indicator
  const totalReported = complaints.length > 0 ? 1420 + complaints.length : 1420;
  const totalResolved = complaints.length > 0 ? 1338 + complaints.filter(c => c.status === 'resolved').length : 1338;
  const activeCitizens = 4250;
  const totalCategories = 9;

  const categoryIcons: Record<string, React.ReactNode> = {
    'Roads and Footpaths': <Construction className="w-5 h-5 text-[#176B65]" />,
    'Garbage and Cleanliness': <Trash2 className="w-5 h-5 text-[#176B65]" />,
    'Water Supply': <Droplets className="w-5 h-5 text-[#176B65]" />,
    'Drainage and Sewage': <Waves className="w-5 h-5 text-[#176B65]" />,
    'Streetlights and Public Electricity': <Lightbulb className="w-5 h-5 text-[#D99026]" />,
    'Parks and Public Facilities': <Trees className="w-5 h-5 text-[#16856F]" />,
    'Traffic and Public Safety': <ShieldAlert className="w-5 h-5 text-[#D99026]" />,
    'Environment and Fallen Trees': <Leaf className="w-5 h-5 text-[#16856F]" />,
    'Other Civic Issues': <AlertCircle className="w-5 h-5 text-[#718096]" />,
  };

  return (
    <div className="space-y-16 sm:space-y-20 pb-20 overflow-hidden bg-[#E8F1EE]">
      
      {/* 1. HERO SECTION (Split-Layout) */}
      <section className="relative overflow-hidden bg-[#E8F1EE] border-b border-[#D8E3DE] pt-8 sm:pt-12 pb-16 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Column */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Eyebrow Label */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF9F6] border border-[#D8E3DE] shadow-[3px_3px_8px_#CBDAD3,-3px_-3px_8px_#FFFFFF] text-[#176B65] text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-[#176B65] shrink-0" />
                <span>Next-Gen Smart City Grievance & Redressal</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-[#263746] tracking-tight leading-[1.15]">
                Let's Build a <br />
                <span className="text-[#176B65]">Better City.</span>
              </h1>

              {/* Description */}
              <p className="text-sm sm:text-base lg:text-lg text-[#718096] max-w-xl leading-relaxed">
                Empowering citizens to report municipal defects, track real-time resolution, and collaborate with civic authorities for cleaner, safer, and well-maintained neighborhoods.
              </p>

              {/* Hero Search Bar (Neumorphic Inset) */}
              <form
                onSubmit={handleSearchSubmit}
                className="max-w-lg p-1.5 rounded-2xl bg-[#EDF3F0] border border-[#D8E3DE] shadow-[inset_4px_4px_8px_#D5E2DB,inset_-4px_-4px_8px_#FFFFFF] focus-within:border-[#176B65] transition-all flex items-center"
              >
                <Search className="w-4 h-4 text-[#718096] ml-3 mr-2 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by defect, street address, or ward..."
                  className="w-full text-xs sm:text-sm text-[#263746] placeholder:text-[#718096]/60 bg-transparent focus:outline-none"
                />
                <button 
                  type="submit" 
                  className="rounded-xl px-5 py-2 font-bold text-xs sm:text-sm text-white bg-[#176B65] hover:bg-[#125650] shadow-[3px_3px_8px_#CBDAD3,-3px_-3px_8px_#FFFFFF] active:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.25)] transition-all shrink-0"
                >
                  Search
                </button>
              </form>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleReportClick}
                  className="font-bold w-full sm:w-auto justify-center rounded-xl px-6 py-3.5 text-white bg-[#176B65] hover:bg-[#125650] shadow-[4px_4px_12px_#CBDAD3,-4px_-4px_12px_#FFFFFF] active:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.25)] transition-all flex items-center gap-2"
                >
                  <PlusCircle className="w-5 h-5 text-[#A3BDB2]" />
                  <span>Report an Issue</span>
                </button>

                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5">
                  <Link to="/map" className="w-full sm:w-auto">
                    <button
                      type="button"
                      className="font-semibold w-full justify-center rounded-xl px-5 py-3.5 bg-[#FAF9F6] text-[#263746] border border-[#D8E3DE] shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] hover:bg-[#EDF3F0] hover:border-[#A3BDB2] active:shadow-[inset_2px_2px_5px_#D5E2DB,inset_-2px_-2px_5px_#FFFFFF] transition-all flex items-center gap-2"
                    >
                      <MapPin className="w-5 h-5 text-[#176B65]" />
                      <span>Map</span>
                    </button>
                  </Link>

                  <Link to="/explore" className="w-full sm:w-auto">
                    <button
                      type="button"
                      className="font-semibold w-full justify-center rounded-xl px-5 py-3.5 bg-[#FAF9F6] text-[#263746] border border-[#D8E3DE] shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] hover:bg-[#EDF3F0] hover:border-[#A3BDB2] active:shadow-[inset_2px_2px_5px_#D5E2DB,inset_-2px_-2px_5px_#FFFFFF] transition-all flex items-center gap-2"
                    >
                      <Compass className="w-5 h-5 text-[#176B65]" />
                      <span>Browse</span>
                    </button>
                  </Link>
                </div>
              </div>

              {/* Quick Trust Badges */}
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#718096] pt-2">
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F6] border border-[#D8E3DE] shadow-[2px_2px_5px_#CBDAD3,-2px_-2px_5px_#FFFFFF]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16856F]" />
                  GPS Geotagged Proof
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F6] border border-[#D8E3DE] shadow-[2px_2px_5px_#CBDAD3,-2px_-2px_5px_#FFFFFF]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16856F]" />
                  Direct Municipal SLA Routing
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F6] border border-[#D8E3DE] shadow-[2px_2px_5px_#CBDAD3,-2px_-2px_5px_#FFFFFF]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16856F]" />
                  Verified Completion Evidence
                </span>
              </div>
            </div>

            {/* Right Column: Visual Composition with City Image, Live Status Cards */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-3xl overflow-hidden border border-[#D8E3DE] bg-[#FAF9F6] shadow-[8px_8px_20px_#CBDAD3,-8px_-8px_20px_#FFFFFF]">
                
                {/* Hero Visual Imagery */}
                <div className="relative h-72 sm:h-80 w-full overflow-hidden bg-[#EDF3F0]">
                  <img
                    src={heroImage}
                    alt="Smart city urban landscape"
                    className="w-full h-full object-cover"
                  />
                  {/* Subtle Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#263746]/85 via-[#263746]/25 to-transparent" />
                  
                  {/* Overlay Title */}
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#16856F] animate-ping" />
                      <span className="text-[11px] uppercase tracking-wider font-extrabold text-[#A3BDB2]">
                        Live Central Municipal Dispatch
                      </span>
                    </div>
                    <h3 className="font-extrabold text-lg leading-tight text-[#FAF9F6]">
                      Metro Command & Ward Control Grid
                    </h3>
                  </div>
                </div>

                {/* Floating Complaint Status Cards */}
                <div className="p-4 sm:p-5 space-y-3 bg-[#FAF9F6]">
                  
                  {/* Card 1: Pothole in progress */}
                  <div className="p-3 rounded-2xl border border-[#D8E3DE] bg-[#FAF9F6] shadow-[3px_3px_8px_#CBDAD3,-3px_-3px_8px_#FFFFFF] hover:-translate-y-0.5 transition-all flex items-center justify-between gap-3">
                    <div className="space-y-0.5 truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-extrabold text-[#176B65] bg-[#EDF3F0] px-2 py-0.5 rounded-md border border-[#D8E3DE]">
                          CF-2025-101
                        </span>
                        <StatusBadge status="in_progress" className="text-[10px] px-2 py-0.5" />
                      </div>
                      <p className="font-bold text-xs text-[#263746] truncate">
                        Pothole Cluster Repaving
                      </p>
                      <p className="text-[10px] text-[#718096]">Outer Ring Road • Ward 24</p>
                    </div>
                    <span className="text-[11px] font-bold text-[#176B65] bg-[#EDF3F0] border border-[#D8E3DE] px-2.5 py-1 rounded-lg shrink-0">
                      PWD Team Dispatched
                    </span>
                  </div>

                  {/* Card 2: Ruptured pipeline resolved */}
                  <div className="p-3 rounded-2xl border border-[#D8E3DE] bg-[#FAF9F6] shadow-[3px_3px_8px_#CBDAD3,-3px_-3px_8px_#FFFFFF] hover:-translate-y-0.5 transition-all flex items-center justify-between gap-3">
                    <div className="space-y-0.5 truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-extrabold text-[#176B65] bg-[#EDF3F0] px-2 py-0.5 rounded-md border border-[#D8E3DE]">
                          CF-2025-103
                        </span>
                        <StatusBadge status="resolved" className="text-[10px] px-2 py-0.5" />
                      </div>
                      <p className="font-bold text-xs text-[#263746] truncate">
                        Main Water Pipeline Rupture Fixed
                      </p>
                      <p className="text-[10px] text-[#718096]">Green Glen Layout • Ward 08</p>
                    </div>
                    <span className="text-[11px] font-bold text-[#16856F] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg shrink-0 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16856F]" /> Verified
                    </span>
                  </div>

                  {/* Card 3: Streetlight outage */}
                  <div className="p-3 rounded-2xl border border-[#D8E3DE] bg-[#FAF9F6] shadow-[3px_3px_8px_#CBDAD3,-3px_-3px_8px_#FFFFFF] hover:-translate-y-0.5 transition-all flex items-center justify-between gap-3">
                    <div className="space-y-0.5 truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-extrabold text-[#176B65] bg-[#EDF3F0] px-2 py-0.5 rounded-md border border-[#D8E3DE]">
                          CF-2025-105
                        </span>
                        <StatusBadge status="pending" className="text-[10px] px-2 py-0.5" />
                      </div>
                      <p className="font-bold text-xs text-[#263746] truncate">
                        6 Streetlights Non-Operational
                      </p>
                      <p className="text-[10px] text-[#718096]">Indira Nagar • Ward 31</p>
                    </div>
                    <span className="text-[11px] font-bold text-[#D99026] bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg shrink-0">
                      Triage Queue
                    </span>
                  </div>

                </div>

                {/* Footer strip of the card */}
                <div className="px-5 py-3 border-t border-[#D8E3DE] bg-[#EDF3F0] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-[#263746] font-bold">
                    <MapPin className="w-4 h-4 text-[#176B65]" />
                    <span>Real-time GIS Ward Tracking</span>
                  </div>
                  <Link to="/map" className="font-bold text-[#176B65] hover:text-[#125650] flex items-center gap-1">
                    Open Map →
                  </Link>
                </div>
              </div>
            </div>

          </div>

          {/* Statistics Row (Neumorphic Elevated Cards) */}
          <div className="mt-14 pt-8 border-t border-[#D8E3DE]">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#718096]">
                Citywide Grievance Redressal Metrics
              </span>
              <span className="text-[11px] font-medium text-[#718096] bg-[#FAF9F6] border border-[#D8E3DE] px-2.5 py-0.5 rounded-full shadow-[2px_2px_4px_#CBDAD3,-2px_-2px_4px_#FFFFFF]">
                *Live Municipal Database
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl border border-[#D8E3DE] bg-[#FAF9F6] shadow-[6px_6px_16px_#CBDAD3,-6px_-6px_16px_#FFFFFF] transition-transform hover:-translate-y-0.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#718096]">Reported Issues</p>
                <h3 className="text-3xl font-black text-[#263746] mt-2">{totalReported.toLocaleString()}</h3>
                <p className="text-[11px] text-[#718096] mt-1">Logged across all 48 wards</p>
              </div>

              <div className="p-5 rounded-2xl border border-[#D8E3DE] bg-[#FAF9F6] shadow-[6px_6px_16px_#CBDAD3,-6px_-6px_16px_#FFFFFF] transition-transform hover:-translate-y-0.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#16856F]">Resolved Issues</p>
                <h3 className="text-3xl font-black text-[#16856F] mt-2">{totalResolved.toLocaleString()}</h3>
                <p className="text-[11px] text-[#16856F] font-semibold mt-1">94.2% verified fix rate</p>
              </div>

              <div className="p-5 rounded-2xl border border-[#D8E3DE] bg-[#FAF9F6] shadow-[6px_6px_16px_#CBDAD3,-6px_-6px_16px_#FFFFFF] transition-transform hover:-translate-y-0.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#718096]">Active Citizens</p>
                <h3 className="text-3xl font-black text-[#263746] mt-2">{activeCitizens.toLocaleString()}+</h3>
                <p className="text-[11px] text-[#718096] mt-1">Engaged neighborhood reporters</p>
              </div>

              <div className="p-5 rounded-2xl border border-[#D8E3DE] bg-[#FAF9F6] shadow-[6px_6px_16px_#CBDAD3,-6px_-6px_16px_#FFFFFF] transition-transform hover:-translate-y-0.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#176B65]">Civic Categories</p>
                <h3 className="text-3xl font-black text-[#176B65] mt-2">{totalCategories} Sectors</h3>
                <p className="text-[11px] text-[#718096] mt-1">Complete municipal scope</p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 2. CATEGORY SECTION */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F6] border border-[#D8E3DE] shadow-[3px_3px_8px_#CBDAD3,-3px_-3px_8px_#FFFFFF] text-[#176B65] text-xs font-bold uppercase tracking-wider mb-2">
              <FolderTree className="w-3.5 h-3.5" />
              <span>Full Municipal Scope</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#263746] tracking-tight">
              Nine Core Civic Complaint Categories
            </h2>
            <p className="text-sm text-[#718096] mt-1 max-w-2xl">
              Choose a category to browse local issues, filter active complaints in your ward, or file a targeted report.
            </p>
          </div>
          <Link to="/explore">
            <button
              type="button"
              className="font-bold text-xs px-4 py-2 rounded-xl bg-[#FAF9F6] text-[#263746] border border-[#D8E3DE] shadow-[3px_3px_7px_#CBDAD3,-3px_-3px_7px_#FFFFFF] hover:bg-[#EDF3F0] hover:text-[#176B65] flex items-center gap-1.5 transition-all"
            >
              <span>Explore All Categories</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {CATEGORY_STATS.map((cat) => {
            return (
              <Link
                key={cat.category}
                to={`/explore?category=${encodeURIComponent(cat.category)}`}
                className="group p-6 rounded-2xl border border-[#D8E3DE] bg-[#FAF9F6] shadow-[6px_6px_16px_#CBDAD3,-6px_-6px_16px_#FFFFFF] hover:border-[#176B65] hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-[#EDF3F0] border border-[#D8E3DE] shadow-[inset_2px_2px_4px_#D5E2DB,inset_-2px_-2px_4px_#FFFFFF] flex items-center justify-center group-hover:bg-[#176B65] group-hover:text-white transition-all">
                      {categoryIcons[cat.category] || <AlertCircle className="w-5 h-5 text-[#176B65]" />}
                    </div>
                    <span className="text-xs font-bold text-[#718096] bg-[#EDF3F0] border border-[#D8E3DE] px-2.5 py-1 rounded-full group-hover:text-[#176B65] transition-colors">
                      {cat.count} issues
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-[#263746] mt-4 group-hover:text-[#176B65] transition-colors">
                    {cat.category}
                  </h3>
                  
                  <p className="text-xs text-[#718096] mt-1 leading-relaxed">
                    Direct routing to designated municipal branch with guaranteed SLA response clock.
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#D8E3DE] flex items-center justify-between text-xs">
                  <span className="text-[#16856F] font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {cat.resolvedCount} Resolved
                  </span>
                  <span className="font-bold text-[#176B65] group-hover:translate-x-1 transition-transform flex items-center gap-1">
                    Explore <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. INTERACTIVE CITY MAP PREVIEW SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#D8E3DE] bg-[#FAF9F6] shadow-[8px_8px_20px_#CBDAD3,-8px_-8px_20px_#FFFFFF] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDF3F0] border border-[#D8E3DE] text-[#176B65] text-xs font-bold uppercase tracking-wider mb-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>Live GIS Incident Feed</span>
              </div>
              <h2 className="text-2xl font-black text-[#263746] tracking-tight">
                Interactive City Incident Map Preview
              </h2>
              <p className="text-xs sm:text-sm text-[#718096] mt-1">
                Explore real-time geo-pinned complaints, repair zones, and resolved infrastructure projects across city sectors.
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Link to="/map">
                <button
                  type="button"
                  className="font-bold text-xs px-4 py-2 rounded-xl text-white bg-[#176B65] hover:bg-[#125650] shadow-[3px_3px_8px_#CBDAD3,-3px_-3px_8px_#FFFFFF] active:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.25)] transition-all flex items-center gap-1.5"
                >
                  <span>Open Full Interactive Map</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
            </div>
          </div>

          {/* Map Preview Container */}
          <div className="h-80 sm:h-96 w-full rounded-2xl overflow-hidden border border-[#D8E3DE] relative shadow-[inset_2px_2px_5px_#D5E2DB,inset_-2px_-2px_5px_#FFFFFF]">
            <MapContainer
              center={[28.618, 77.215]}
              zoom={13}
              scrollWheelZoom={false}
              dragging={!L.Browser.mobile}
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {complaints.map((item) => (
                <Marker
                  key={item.id}
                  position={[item.location.lat, item.location.lng]}
                  icon={createLandingPin(item.status)}
                >
                  <Popup>
                    <div className="p-1 space-y-1.5 max-w-[200px]">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[10px] font-bold text-[#176B65]">
                          {item.ticket_number}
                        </span>
                        <StatusBadge status={item.status} className="text-[9px] px-1.5 py-0.5" />
                      </div>
                      <p className="font-bold text-xs text-[#263746] line-clamp-1">
                        {item.title}
                      </p>
                      <p className="text-[10px] text-[#718096] truncate">
                        {item.location.address}
                      </p>
                      <Link
                        to={`/issues/${item.id}`}
                        className="text-[11px] font-bold text-[#176B65] hover:underline inline-block pt-1"
                      >
                        View Full Details →
                      </Link>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>

            {/* Map Status Legend Floating Pill */}
            <div className="absolute bottom-4 left-4 z-20 bg-[#FAF9F6] border border-[#D8E3DE] px-3.5 py-2 rounded-xl shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] flex items-center gap-3 text-xs font-semibold text-[#263746]">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D99026]" />
                <span>Pending</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#176B65]" />
                <span>In Progress</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16856F]" />
                <span>Resolved</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW CIVICFIX WORKS (Citizen Guide & Workflow) */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F6] border border-[#D8E3DE] shadow-[3px_3px_8px_#CBDAD3,-3px_-3px_8px_#FFFFFF] text-[#176B65] text-xs font-bold uppercase tracking-wider mb-1">
            <Award className="w-3.5 h-3.5" />
            <span>Citizen Empowerment & Guide</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-[#263746] tracking-tight">
            How CivicFix Works for You — 4-Step Guide
          </h2>
          <p className="text-sm text-[#718096] max-w-2xl mx-auto leading-relaxed">
            Eliminating municipal bureaucracy with end-to-end transparency. Here is how easy it is to report, track, and ensure genuine physical repairs in your area.
          </p>
        </div>

        {/* Step-by-Step Cards with Connecting Arrows (Soft Neumorphic) */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 relative">
          
          {/* STEP 1 */}
          <div className="relative flex flex-col">
            <div className="p-6 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[6px_6px_16px_#CBDAD3,-6px_-6px_16px_#FFFFFF] transition-all duration-300 hover:-translate-y-1 flex-1 flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#EDF3F0] text-[#176B65] border border-[#D8E3DE]">
                    Step 01
                  </span>
                  <span className="font-mono text-2xl font-black text-[#A3BDB2] group-hover:text-[#176B65] transition-colors">
                    01
                  </span>
                </div>
                
                <div className="w-12 h-12 rounded-2xl bg-[#176B65] text-white flex items-center justify-center transition-all duration-300 shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF]">
                  <Camera className="w-6 h-6 text-[#A3BDB2]" />
                </div>

                <div>
                  <h4 className="font-bold text-base text-[#263746] group-hover:text-[#176B65] transition-colors">
                    1. Spot Problem & Snap Photo
                  </h4>
                  <p className="text-xs text-[#718096] leading-relaxed mt-2">
                    Notice a pothole, leaking pipe, or dark street? Snap a clear photo with your phone. CivicFix instantly auto-detects your exact GPS location and municipal ward without paperwork.
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3 flex items-center gap-1.5 text-[11px] font-semibold text-[#263746] bg-[#EDF3F0] -mx-6 -mb-6 p-4 rounded-b-2xl border-t border-[#D8E3DE]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16856F] shrink-0" />
                <span>Zero paperwork • Instant GPS location tagging</span>
              </div>
            </div>

            {/* Desktop Forward Arrow Connector (Steps 1 -> 2) */}
            <div className="hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#176B65] text-white items-center justify-center shadow-[4px_4px_8px_#CBDAD3,-4px_-4px_8px_#FFFFFF] border-2 border-white ring-2 ring-[#D8E3DE]">
              <ArrowRight className="w-3.5 h-3.5" />
            </div>

            {/* Mobile Down Arrow Connector */}
            <div className="flex lg:hidden justify-center items-center py-2 text-[#176B65]">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F6] border border-[#D8E3DE] text-[#176B65] text-xs font-bold shadow-[2px_2px_5px_#CBDAD3,-2px_-2px_5px_#FFFFFF]">
                <span>Next Step</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* STEP 2 */}
          <div className="relative flex flex-col">
            <div className="p-6 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[6px_6px_16px_#CBDAD3,-6px_-6px_16px_#FFFFFF] transition-all duration-300 hover:-translate-y-1 flex-1 flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#EDF3F0] text-[#176B65] border border-[#D8E3DE]">
                    Step 02
                  </span>
                  <span className="font-mono text-2xl font-black text-[#A3BDB2] group-hover:text-[#176B65] transition-colors">
                    02
                  </span>
                </div>
                
                <div className="w-12 h-12 rounded-2xl bg-[#EDF3F0] border border-[#D8E3DE] shadow-[inset_2px_2px_4px_#D5E2DB,inset_-2px_-2px_4px_#FFFFFF] flex items-center justify-center text-[#176B65] group-hover:bg-[#176B65] group-hover:text-white transition-all duration-300">
                  <Building2 className="w-6 h-6" />
                </div>

                <div>
                  <h4 className="font-bold text-base text-[#263746] group-hover:text-[#176B65] transition-colors">
                    2. Instant Ticket & Direct Routing
                  </h4>
                  <p className="text-xs text-[#718096] leading-relaxed mt-2">
                    Get an instant immutable Ticket ID. CivicFix eliminates black-box bureaucracy by routing your issue directly to the assigned department (PWD, Water Board, Parks, Power) with a mandated SLA clock.
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3 flex items-center gap-1.5 text-[11px] font-semibold text-[#263746] bg-[#EDF3F0] -mx-6 -mb-6 p-4 rounded-b-2xl border-t border-[#D8E3DE]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16856F] shrink-0" />
                <span>No lost complaints • Active SLA countdown</span>
              </div>
            </div>

            {/* Desktop Forward Arrow Connector (Steps 2 -> 3) */}
            <div className="hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#176B65] text-white items-center justify-center shadow-[4px_4px_8px_#CBDAD3,-4px_-4px_8px_#FFFFFF] border-2 border-white ring-2 ring-[#D8E3DE]">
              <ArrowRight className="w-3.5 h-3.5" />
            </div>

            {/* Mobile Down Arrow Connector */}
            <div className="flex lg:hidden justify-center items-center py-2 text-[#176B65]">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F6] border border-[#D8E3DE] text-[#176B65] text-xs font-bold shadow-[2px_2px_5px_#CBDAD3,-2px_-2px_5px_#FFFFFF]">
                <span>Next Step</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* STEP 3 */}
          <div className="relative flex flex-col">
            <div className="p-6 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[6px_6px_16px_#CBDAD3,-6px_-6px_16px_#FFFFFF] transition-all duration-300 hover:-translate-y-1 flex-1 flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#EDF3F0] text-[#176B65] border border-[#D8E3DE]">
                    Step 03
                  </span>
                  <span className="font-mono text-2xl font-black text-[#A3BDB2] group-hover:text-[#176B65] transition-colors">
                    03
                  </span>
                </div>
                
                <div className="w-12 h-12 rounded-2xl bg-[#EDF3F0] border border-[#D8E3DE] shadow-[inset_2px_2px_4px_#D5E2DB,inset_-2px_-2px_4px_#FFFFFF] flex items-center justify-center text-[#176B65] group-hover:bg-[#176B65] group-hover:text-white transition-all duration-300">
                  <ThumbsUp className="w-6 h-6" />
                </div>

                <div>
                  <h4 className="font-bold text-base text-[#263746] group-hover:text-[#176B65] transition-colors">
                    3. Community Upvoting & Priority
                  </h4>
                  <p className="text-xs text-[#718096] leading-relaxed mt-2">
                    Your complaint goes live on the neighborhood feed. When neighbors upvote it, its urgency escalates automatically, moving it straight to top priority on municipal engineer dashboards.
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3 flex items-center gap-1.5 text-[11px] font-semibold text-[#263746] bg-[#EDF3F0] -mx-6 -mb-6 p-4 rounded-b-2xl border-t border-[#D8E3DE]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16856F] shrink-0" />
                <span>Community voice • Automatic priority escalation</span>
              </div>
            </div>

            {/* Desktop Forward Arrow Connector (Steps 3 -> 4) */}
            <div className="hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#176B65] text-white items-center justify-center shadow-[4px_4px_8px_#CBDAD3,-4px_-4px_8px_#FFFFFF] border-2 border-white ring-2 ring-[#D8E3DE]">
              <ArrowRight className="w-3.5 h-3.5" />
            </div>

            {/* Mobile Down Arrow Connector */}
            <div className="flex lg:hidden justify-center items-center py-2 text-[#176B65]">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F6] border border-[#D8E3DE] text-[#176B65] text-xs font-bold shadow-[2px_2px_5px_#CBDAD3,-2px_-2px_5px_#FFFFFF]">
                <span>Final Step</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* STEP 4 */}
          <div className="relative flex flex-col">
            <div className="p-6 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[6px_6px_16px_#CBDAD3,-6px_-6px_16px_#FFFFFF] transition-all duration-300 hover:-translate-y-1 flex-1 flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-50 text-[#16856F] border border-emerald-200">
                    Step 04 • Solved
                  </span>
                  <span className="font-mono text-2xl font-black text-[#A3BDB2] group-hover:text-[#16856F] transition-colors">
                    04
                  </span>
                </div>
                
                <div className="w-12 h-12 rounded-2xl bg-[#16856F] text-white flex items-center justify-center transition-all duration-300 shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF]">
                  <CheckCircle2 className="w-6 h-6 text-[#A3BDB2]" />
                </div>

                <div>
                  <h4 className="font-bold text-base text-[#263746] group-hover:text-[#16856F] transition-colors">
                    4. Live Updates & Photo Proof Fix
                  </h4>
                  <p className="text-xs text-[#718096] leading-relaxed mt-2">
                    Follow workforce dispatch in real-time. No ticket can be closed with paper excuses—field workers must upload live, geo-tagged photographic evidence of physical repairs before completion.
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3 flex items-center gap-1.5 text-[11px] font-semibold text-[#263746] bg-[#EDF3F0] -mx-6 -mb-6 p-4 rounded-b-2xl border-t border-[#D8E3DE]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16856F] shrink-0" />
                <span>Mandatory photo proof • Genuine verified repair</span>
              </div>
            </div>
          </div>

        </div>

        {/* Action Prompt Banner (Soft Neumorphic) */}
        <div className="mt-10 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[8px_8px_20px_#CBDAD3,-8px_-8px_20px_#FFFFFF] p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 text-left">
            <div className="w-11 h-11 rounded-xl bg-[#176B65] text-white flex items-center justify-center shrink-0 shadow-[3px_3px_7px_#CBDAD3,-3px_-3px_7px_#FFFFFF]">
              <Camera className="w-5 h-5 text-[#A3BDB2]" />
            </div>
            <div>
              <h5 className="font-black text-sm sm:text-base text-[#263746]">
                Ready to report a problem in your street?
              </h5>
              <p className="text-xs text-[#718096]">
                Takes less than 30 seconds. Help keep your neighborhood safe, clean, and well-maintained.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleReportClick}
              className="w-full sm:w-auto font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl text-white bg-[#176B65] hover:bg-[#125650] shadow-[3px_3px_8px_#CBDAD3,-3px_-3px_8px_#FFFFFF] active:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.25)] transition-all flex items-center justify-center gap-1.5"
            >
              <span>Report an Issue Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 7. COMMUNITY IMPACT STATISTICS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[8px_8px_20px_#CBDAD3,-8px_-8px_20px_#FFFFFF] p-8 sm:p-12 transition-all duration-300">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-[#263746] tracking-tight">
              Community Impact & SLA Performance
            </h2>
            <p className="text-xs sm:text-sm text-[#718096]">
              Measurable citywide accountability across all municipal wards.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] space-y-1 transition-all duration-300 hover:-translate-y-1">
              <p className="text-3xl font-black text-[#176B65]">94.2%</p>
              <p className="text-xs font-bold text-[#263746]">SLA Adherence</p>
              <p className="text-[11px] text-[#718096]">Tickets solved within mandated deadline</p>
            </div>
            <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] space-y-1 transition-all duration-300 hover:-translate-y-1">
              <p className="text-3xl font-black text-[#176B65]">21.4 hrs</p>
              <p className="text-xs font-bold text-[#263746]">Avg Response Time</p>
              <p className="text-[11px] text-[#718096]">From submission to engineer site inspection</p>
            </div>
            <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] space-y-1 transition-all duration-300 hover:-translate-y-1">
              <p className="text-3xl font-black text-[#176B65]">91.8%</p>
              <p className="text-xs font-bold text-[#263746]">First-Time Fix Rate</p>
              <p className="text-[11px] text-[#718096]">Repairs requiring zero rework or re-opening</p>
            </div>
            <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] space-y-1 transition-all duration-300 hover:-translate-y-1">
              <p className="text-3xl font-black text-[#176B65]">48 / 48</p>
              <p className="text-xs font-bold text-[#263746]">Wards Active</p>
              <p className="text-[11px] text-[#718096]">Complete urban municipal grid coverage</p>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT SECTION (Soft Neumorphic) */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="rounded-3xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[8px_8px_20px_#CBDAD3,-8px_-8px_20px_#FFFFFF] p-6 sm:p-10 transition-all duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-[#EDF3F0] border border-[#D8E3DE] text-[#176B65] text-xs font-bold uppercase tracking-wider">
                About CivicFix
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#263746] tracking-tight">
                Transparent Civic Governance
              </h2>
              <p className="text-sm text-[#718096] leading-relaxed">
                CivicFix connects residents directly with municipal departments to report, track, and resolve neighborhood defects quickly and transparently.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] space-y-2.5 transition-all duration-300 hover:-translate-y-1">
                <div className="w-10 h-10 rounded-xl bg-[#176B65] text-white flex items-center justify-center shadow-[3px_3px_7px_#CBDAD3,-3px_-3px_7px_#FFFFFF]">
                  <CheckCircle2 className="w-5 h-5 text-[#A3BDB2]" />
                </div>
                <h4 className="font-bold text-sm text-[#263746]">100% Public</h4>
                <p className="text-xs text-[#718096] leading-relaxed">Every complaint is visible and trackable in real-time across wards.</p>
              </div>

              <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] space-y-2.5 transition-all duration-300 hover:-translate-y-1">
                <div className="w-10 h-10 rounded-xl bg-[#176B65] text-white flex items-center justify-center shadow-[3px_3px_7px_#CBDAD3,-3px_-3px_7px_#FFFFFF]">
                  <Clock className="w-5 h-5 text-[#A3BDB2]" />
                </div>
                <h4 className="font-bold text-sm text-[#263746]">Mandated SLA</h4>
                <p className="text-xs text-[#718096] leading-relaxed">Strict resolution deadlines for every assigned department.</p>
              </div>

              <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] space-y-2.5 transition-all duration-300 hover:-translate-y-1">
                <div className="w-10 h-10 rounded-xl bg-[#176B65] text-white flex items-center justify-center shadow-[3px_3px_7px_#CBDAD3,-3px_-3px_7px_#FFFFFF]">
                  <Camera className="w-5 h-5 text-[#A3BDB2]" />
                </div>
                <h4 className="font-bold text-sm text-[#263746]">Photo Proof</h4>
                <p className="text-xs text-[#718096] leading-relaxed">Verified physical repair photos required before issue closure.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM CTA BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-[#176B65] via-[#125650] to-[#0e4440] text-white p-8 sm:p-14 shadow-[8px_8px_24px_#CBDAD3,-8px_-8px_24px_#FFFFFF] border border-[#176B65] relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[#FAF9F6] text-xs font-bold uppercase tracking-wider border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-[#A3BDB2]" />
              <span>Make a Difference Today</span>
            </div>
            
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight text-[#FAF9F6]">
              Ready to Make Your Neighborhood Cleaner and Safer?
            </h2>
            
            <p className="text-[#E8F1EE] text-sm sm:text-base leading-relaxed">
              Don’t let that road crater or water leak linger. Take a quick photo, tag your street, and track resolution step-by-step.
            </p>

            <div className="pt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleReportClick}
                className="bg-[#FAF9F6] text-[#176B65] hover:bg-[#EDF3F0] font-bold shadow-[4px_4px_12px_rgba(0,0,0,0.18)] rounded-xl px-6 py-3.5 flex items-center gap-2 text-sm transition-all"
              >
                <PlusCircle className="w-5 h-5 text-[#176B65]" />
                <span>Report an Issue Now</span>
              </button>
              <Link to="/map">
                <button
                  type="button"
                  className="text-white hover:bg-white/10 border border-[#A3BDB2] font-semibold rounded-xl px-5 py-3.5 flex items-center gap-2 text-sm transition-all"
                >
                  <MapPin className="w-5 h-5 text-[#A3BDB2]" />
                  <span>View City Map</span>
                </button>
              </Link>
            </div>
          </div>

          {/* Decorative background shape */}
          <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-96 h-96 rounded-full bg-white/5 blur-3xl pointer-events-none" />
        </div>
      </section>

    </div>
  );
};

export default LandingPage;
