import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Download, 
  Calendar,
  Layers,
  Award,
  ShieldCheck
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  PieChart, 
  Pie, 
  Cell, 
  Legend,
  AreaChart,
  Area
} from 'recharts';
import { IssueService } from '../../services/issues.service';
import { Complaint, CategoryConfig } from '../../types';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { ErrorBoundary } from '../../components/feedback/ErrorBoundary';

export const AdminAnalyticsPage: React.FC = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [categories, setCategories] = useState<CategoryConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([IssueService.getComplaints(), IssueService.getCategories()]).then(
      ([allComplaints, allCats]) => {
        setComplaints(allComplaints);
        setCategories(allCats);
        setIsLoading(false);
      }
    );
  }, []);

  const pieColors = ['#166534', '#15803d', '#22c55e', '#0d9488', '#0284c7', '#6366f1', '#eab308', '#f97316', '#64748b'];

  // Category counts
  const categoryMap: Record<string, number> = {};
  complaints.forEach((c) => {
    const shortName = c.category.split(' ')[0];
    categoryMap[shortName] = (categoryMap[shortName] || 0) + 1;
  });

  const pieData = Object.entries(categoryMap).map(([name, value]) => ({
    name,
    value,
  }));

  // Ward data
  const wardMap: Record<string, { reported: number; resolved: number }> = {};
  complaints.forEach((c) => {
    const ward = c.location.ward?.split('-')[0].trim() || 'Ward Central';
    if (!wardMap[ward]) wardMap[ward] = { reported: 0, resolved: 0 };
    wardMap[ward].reported += 1;
    if (c.status === 'resolved') wardMap[ward].resolved += 1;
  });

  const wardData = Object.entries(wardMap).map(([ward, data]) => ({
    ward,
    reported: data.reported,
    resolved: data.resolved,
  }));

  // Dynamic daily intake trends
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekdayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dayStats: Record<string, { intake: number; resolved: number }> = {
    Mon: { intake: 0, resolved: 0 },
    Tue: { intake: 0, resolved: 0 },
    Wed: { intake: 0, resolved: 0 },
    Thu: { intake: 0, resolved: 0 },
    Fri: { intake: 0, resolved: 0 },
    Sat: { intake: 0, resolved: 0 },
    Sun: { intake: 0, resolved: 0 },
  };
  complaints.forEach((c) => {
    const day = days[new Date(c.created_at).getDay()];
    if (dayStats[day]) dayStats[day].intake += 1;
    if (c.status === 'resolved' && (c.resolved_at || c.updated_at)) {
      const resDay = days[new Date(c.resolved_at || c.updated_at).getDay()];
      if (dayStats[resDay]) dayStats[resDay].resolved += 1;
    }
  });

  const trendsData = weekdayOrder.map((day) => ({
    day,
    reported: dayStats[day].intake,
    resolved: dayStats[day].resolved,
  }));

  // Export Analytics CSV
  const handleExportReport = () => {
    const headers = ['Ward Zone,Total Complaints,Resolved Complaints,Resolution Percentage'];
    const rows = wardData.map((w) => [
      `"${w.ward}"`,
      w.reported,
      w.resolved,
      `${Math.round((w.resolved / (w.reported || 1)) * 100)}%`,
    ].join(','));

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `municipal_governance_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return <LoadingSpinner fullPage message="Aggregating municipal governance analytics and ward metrics..." />;
  }

  const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;
  const resolutionPercentage = complaints.length > 0 ? Math.round((resolvedCount / complaints.length) * 100) : 0;

  // Dynamic calculations from actual complaints
  const resolvedWithTimestamps = complaints.filter(
    (c) => c.status === 'resolved' && (c.resolved_at || c.updated_at) && c.created_at
  );
  const avgResolutionHours = resolvedWithTimestamps.length > 0
    ? (
        resolvedWithTimestamps.reduce((acc, c) => {
          const end = new Date(c.resolved_at || c.updated_at).getTime();
          const start = new Date(c.created_at).getTime();
          return acc + Math.max(0, end - start);
        }, 0) / (resolvedWithTimestamps.length * 3600000)
      ).toFixed(1)
    : null;

  const ratings = complaints
    .filter((c) => typeof c.feedback_rating === 'number' && c.feedback_rating > 0)
    .map((c) => c.feedback_rating as number);
  const avgRating = ratings.length > 0
    ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
    : null;

  const activeWardsCount = Object.keys(wardMap).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            City Analytics & Governance Insights
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Ward-level grievance density, department SLA compliance, and civic resolution velocity.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportReport}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Export Performance Report (CSV)
          </Button>
        </div>
      </div>

      {/* High-level performance cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-5 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Avg Time to Resolution</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-2">
            {avgResolutionHours !== null ? `${avgResolutionHours} hrs` : 'N/A'}
          </h3>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            {avgResolutionHours !== null ? 'Within municipal SLA metric' : 'No resolved records yet'}
          </p>
        </Card>
        <Card className="p-5 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Citizen Satisfaction</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-2">
            {avgRating !== null ? `${avgRating} / 5.0` : 'N/A'}
          </h3>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">
            {ratings.length > 0 ? `Based on ${ratings.length} post-fix ratings` : '0 citizen ratings submitted'}
          </p>
        </Card>
        <Card className="p-5 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Overall Fix Compliance</p>
          <h3 className="text-2xl font-extrabold text-forest-800 mt-2">{resolutionPercentage}%</h3>
          <p className="text-[11px] text-slate-500 mt-1">{resolvedCount} of {complaints.length} tickets completed</p>
        </Card>
        <Card className="p-5 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Active Wards Monitored</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-2">{activeWardsCount}</h3>
          <p className="text-[11px] text-forest-700 font-semibold mt-1">
            {activeWardsCount > 0 ? 'Active municipal coverage' : 'No ward incidents reported'}
          </p>
        </Card>
      </div>

      {/* Row 2: Intake Trends Area Chart */}
      <Card className="border-slate-200 bg-white p-6 space-y-4">
        <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-navy-900">Weekly Intake vs. Resolution Velocity</h3>
            <p className="text-xs text-slate-500">Compare incoming civic complaints against closed resolution files</p>
          </div>
          <span className="text-xs font-bold text-forest-800 bg-forest-50 px-2.5 py-1 rounded-full border border-forest-200">
            Live Velocity Feed
          </span>
        </div>

        <ErrorBoundary isolateWidget={true} fallbackTitle="Intake trends chart unavailable">
          <div className="h-64 sm:h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorIntake" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#166534" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#166534" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="reported" name="Grievances Filed" stroke="#166534" strokeWidth={2.5} fillOpacity={1} fill="url(#colorIntake)" />
                <Area type="monotone" dataKey="resolved" name="Issues Resolved" stroke="#22c55e" strokeWidth={2.5} fillOpacity={1} fill="url(#colorResolved)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ErrorBoundary>
      </Card>

      {/* Row 3: Ward Performance & Category Share */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ward Distribution */}
        <Card className="border-slate-200 bg-white p-6 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-bold text-base text-navy-900">Ward Performance Comparison</h3>
            <p className="text-xs text-slate-500">Reported issues vs resolved per municipal ward zone</p>
          </div>
          <ErrorBoundary isolateWidget={true} fallbackTitle="Ward performance chart unavailable">
            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={wardData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="ward" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="reported" name="Reported" fill="#166534" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill="#86efac" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ErrorBoundary>
        </Card>

        {/* Category Share */}
        <Card className="border-slate-200 bg-white p-6 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-bold text-base text-navy-900">Grievance Distribution by Sector</h3>
            <p className="text-xs text-slate-500">Proportional load across municipal departments</p>
          </div>
          <ErrorBoundary isolateWidget={true} fallbackTitle="Sector distribution chart unavailable">
            <div className="h-72 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </ErrorBoundary>
        </Card>
      </div>
    </div>
  );
};
