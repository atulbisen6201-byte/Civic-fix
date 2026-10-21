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
    reported: '#64748b',
    under_review: '#f59e0b',
    pending: '#f59e0b',
    assigned: '#6366f1',
    in_progress: '#2563eb',
    resolved: '#16a34a',
    reopened: '#ea580c',
    rejected: '#e11d48',
  };
  const color = colorMap[status] || '#16a34a';

  return L.divIcon({
    className: 'landing-map-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 2px solid white;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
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
    'Roads and Footpaths': <Construction className="w-5 h-5 text-forest-700" />,
    'Garbage and Cleanliness': <Trash2 className="w-5 h-5 text-teal-700" />,
    'Water Supply': <Droplets className="w-5 h-5 text-sky-700" />,
    'Drainage and Sewage': <Waves className="w-5 h-5 text-indigo-700" />,
    'Streetlights and Public Electricity': <Lightbulb className="w-5 h-5 text-amber-700" />,
    'Parks and Public Facilities': <Trees className="w-5 h-5 text-emerald-700" />,
    'Traffic and Public Safety': <ShieldAlert className="w-5 h-5 text-orange-700" />,
    'Environment and Fallen Trees': <Leaf className="w-5 h-5 text-green-700" />,
    'Other Civic Issues': <AlertCircle className="w-5 h-5 text-slate-700" />,
  };

  return (
    <div className="space-y-20 pb-20 overflow-hidden">
      
      {/* 1. HERO SECTION (Split-Layout) */}
      <section className="relative overflow-hidden bg-gradient-to-b from-surface-soft via-forest-100/30 to-surface-soft border-b border-slate-300/60 pt-8 sm:pt-12 pb-16 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Column */}
            <div className="lg:col-span-7 space-y-6">
              {/* Eyebrow Label */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-forest-100/80 border border-forest-200 text-forest-900 text-xs font-bold shadow-subtle">
                <Sparkles className="w-3.5 h-3.5 text-forest-700 shrink-0" />
                <span>Next-Gen Smart City Grievance & Redressal</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-navy-900 tracking-tight leading-[1.15]">
                Let's Build a <br />
                <span className="text-forest-800">Better City.</span>
              </h1>

              {/* Description */}
              <p className="text-sm sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                Empowering citizens to report municipal defects, track real-time resolution, and collaborate with civic authorities for cleaner, safer, and well-maintained neighborhoods.
              </p>

              {/* Hero Search Bar */}
              <form
                onSubmit={handleSearchSubmit}
                className="max-w-lg p-1.5 rounded-2xl bg-white border border-slate-300 shadow-card focus-within:ring-2 focus-within:ring-forest-600 focus-within:border-transparent transition-all flex items-center"
              >
                <Search className="w-4 h-4 text-slate-400 ml-3 mr-2 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by defect, street address, or ward..."
                  className="w-full text-xs sm:text-sm text-navy-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
                />
                <Button type="submit" variant="primary" size="sm" className="rounded-xl shrink-0 font-bold">
                  Search
                </Button>
              </form>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
                <Button
                  size="lg"
                  variant="primary"
                  onClick={handleReportClick}
                  leftIcon={<PlusCircle className="w-5 h-5 text-forest-300" />}
                  className="font-bold shadow-elevated w-full sm:w-auto justify-center"
                >
                  Report an Issue
                </Button>
                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5">
                  <Link to="/map" className="w-full sm:w-auto">
                    <Button
                      size="lg"
                      variant="outline"
                      leftIcon={<MapPin className="w-5 h-5 text-forest-700" />}
                      className="font-semibold bg-white border-slate-300 w-full justify-center"
                    >
                      Map
                    </Button>
                  </Link>
                  <Link to="/explore" className="w-full sm:w-auto">
                    <Button
                      size="lg"
                      variant="ghost"
                      leftIcon={<Compass className="w-5 h-5 text-forest-700" />}
                      className="font-semibold w-full justify-center"
                    >
                      Browse
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Quick Trust Badges */}
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500 pt-2">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-forest-700" />
                  GPS Geotagged Proof
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-forest-700" />
                  Direct Municipal SLA Routing
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-forest-700" />
                  Verified Completion Evidence
                </span>
              </div>
            </div>

            {/* Right Column: Visual Composition with City Image, Map Preview, and Floating Status Cards */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-3xl overflow-hidden border border-slate-200/90 bg-white shadow-elevated">
                
                {/* Hero Visual Imagery */}
                <div className="relative h-72 sm:h-80 w-full overflow-hidden bg-slate-100">
                  <img
                    src={heroImage}
                    alt="Smart city urban landscape"
                    className="w-full h-full object-cover"
                  />
                  {/* Subtle Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/20 to-transparent" />
                  
                  {/* Overlay Title */}
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                      <span className="text-[11px] uppercase tracking-wider font-bold text-emerald-300">
                        Live Central Municipal Dispatch
                      </span>
                    </div>
                    <h3 className="font-bold text-lg leading-tight">
                      Metro Command & Ward Control Grid
                    </h3>
                  </div>
                </div>

                {/* Floating Complaint Status Cards */}
                <div className="p-4 sm:p-5 space-y-3 bg-white">
                  
                  {/* Card 1: Pothole in progress */}
                  <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:shadow-card transition-all flex items-center justify-between gap-3">
                    <div className="space-y-0.5 truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-extrabold text-forest-900 bg-forest-100 px-1.5 py-0.5 rounded">
                          CF-2025-101
                        </span>
                        <StatusBadge status="in_progress" className="text-[10px] px-2 py-0.5" />
                      </div>
                      <p className="font-bold text-xs text-navy-900 truncate">
                        Pothole Cluster Repaving
                      </p>
                      <p className="text-[10px] text-slate-500">Outer Ring Road • Ward 24</p>
                    </div>
                    <span className="text-[11px] font-bold text-forest-800 bg-forest-50 px-2 py-1 rounded-lg shrink-0">
                      PWD Team Dispatched
                    </span>
                  </div>

                  {/* Card 2: Ruptured pipeline resolved */}
                  <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:shadow-card transition-all flex items-center justify-between gap-3">
                    <div className="space-y-0.5 truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-extrabold text-forest-900 bg-forest-100 px-1.5 py-0.5 rounded">
                          CF-2025-103
                        </span>
                        <StatusBadge status="resolved" className="text-[10px] px-2 py-0.5" />
                      </div>
                      <p className="font-bold text-xs text-navy-900 truncate">
                        Main Water Pipeline Rupture Fixed
                      </p>
                      <p className="text-[10px] text-slate-500">Green Glen Layout • Ward 08</p>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-1 rounded-lg shrink-0 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                    </span>
                  </div>

                  {/* Card 3: Streetlight outage */}
                  <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:shadow-card transition-all flex items-center justify-between gap-3">
                    <div className="space-y-0.5 truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-extrabold text-forest-900 bg-forest-100 px-1.5 py-0.5 rounded">
                          CF-2025-105
                        </span>
                        <StatusBadge status="pending" className="text-[10px] px-2 py-0.5" />
                      </div>
                      <p className="font-bold text-xs text-navy-900 truncate">
                        6 Streetlights Non-Operational
                      </p>
                      <p className="text-[10px] text-slate-500">Indira Nagar • Ward 31</p>
                    </div>
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-1 rounded-lg shrink-0">
                      Triage Queue
                    </span>
                  </div>

                </div>

                {/* Footer strip of the card */}
                <div className="px-5 py-3 border-t border-slate-100 bg-forest-50/50 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-forest-900 font-semibold">
                    <MapPin className="w-4 h-4 text-forest-700" />
                    <span>Real-time GIS Ward Tracking</span>
                  </div>
                  <Link to="/map" className="font-bold text-forest-800 hover:text-forest-900 flex items-center gap-1">
                    Open Map →
                  </Link>
                </div>
              </div>
            </div>

          </div>

          {/* Statistics Row */}
          <div className="mt-14 pt-8 border-t border-slate-200/80">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Citywide Grievance Redressal Metrics
              </span>
              <span className="text-[11px] font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                *Live Database (Demo Data Included)
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-5 border-slate-200 bg-white">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Reported Issues</p>
                <h3 className="text-3xl font-extrabold text-navy-900 mt-2">{totalReported.toLocaleString()}</h3>
                <p className="text-[11px] text-slate-500 mt-1">Logged across all 48 wards</p>
              </Card>

              <Card className="p-5 border-slate-200 bg-white">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Resolved Issues</p>
                <h3 className="text-3xl font-extrabold text-emerald-700 mt-2">{totalResolved.toLocaleString()}</h3>
                <p className="text-[11px] text-emerald-700 font-semibold mt-1">94.2% verified fix rate</p>
              </Card>

              <Card className="p-5 border-slate-200 bg-white">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Active Citizens</p>
                <h3 className="text-3xl font-extrabold text-navy-900 mt-2">{activeCitizens.toLocaleString()}+</h3>
                <p className="text-[11px] text-slate-500 mt-1">Engaged neighborhood reporters</p>
              </Card>

              <Card className="p-5 border-slate-200 bg-white">
                <p className="text-xs font-bold uppercase tracking-wider text-forest-800">Civic Categories</p>
                <h3 className="text-3xl font-extrabold text-forest-800 mt-2">{totalCategories} Sectors</h3>
                <p className="text-[11px] text-slate-500 mt-1">Complete municipal scope</p>
              </Card>
            </div>
          </div>

        </div>
      </section>

      {/* 2. CATEGORY SECTION */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-forest-50 border border-forest-200 text-forest-800 text-xs font-bold uppercase tracking-wider mb-2">
              <FolderTree className="w-3.5 h-3.5" />
              <span>Full Municipal Scope</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              Nine Core Civic Complaint Categories
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Choose a category to browse local issues, filter active complaints in your ward, or file a targeted report.
            </p>
          </div>
          <Link to="/explore">
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Explore All Categories
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {CATEGORY_STATS.map((cat) => {
            const shortName = cat.category.split(' and ')[0];
            return (
              <Link
                key={cat.category}
                to={`/explore?category=${encodeURIComponent(cat.category)}`}
                className="group p-6 rounded-2xl border border-slate-200 bg-white hover:border-forest-400 hover:shadow-card hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-forest-50 border border-forest-100 flex items-center justify-center group-hover:bg-forest-800 group-hover:text-white transition-all shadow-subtle">
                      {categoryIcons[cat.category] || <AlertCircle className="w-5 h-5 text-forest-700" />}
                    </div>
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full group-hover:bg-forest-50 group-hover:text-forest-900 transition-colors">
                      {cat.count} issues
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-navy-900 mt-4 group-hover:text-forest-800 transition-colors">
                    {cat.category}
                  </h3>
                  
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Direct routing to designated municipal branch with guaranteed SLA response clock.
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {cat.resolvedCount} Resolved
                  </span>
                  <span className="font-bold text-forest-800 group-hover:translate-x-1 transition-transform flex items-center gap-1">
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
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-forest-50 border border-forest-200 text-forest-800 text-xs font-bold uppercase tracking-wider mb-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>Live GIS Incident Feed</span>
              </div>
              <h2 className="text-2xl font-extrabold text-navy-900 tracking-tight">
                Interactive City Incident Map Preview
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Explore real-time geo-pinned complaints, repair zones, and resolved infrastructure projects across city sectors.
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Link to="/map">
                <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Open Full Interactive Map
                </Button>
              </Link>
            </div>
          </div>

          {/* Map Preview Container */}
          <div className="h-80 sm:h-96 w-full rounded-2xl overflow-hidden border border-slate-200 relative shadow-subtle">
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
                        <span className="font-mono text-[10px] font-bold text-forest-900">
                          {item.ticket_number}
                        </span>
                        <StatusBadge status={item.status} className="text-[9px] px-1.5 py-0.5" />
                      </div>
                      <p className="font-bold text-xs text-navy-900 line-clamp-1">
                        {item.title}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {item.location.address}
                      </p>
                      <Link
                        to={`/issues/${item.id}`}
                        className="text-[11px] font-bold text-forest-800 hover:underline inline-block pt-1"
                      >
                        View Full Details →
                      </Link>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>

            {/* Map Status Legend Floating Pill */}
            <div className="absolute bottom-4 left-4 z-20 bg-white/95 backdrop-blur-sm border border-slate-200 px-3.5 py-2 rounded-xl shadow-card flex items-center gap-3 text-xs font-semibold">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span>Pending</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                <span>In Progress</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                <span>Resolved</span>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* 3. HOW CIVICFIX WORKS (Citizen Guide & Workflow) */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-50 border border-forest-200 text-forest-800 text-xs font-bold uppercase tracking-wider mb-1">
            <Award className="w-3.5 h-3.5" />
            <span>Citizen Empowerment & Guide</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            How CivicFix Works for You — 4-Step Guide
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Eliminating municipal bureaucracy with end-to-end transparency. Here is how easy it is to report, track, and ensure genuine physical repairs in your area.
          </p>
        </div>

        {/* Step-by-Step Cards with Connecting Arrows (Glassmorphism) */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 relative">
          
          {/* STEP 1 */}
          <div className="relative flex flex-col">
            <div className="p-6 rounded-2xl glass-card glass-card-active transition-all duration-300 hover:-translate-y-1 flex-1 flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-forest-100/70 text-forest-800 border border-forest-200/80">
                    Step 01
                  </span>
                  <span className="font-mono text-2xl font-black text-forest-600 transition-colors">
                    01
                  </span>
                </div>
                
                <div className="w-12 h-12 rounded-2xl bg-forest-800 text-white flex items-center justify-center transition-all duration-300 shadow-md">
                  <Camera className="w-6 h-6" />
                </div>

                <div>
                  <h4 className="font-bold text-base text-navy-900 group-hover:text-forest-900 transition-colors">
                    1. Spot Problem & Snap Photo
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed mt-2">
                    Notice a pothole, leaking pipe, or dark street? Snap a clear photo with your phone. CivicFix instantly auto-detects your exact GPS location and municipal ward without paperwork.
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3 flex items-center gap-1.5 text-[11px] font-semibold text-forest-900 bg-white/40 -mx-6 -mb-6 p-4 rounded-b-2xl border-t border-white/70 backdrop-blur-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-forest-700 shrink-0" />
                <span>Zero paperwork • Instant GPS location tagging</span>
              </div>
            </div>

            {/* Desktop Forward Arrow Connector (Steps 1 -> 2) */}
            <div className="hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-forest-800 text-white items-center justify-center shadow-md border-2 border-white ring-2 ring-forest-200">
              <ArrowRight className="w-3.5 h-3.5" />
            </div>

            {/* Mobile Down Arrow Connector */}
            <div className="flex lg:hidden justify-center items-center py-2 text-forest-700">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-50 border border-forest-200 text-forest-800 text-xs font-bold shadow-xs">
                <span>Next Step</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* STEP 2 */}
          <div className="relative flex flex-col">
            <div className="p-6 rounded-2xl glass-card transition-all duration-300 hover:-translate-y-1 flex-1 flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-forest-100/70 text-forest-800 border border-forest-200/80">
                    Step 02
                  </span>
                  <span className="font-mono text-2xl font-black text-slate-400/60 group-hover:text-forest-600 transition-colors">
                    02
                  </span>
                </div>
                
                <div className="w-12 h-12 rounded-2xl bg-white/70 border border-white/80 flex items-center justify-center text-forest-700 group-hover:bg-forest-800 group-hover:text-white transition-all duration-300 shadow-subtle backdrop-blur-xs">
                  <Building2 className="w-6 h-6" />
                </div>

                <div>
                  <h4 className="font-bold text-base text-navy-900 group-hover:text-forest-900 transition-colors">
                    2. Instant Ticket & Direct Routing
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed mt-2">
                    Get an instant immutable Ticket ID. CivicFix eliminates black-box bureaucracy by routing your issue directly to the assigned department (PWD, Water Board, Parks, Power) with a mandated SLA clock.
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3 flex items-center gap-1.5 text-[11px] font-semibold text-forest-900 bg-white/40 -mx-6 -mb-6 p-4 rounded-b-2xl border-t border-white/70 backdrop-blur-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-forest-700 shrink-0" />
                <span>No lost complaints • Active SLA countdown</span>
              </div>
            </div>

            {/* Desktop Forward Arrow Connector (Steps 2 -> 3) */}
            <div className="hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-forest-800 text-white items-center justify-center shadow-md border-2 border-white ring-2 ring-forest-200">
              <ArrowRight className="w-3.5 h-3.5" />
            </div>

            {/* Mobile Down Arrow Connector */}
            <div className="flex lg:hidden justify-center items-center py-2 text-forest-700">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-50 border border-forest-200 text-forest-800 text-xs font-bold shadow-xs">
                <span>Next Step</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* STEP 3 */}
          <div className="relative flex flex-col">
            <div className="p-6 rounded-2xl glass-card transition-all duration-300 hover:-translate-y-1 flex-1 flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-forest-100/70 text-forest-800 border border-forest-200/80">
                    Step 03
                  </span>
                  <span className="font-mono text-2xl font-black text-slate-400/60 group-hover:text-forest-600 transition-colors">
                    03
                  </span>
                </div>
                
                <div className="w-12 h-12 rounded-2xl bg-white/70 border border-white/80 flex items-center justify-center text-forest-700 group-hover:bg-forest-800 group-hover:text-white transition-all duration-300 shadow-subtle backdrop-blur-xs">
                  <ThumbsUp className="w-6 h-6" />
                </div>

                <div>
                  <h4 className="font-bold text-base text-navy-900 group-hover:text-forest-900 transition-colors">
                    3. Community Upvoting & Priority
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed mt-2">
                    Your complaint goes live on the neighborhood feed. When neighbors upvote it, its urgency escalates automatically, moving it straight to top priority on municipal engineer dashboards.
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3 flex items-center gap-1.5 text-[11px] font-semibold text-forest-900 bg-white/40 -mx-6 -mb-6 p-4 rounded-b-2xl border-t border-white/70 backdrop-blur-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-forest-700 shrink-0" />
                <span>Community voice • Automatic priority escalation</span>
              </div>
            </div>

            {/* Desktop Forward Arrow Connector (Steps 3 -> 4) */}
            <div className="hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-forest-800 text-white items-center justify-center shadow-md border-2 border-white ring-2 ring-forest-200">
              <ArrowRight className="w-3.5 h-3.5" />
            </div>

            {/* Mobile Down Arrow Connector */}
            <div className="flex lg:hidden justify-center items-center py-2 text-forest-700">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-50 border border-forest-200 text-forest-800 text-xs font-bold shadow-xs">
                <span>Final Step</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* STEP 4 */}
          <div className="relative flex flex-col">
            <div className="p-6 rounded-2xl glass-card transition-all duration-300 hover:-translate-y-1 flex-1 flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-100/80 text-emerald-800 border border-emerald-200/80">
                    Step 04 • Solved
                  </span>
                  <span className="font-mono text-2xl font-black text-slate-400/60 group-hover:text-emerald-600 transition-colors">
                    04
                  </span>
                </div>
                
                <div className="w-12 h-12 rounded-2xl bg-white/70 border border-white/80 flex items-center justify-center text-emerald-700 group-hover:bg-emerald-800 group-hover:text-white transition-all duration-300 shadow-subtle backdrop-blur-xs">
                  <CheckCircle2 className="w-6 h-6" />
                </div>

                <div>
                  <h4 className="font-bold text-base text-navy-900 group-hover:text-emerald-900 transition-colors">
                    4. Live Updates & Photo Proof Fix
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed mt-2">
                    Follow workforce dispatch in real-time. No ticket can be closed with paper excuses—field workers must upload live, geo-tagged photographic evidence of physical repairs before completion.
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-900 bg-emerald-100/40 -mx-6 -mb-6 p-4 rounded-b-2xl border-t border-white/70 backdrop-blur-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>Mandatory photo proof • Genuine verified repair</span>
              </div>
            </div>
          </div>

        </div>

        {/* Action Prompt Banner (Glassmorphism) */}
        <div className="mt-10 rounded-2xl glass-panel p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 text-left">
            <div className="w-10 h-10 rounded-xl bg-forest-800 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h5 className="font-bold text-sm sm:text-base text-navy-900">
                Ready to report a problem in your street?
              </h5>
              <p className="text-xs text-slate-600">
                Takes less than 30 seconds. Help keep your neighborhood safe, clean, and well-maintained.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
            <Button
              variant="primary"
              size="sm"
              onClick={handleReportClick}
              className="w-full sm:w-auto font-bold"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Report an Issue Now
            </Button>
          </div>
        </div>
      </section>

      {/* 7. COMMUNITY IMPACT STATISTICS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl glass-panel p-8 sm:p-12 transition-all duration-300">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              Community Impact & SLA Performance
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Measurable citywide accountability across all municipal wards.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            <div className="p-4 rounded-2xl glass-card space-y-1 transition-all duration-300 hover:-translate-y-1">
              <p className="text-3xl font-extrabold text-forest-900">94.2%</p>
              <p className="text-xs font-bold text-navy-900">SLA Adherence</p>
              <p className="text-[11px] text-slate-500">Tickets solved within mandated deadline</p>
            </div>
            <div className="p-4 rounded-2xl glass-card space-y-1 transition-all duration-300 hover:-translate-y-1">
              <p className="text-3xl font-extrabold text-forest-900">21.4 hrs</p>
              <p className="text-xs font-bold text-navy-900">Avg Response Time</p>
              <p className="text-[11px] text-slate-500">From submission to engineer site inspection</p>
            </div>
            <div className="p-4 rounded-2xl glass-card space-y-1 transition-all duration-300 hover:-translate-y-1">
              <p className="text-3xl font-extrabold text-forest-900">91.8%</p>
              <p className="text-xs font-bold text-navy-900">First-Time Fix Rate</p>
              <p className="text-[11px] text-slate-500">Repairs requiring zero rework or re-opening</p>
            </div>
            <div className="p-4 rounded-2xl glass-card space-y-1 transition-all duration-300 hover:-translate-y-1">
              <p className="text-3xl font-extrabold text-forest-900">48 / 48</p>
              <p className="text-xs font-bold text-navy-900">Wards Active</p>
              <p className="text-[11px] text-slate-500">Complete urban municipal grid coverage</p>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT SECTION (Glassmorphism & Clean) */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="rounded-3xl glass-panel p-6 sm:p-10 transition-all duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-forest-100/70 border border-forest-200/80 text-forest-800 text-xs font-bold uppercase tracking-wider backdrop-blur-xs">
                About CivicFix
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
                Transparent Civic Governance
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                CivicFix connects residents directly with municipal departments to report, track, and resolve neighborhood defects quickly and transparently.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl glass-card glass-card-active space-y-2.5 transition-all duration-300 hover:-translate-y-1">
                <div className="w-9 h-9 rounded-xl bg-forest-800 text-white flex items-center justify-center shadow-subtle">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400" />
                </div>
                <h4 className="font-bold text-sm text-navy-900">100% Public</h4>
                <p className="text-xs text-slate-600 leading-relaxed">Every complaint is visible and trackable in real-time across wards.</p>
              </div>

              <div className="p-5 rounded-2xl glass-card space-y-2.5 transition-all duration-300 hover:-translate-y-1">
                <div className="w-9 h-9 rounded-xl bg-forest-800 text-white flex items-center justify-center shadow-subtle">
                  <Clock className="w-4.5 h-4.5 text-emerald-400" />
                </div>
                <h4 className="font-bold text-sm text-navy-900">Mandated SLA</h4>
                <p className="text-xs text-slate-600 leading-relaxed">Strict resolution deadlines for every assigned department.</p>
              </div>

              <div className="p-5 rounded-2xl glass-card space-y-2.5 transition-all duration-300 hover:-translate-y-1">
                <div className="w-9 h-9 rounded-xl bg-forest-800 text-white flex items-center justify-center shadow-subtle">
                  <Camera className="w-4.5 h-4.5 text-emerald-400" />
                </div>
                <h4 className="font-bold text-sm text-navy-900">Photo Proof</h4>
                <p className="text-xs text-slate-600 leading-relaxed">Verified physical repair photos required before issue closure.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-forest-950 via-forest-800 to-forest-900 text-white p-8 sm:p-14 shadow-elevated relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest-700/60 text-forest-200 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-forest-300" />
              <span>Make a Difference Today</span>
            </div>
            
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Ready to Make Your Neighborhood Cleaner and Safer?
            </h2>
            
            <p className="text-forest-100 text-sm sm:text-base leading-relaxed">
              Don’t let that road crater or water leak linger. Take a quick photo, tag your street, and track resolution step-by-step.
            </p>

            <div className="pt-3 flex flex-wrap gap-3">
              <Button
                variant="secondary"
                size="lg"
                onClick={handleReportClick}
                className="bg-white text-forest-900 hover:bg-forest-50 font-bold shadow-elevated"
                leftIcon={<PlusCircle className="w-5 h-5 text-forest-700" />}
              >
                Report an Issue Now
              </Button>
              <Link to="/map">
                <Button
                  variant="ghost"
                  size="lg"
                  className="text-white hover:bg-forest-800/80 border border-forest-600 font-semibold"
                  leftIcon={<MapPin className="w-5 h-5 text-forest-300" />}
                >
                  View City Map
                </Button>
              </Link>
            </div>
          </div>

          {/* Decorative background shape */}
          <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-96 h-96 rounded-full bg-forest-600/10 blur-3xl pointer-events-none" />
        </div>
      </section>

    </div>
  );
};
