import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  ClipboardList, 
  AlertTriangle, 
  CheckCircle2, 
  Users, 
  BarChart3, 
  Clock, 
  ArrowRight,
  TrendingUp,
  AlertCircle,
  ShieldAlert,
  Calendar,
  Activity,
  History,
  FolderTree,
  Building2,
  RefreshCw
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  AreaChart, 
  Area,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { IssueService } from '../../services/issues.service';
import { Complaint, AuditLog, CategoryStat, Department } from '../../types';
import { Card, CardTitle } from '../../components/common/Card';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { formatDate } from '../../lib/utils';

export const AdminDashboard: React.FC = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [allComplaints, allLogs, allDepts] = await Promise.all([
        IssueService.getComplaints(),
        IssueService.getAuditLogs(),
        IssueService.getDepartments(),
      ]);
      setComplaints(allComplaints);
      setAuditLogs(allLogs);
      setDepartments(allDepts);
    } catch (err) {
      console.error('Failed to load admin metrics', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const total = complaints.length;
  const awaitingReview = complaints.filter(
    (c) => c.status === 'reported' || c.status === 'under_review' || c.status === 'pending'
  ).length;
  const inProgress = complaints.filter(
    (c) => c.status === 'in_progress' || c.status === 'assigned'
  ).length;
  const resolved = complaints.filter((c) => c.status === 'resolved').length;
  const rejected = complaints.filter((c) => c.status === 'rejected').length;
  const overdueComplaints = complaints.filter((c) => IssueService.isComplaintOverdue(c));
  const overdueCount = overdueComplaints.length;
  const resolutionRate = total > 0 ? ((resolved / total) * 100).toFixed(1) : '0.0';
  const urgentQueue = complaints.filter((c) => c.priority === 'urgent' && c.status !== 'resolved');

  // Department-wise complaint distribution
  const departmentStats = departments.map((dept) => {
    const deptComplaints = complaints.filter(
      (c) => c.assigned_department === dept.name || dept.categories.includes(c.category)
    );
    const deptTotal = deptComplaints.length;
    const deptResolved = deptComplaints.filter((c) => c.status === 'resolved').length;
    const deptInProgress = deptComplaints.filter((c) => c.status === 'in_progress' || c.status === 'assigned').length;
    const deptPending = deptComplaints.filter((c) => c.status === 'reported' || c.status === 'under_review' || c.status === 'pending').length;
    const deptOverdue = deptComplaints.filter((c) => IssueService.isComplaintOverdue(c)).length;
    const deptRate = deptTotal > 0 ? Math.round((deptResolved / deptTotal) * 100) : 100;
    return {
      id: dept.id,
      name: dept.name,
      code: dept.code,
      head: dept.head_of_department,
      total: deptTotal,
      resolved: deptResolved,
      inProgress: deptInProgress,
      pending: deptPending,
      overdue: deptOverdue,
      rate: deptRate,
    };
  });

  const deptChartData = departmentStats.map((d) => ({
    name: d.code,
    fullName: d.name,
    total: d.total,
    resolved: d.resolved,
    inProgress: d.inProgress,
    pending: d.pending,
  }));

  // Category chart data
  const categoryCounts: Record<string, { total: number; resolved: number }> = {};
  complaints.forEach((c) => {
    const key = c.category.split(' ')[0];
    if (!categoryCounts[key]) categoryCounts[key] = { total: 0, resolved: 0 };
    categoryCounts[key].total += 1;
    if (c.status === 'resolved') categoryCounts[key].resolved += 1;
  });

  const categoryChartData = Object.entries(categoryCounts).map(([name, data]) => ({
    name,
    total: data.total,
    resolved: data.resolved,
  }));

  // Ward performance comparison data
  const wardMap: Record<string, { reported: number; resolved: number }> = {};
  complaints.forEach((c) => {
    const wardName = c.location.ward?.split('-')[0].trim() || 'Ward Central';
    if (!wardMap[wardName]) wardMap[wardName] = { reported: 0, resolved: 0 };
    wardMap[wardName].reported += 1;
    if (c.status === 'resolved') wardMap[wardName].resolved += 1;
  });

  const wardChartData = Object.entries(wardMap).map(([ward, counts]) => ({
    ward,
    reported: counts.reported,
    resolved: counts.resolved,
  }));

  // Dynamic complaint trends by weekday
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
    intake: dayStats[day].intake,
    resolved: dayStats[day].resolved,
  }));

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading municipal command center analytics..." />;
  }

  return (
    <div className="space-y-8">
      {/* Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              Command & Triage Center
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-forest-100 text-forest-800 border border-forest-200">
              Central Municipal HQ
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time urban incident dispatch, SLA compliance, cross-departmental coordination, and workforce analytics.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh Data
          </Button>
          <Link to="/admin/complaints">
            <Button variant="primary" size="sm" leftIcon={<ClipboardList className="w-4 h-4" />}>
              Grievance Registry
            </Button>
          </Link>
        </div>
      </div>

      {/* City-Wide KPI Metric Row: 7 Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-3.5">
        {/* Total Complaints */}
        <Card className="p-3.5 sm:p-4 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Grievances</p>
            <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
              <ClipboardList className="w-3.5 h-3.5" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">{total}</h3>
          <p className="text-[10px] text-slate-500 font-medium mt-1">City-wide logged</p>
        </Card>

        {/* New / Pending */}
        <Card className="p-3.5 sm:p-4 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">New / Pending</p>
            <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
              <AlertTriangle className="w-3.5 h-3.5" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">{awaitingReview}</h3>
          <p className="text-[10px] text-amber-700 font-medium mt-1">Awaiting review</p>
        </Card>

        {/* In Progress */}
        <Card className="p-3.5 sm:p-4 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">In Progress</p>
            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">{inProgress}</h3>
          <p className="text-[10px] text-blue-700 font-medium mt-1">Field active</p>
        </Card>

        {/* Resolved */}
        <Card className="p-3.5 sm:p-4 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Resolved</p>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">{resolved}</h3>
          <p className="text-[10px] text-emerald-700 font-medium mt-1">Work closed</p>
        </Card>

        {/* Rejected */}
        <Card className="p-3.5 sm:p-4 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Rejected</p>
            <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
              <AlertCircle className="w-3.5 h-3.5" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">{rejected}</h3>
          <p className="text-[10px] text-slate-500 font-medium mt-1">With reason logged</p>
        </Card>

        {/* Overdue Complaints */}
        <Card className={`p-3.5 sm:p-4 border ${overdueCount > 0 ? 'border-rose-200 bg-rose-50/40' : 'border-slate-200 bg-white'}`}>
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Overdue SLA</p>
            <div className="w-7 h-7 rounded-lg bg-rose-100 flex items-center justify-center text-rose-700">
              <ShieldAlert className="w-3.5 h-3.5" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-rose-700 mt-1.5">{overdueCount}</h3>
          <p className="text-[10px] text-rose-600 font-medium mt-1">Breached deadline</p>
        </Card>

        {/* Resolution Rate */}
        <Card className="p-3.5 sm:p-4 border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-forest-800">Resolution Rate</p>
            <div className="w-7 h-7 rounded-lg bg-forest-50 flex items-center justify-center text-forest-800">
              <Activity className="w-3.5 h-3.5" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-forest-900 mt-1.5">{resolutionRate}%</h3>
          <p className="text-[10px] text-forest-700 font-medium mt-1">City resolution efficiency</p>
        </Card>
      </div>

      {/* Row 2: Intake Trends (Line/Area) & Category Workload (Bar) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        {/* Trends Chart */}
        <div className="lg:col-span-7">
          <Card className="border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <CardTitle className="text-base font-bold text-navy-900">
                  Grievance Intake vs. Resolution Velocity
                </CardTitle>
                <p className="text-xs text-slate-500">Daily intake trend compared against resolved work orders</p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                  <span className="w-3 h-3 rounded-full bg-forest-800 inline-block" /> Intake
                </span>
                <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                  <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block" /> Resolved
                </span>
              </div>
            </div>

            <div className="h-64 sm:h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="intakeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#166534" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#166534" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34d399" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#34d399" stopOpacity={0.0} />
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
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="intake" stroke="#166534" strokeWidth={2.5} fillOpacity={1} fill="url(#intakeGrad)" name="Filed" />
                  <Area type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#resolvedGrad)" name="Resolved" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Category Distribution Bar Chart */}
        <div className="lg:col-span-5">
          <Card className="border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <CardTitle className="text-base font-bold text-navy-900">
                  Category-Wise Volume
                </CardTitle>
                <p className="text-xs text-slate-500">Lodged vs resolved by municipal sector</p>
              </div>
              <Link to="/admin/categories" className="text-xs font-bold text-forest-800 hover:text-forest-900">
                SLA Config →
              </Link>
            </div>

            <div className="h-64 sm:h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="total" name="Total Filed" fill="#166534" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill="#86efac" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>

      {/* Row: Department-wise Complaint Distribution */}
      <Card className="border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-forest-800" />
              <CardTitle className="text-base font-bold text-navy-900">
                Department-wise Complaint Distribution
              </CardTitle>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Comparative grievance volume, resolution throughput, and active field load across municipal divisions.
            </p>
          </div>
          <Link to="/admin/departments">
            <Button variant="outline" size="sm" leftIcon={<Building2 className="w-3.5 h-3.5" />}>
              Manage Departments
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Department Bar Chart */}
          <div className="lg:col-span-6 h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} interval={0} angle={-15} textAnchor="end" />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                  formatter={(val: any, name: any, item: any) => [
                    `${val} grievances`,
                    `${name} (${item.payload.fullName})`,
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="total" name="Total Filed" fill="#176B65" radius={[4, 4, 0, 0]} />
                <Bar dataKey="inProgress" name="Active / In Progress" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#16856F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Department Breakdown Mini-Table */}
          <div className="lg:col-span-6 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px] tracking-wider bg-slate-50/60">
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-2 text-center">Total</th>
                  <th className="py-2.5 px-2 text-center">Active</th>
                  <th className="py-2.5 px-2 text-center">Resolved</th>
                  <th className="py-2.5 px-2 text-center">Overdue</th>
                  <th className="py-2.5 px-3 text-right">Resolution Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {departmentStats.map((dept) => (
                  <tr key={dept.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold text-forest-800 bg-forest-50 px-1.5 py-0.5 rounded border border-forest-200/50">
                          {dept.code}
                        </span>
                        <Link
                          to={`/admin/complaints?department=${encodeURIComponent(dept.name)}`}
                          className="font-medium text-navy-900 hover:text-forest-800 line-clamp-1 text-[11px]"
                          title={dept.name}
                        >
                          {dept.name}
                        </Link>
                      </div>
                    </td>
                    <td className="py-2 px-2 text-center font-bold text-navy-900">{dept.total}</td>
                    <td className="py-2 px-2 text-center font-semibold text-sky-700">{dept.inProgress + dept.pending}</td>
                    <td className="py-2 px-2 text-center font-semibold text-emerald-700">{dept.resolved}</td>
                    <td className="py-2 px-2 text-center font-bold text-rose-600">
                      {dept.overdue > 0 ? dept.overdue : '—'}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-14 bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-forest-600 h-full rounded-full"
                            style={{ width: `${dept.rate}%` }}
                          />
                        </div>
                        <span className="font-bold text-navy-900 text-[11px] w-8">{dept.rate}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      {/* Row 3: Area-wise Chart, Urgent Queue, and Recent Audit Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        {/* Area-wise / Ward-wise Distribution */}
        <div className="lg:col-span-4">
          <Card className="border-slate-200 bg-white p-5 sm:p-6 space-y-4 h-full flex flex-col justify-between">
            <div>
              <div className="pb-3 border-b border-slate-100">
                <h3 className="font-bold text-base text-navy-900">Ward Density Analysis</h3>
                <p className="text-xs text-slate-500">Incident concentration across municipal zones</p>
              </div>
              <div className="h-56 w-full pt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={wardChartData} layout="vertical" margin={{ top: 5, right: 15, left: 15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="ward" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} width={65} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="reported" name="Grievances" fill="#0284c7" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <Link
              to="/map"
              className="text-xs font-bold text-sky-700 hover:text-sky-900 pt-2 block border-t border-slate-100"
            >
              Inspect Ward Map View →
            </Link>
          </Card>
        </div>

        {/* Urgent Escalations Queue */}
        <div className="lg:col-span-4">
          <Card className="border-slate-200 bg-white p-5 sm:p-6 space-y-4 h-full flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <h3 className="font-bold text-sm text-navy-900">Urgent Escalations</h3>
                </div>
                <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                  {urgentQueue.length} Active
                </span>
              </div>

              {urgentQueue.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  No urgent escalations pending triage.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {urgentQueue.slice(0, 3).map((item) => (
                    <div key={item.id} className="p-3 rounded-xl border border-rose-200 bg-rose-50/40 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[11px] font-bold text-rose-900">{item.ticket_number}</span>
                          {item.is_escalated && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-amber-500 text-white animate-pulse">
                              ESCALATED
                            </span>
                          )}
                        </div>
                        <PriorityBadge priority={item.priority} />
                      </div>
                      <h4 className="font-bold text-xs text-navy-900 line-clamp-1">{item.title}</h4>
                      <p className="text-[11px] text-slate-500 truncate">{item.location.address}</p>
                      <div className="pt-1 flex items-center justify-between text-xs">
                        <span className="text-[11px] text-slate-500 truncate">{item.assigned_department || 'Unassigned'}</span>
                        <Link
                          to={`/admin/complaints/${item.id}`}
                          className="font-bold text-forest-800 hover:underline text-[11px] shrink-0"
                        >
                          Dispatch →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Link
              to="/admin/complaints?priority=urgent"
              className="text-xs font-bold text-rose-700 hover:text-rose-900 pt-2 block border-t border-slate-100"
            >
              View Full Urgent Queue →
            </Link>
          </Card>
        </div>

        {/* Live Recent Activity Audit Feed */}
        <div className="lg:col-span-4">
          <Card className="border-slate-200 bg-white p-5 sm:p-6 space-y-4 h-full flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-forest-700" />
                  <h3 className="font-bold text-sm text-navy-900">Recent Operations Log</h3>
                </div>
                <Link to="/admin/audit-logs" className="text-xs font-bold text-forest-800 hover:underline">
                  Full Log →
                </Link>
              </div>

              {auditLogs.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  No administrative operations logged yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {auditLogs.slice(0, 4).map((log) => (
                    <div key={log.id} className="p-2.5 rounded-xl bg-surface-soft border border-slate-100 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-navy-900 text-[11px]">{log.action}</span>
                        <span className="text-[10px] text-slate-400">{formatDate(log.timestamp)}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2">{log.details}</p>
                      <div className="flex items-center justify-between pt-1 text-[10px] text-slate-500">
                        <span>By {log.actor_name} ({log.actor_role})</span>
                        {log.complaint_id && (
                          <Link to={`/admin/complaints/${log.complaint_id}`} className="font-mono text-forest-800 font-bold hover:underline">
                            {log.ticket_number || 'View Ticket'}
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Link
              to="/admin/audit-logs"
              className="text-xs font-bold text-forest-800 hover:text-forest-900 pt-2 block border-t border-slate-100"
            >
              Browse Complete Audit Trail →
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
};
