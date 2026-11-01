import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  PlusCircle, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  MapPin, 
  Bell,
  Sparkles,
  PieChart as PieChartIcon,
  Compass,
  FileText,
  RotateCcw,
  Check,
  Building2,
  ThumbsUp
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { Complaint, ComplaintCategory, NotificationItem } from '../../types';
import { Button } from '../../components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/common/Card';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Skeleton } from '../../components/feedback/Skeleton';
import { EmptyState } from '../../components/feedback/EmptyState';
import { formatDate } from '../../lib/utils';

export const CitizenDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    IssueService.getComplaints().then((data) => {
      const userComplaints = user
        ? data.filter(
            (c) =>
              c.citizen_id === user.id ||
              (c.citizen_email && c.citizen_email.toLowerCase() === user.email.toLowerCase()) ||
              (c.citizen_name && c.citizen_name.toLowerCase() === user.name.toLowerCase()) ||
              (user.id.includes('citizen') && (c.citizen_id.includes('citizen') || c.citizen_id === 'citizen-01'))
          )
        : [];
      setComplaints(userComplaints);
      setIsLoading(false);
    });

    IssueService.getNotifications(user?.id).then((items) => {
      setNotifications(items.slice(0, 4));
    });
  }, [user]);

  const total = complaints.length;
  const pendingUnderReview = complaints.filter(
    (c) => c.status === 'reported' || c.status === 'under_review' || c.status === 'pending'
  ).length;
  const inProgress = complaints.filter(
    (c) => c.status === 'in_progress' || c.status === 'assigned' || c.status === 'reopened'
  ).length;
  const resolved = complaints.filter((c) => c.status === 'resolved').length;

  // Compute category distribution dynamically from complaints
  const categoryCountMap: Record<string, number> = {};
  complaints.forEach((c) => {
    categoryCountMap[c.category] = (categoryCountMap[c.category] || 0) + 1;
  });

  const categoryColors = ['#166534', '#15803d', '#22c55e', '#0d9488', '#0284c7', '#6366f1', '#eab308', '#f97316', '#64748b'];

  const categoryChartData = Object.keys(categoryCountMap).map((cat, idx) => ({
    name: cat.split(' ')[0], // short label
    fullName: cat,
    value: categoryCountMap[cat],
    color: categoryColors[idx % categoryColors.length],
  }));

  const formatTimeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 w-full rounded-3xl" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="lg:col-span-8 h-80 rounded-2xl" />
          <Skeleton className="lg:col-span-4 h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 1. Welcome Header */}
      <div className="rounded-3xl bg-gradient-to-r from-forest-800 via-forest-800 to-forest-900 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-card">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-forest-700/60 text-forest-200 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-forest-300" />
            <span>Citizen Workspace • Ward 24 - Central Zone</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.name || 'Aarav Sharma'}!
          </h1>
          <p className="text-forest-100 text-xs sm:text-sm max-w-xl leading-relaxed">
            Track your logged civic defects, check municipal engineer inspections, and help maintain neighborhood infrastructure.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link to="/citizen/report">
            <Button
              size="lg"
              variant="secondary"
              className="bg-white text-forest-900 hover:bg-forest-50 font-bold shadow-elevated"
              leftIcon={<PlusCircle className="w-5 h-5 text-forest-700" />}
            >
              Report New Issue
            </Button>
          </Link>
          <Link to="/map">
            <Button
              size="lg"
              variant="ghost"
              className="text-white hover:bg-forest-700/80 border border-forest-600 font-semibold text-xs"
              leftIcon={<Compass className="w-4 h-4 text-forest-300" />}
            >
              Explore Map
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. Dynamic Real Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 border-slate-200 bg-white shadow-subtle hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Filed</p>
            <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-2">{total}</h3>
          <p className="text-[11px] text-slate-500 mt-1">Grievances logged by you</p>
        </Card>

        <Card className="p-5 border-slate-200 bg-white shadow-subtle hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Under Review</p>
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-2">{pendingUnderReview}</h3>
          <p className="text-[11px] text-amber-800 font-medium mt-1">Pending triage & dispatch</p>
        </Card>

        <Card className="p-5 border-slate-200 bg-white shadow-subtle hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">In Progress</p>
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-blue-700 mt-2">{inProgress}</h3>
          <p className="text-[11px] text-blue-800 font-medium mt-1">Field engineers on site</p>
        </Card>

        <Card className="p-5 border-slate-200 bg-white shadow-subtle hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Resolved</p>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-2">{resolved}</h3>
          <p className="text-[11px] text-emerald-800 font-medium mt-1">Closed with photo evidence</p>
        </Card>
      </div>

      {/* 3. Category Distribution Chart & Recent Notifications Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Category Distribution Chart */}
        <div className="lg:col-span-7">
          <Card className="border-slate-200 bg-white p-6 space-y-4 shadow-subtle h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <PieChartIcon className="w-4 h-4 text-forest-700" />
                  <h3 className="font-bold text-base text-navy-900">
                    Your Grievances by Category
                  </h3>
                </div>
                <span className="text-xs text-slate-500 font-semibold">
                  {Object.keys(categoryCountMap).length} Active Sectors
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Breakdown of your reported civic infrastructure defects across municipal branches.
              </p>
            </div>

            {categoryChartData.length > 0 ? (
              <div className="h-56 w-full flex items-center justify-center pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {categoryChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                        fontWeight: 'bold',
                      }}
                    />
                    <Legend
                      iconType="circle"
                      wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">
                No category data yet. File a complaint to view distribution.
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Updated automatically from submitted complaints</span>
              <Link to="/citizen/complaints" className="font-bold text-forest-800 hover:underline">
                View My List →
              </Link>
            </div>
          </Card>
        </div>

        {/* Recent Notifications Snapshot */}
        <div className="lg:col-span-5">
          <Card className="border-slate-200 bg-white p-6 space-y-4 shadow-subtle h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-forest-700" />
                  <h3 className="font-bold text-base text-navy-900">Recent Notifications</h3>
                </div>
                <Link
                  to="/citizen/notifications"
                  className="text-xs font-bold text-forest-800 hover:text-forest-900"
                >
                  View All
                </Link>
              </div>
            </div>

            <div className="space-y-3 flex-1 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No notifications yet.
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-3 rounded-2xl border text-xs space-y-1 transition-all ${
                      !notif.read
                        ? 'bg-forest-50/60 border-forest-200 shadow-subtle'
                        : 'bg-surface-soft border-slate-100 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-navy-900">{notif.title}</span>
                      <span className="text-[10px] text-slate-400">{formatTimeAgo(notif.created_at)}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">{notif.message}</p>
                    {notif.complaint_id && (
                      <Link
                        to={`/citizen/complaints/${notif.complaint_id}`}
                        className="inline-block text-[11px] font-bold text-forest-800 hover:underline pt-0.5"
                      >
                        View Status Timeline →
                      </Link>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-400">SMS & In-app alerts enabled</span>
              <Link to="/citizen/notifications" className="text-forest-800 font-bold hover:underline">
                Manage Alerts
              </Link>
            </div>
          </Card>
        </div>

      </div>

      {/* 4. Recent Complaints Responsive Cards / Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-navy-900">Your Recent Complaints</h2>
            <p className="text-xs text-slate-500">Track milestones from initial report to verified site completion.</p>
          </div>
          <Link
            to="/citizen/complaints"
            className="text-xs font-bold text-forest-800 hover:text-forest-900 flex items-center gap-1"
          >
            My Complaints ({complaints.length}) <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {complaints.length === 0 ? (
          <EmptyState
            title="No complaints filed yet"
            description="You haven't submitted any civic issue reports. Spot a defect in your neighborhood to lodge your first complaint."
            actionLabel="Report New Issue"
            onAction={() => navigate('/citizen/report')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {complaints.slice(0, 6).map((c) => (
              <Card key={c.id} hoverEffect className="p-5 border-slate-200 bg-white flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-forest-900 bg-forest-50 px-2 py-0.5 rounded border border-forest-200/50">
                      {c.ticket_number}
                    </span>
                    <StatusBadge status={c.status} />
                  </div>

                  <h3 className="font-bold text-sm text-navy-900 line-clamp-1 hover:text-forest-800 transition-colors">
                    {c.title}
                  </h3>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {c.description}
                  </p>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{c.location.address} ({c.location.ward})</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Logged {formatDate(c.created_at)}</span>
                  <Link
                    to={`/citizen/complaints/${c.id}`}
                    className="font-bold text-forest-800 hover:text-forest-900 flex items-center gap-1"
                  >
                    Track Progress <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
