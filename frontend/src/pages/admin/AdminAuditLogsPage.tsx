import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  History, 
  Search, 
  Filter, 
  Download, 
  User, 
  FileText, 
  Calendar, 
  ArrowLeft,
  ShieldCheck,
  Activity,
  Tag,
  CheckCircle2
} from 'lucide-react';
import { IssueService } from '../../services/issues.service';
import { AuditLog } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Pagination } from '../../components/common/Pagination';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { formatDate } from '../../lib/utils';

export const AdminAuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 10;

  useEffect(() => {
    IssueService.getAuditLogs().then((data) => {
      setLogs(data);
      setIsLoading(false);
    });
  }, []);

  const handleExportCSV = () => {
    const headers = ['Log ID,Timestamp,Action,Details,Actor Name,Actor Role,Ticket Number'];
    const rows = filteredLogs.map((l) => [
      l.id,
      l.timestamp,
      `"${l.action.replace(/"/g, '""')}"`,
      `"${l.details.replace(/"/g, '""')}"`,
      `"${l.actor_name}"`,
      l.actor_role,
      l.ticket_number || '',
    ].join(','));

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `civicfix_audit_trail_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredLogs = logs.filter((log) => {
    const act = log.action.toLowerCase();
    const det = log.details.toLowerCase();
    const key = actionFilter.toLowerCase();
    const matchesAction = actionFilter === 'all' || act.includes(key) || det.includes(key);
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      log.action.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q) ||
      log.actor_name.toLowerCase().includes(q) ||
      (log.ticket_number && log.ticket_number.toLowerCase().includes(q));
    return matchesAction && matchesSearch;
  });

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage) || 1;
  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading municipal audit logs and cryptographic trail..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              Audit Logs & Governance History
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
              Immutable Records
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Chronological audit trail of all grievance updates, workforce dispatches, reclassifications, and internal comments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Export Audit Trail (CSV)
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs pb-1 sm:pb-0">
          {[
            { key: 'all', label: 'All Operations' },
            { key: 'assign', label: 'Assignments & Dispatches' },
            { key: 'status', label: 'Status Overrides' },
            { key: 'category', label: 'Category & SLA Policies' },
            { key: 'department', label: 'Departments' },
            { key: 'account', label: 'Account Changes' },
            { key: 'reject', label: 'Rejections' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                setActionFilter(tab.key);
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl font-semibold capitalize border transition-colors whitespace-nowrap ${
                actionFilter === tab.key
                  ? 'bg-forest-800 text-white border-forest-800 shadow-subtle'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by ticket, actor, or action..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
        </div>
      </div>

      {/* Audit Log Table */}
      <Card className="border-slate-200 bg-white overflow-hidden shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
                <th className="py-3.5 px-4">Timestamp</th>
                <th className="py-3.5 px-4">Action Type</th>
                <th className="py-3.5 px-4">Operation Details</th>
                <th className="py-3.5 px-4">Actor</th>
                <th className="py-3.5 px-4">Related Ticket</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    No audit records matching your search criteria.
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                      {formatDate(log.timestamp)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-navy-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/60 inline-block text-[11px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 max-w-md">
                      <p className="line-clamp-2 leading-relaxed">{log.details}</p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-bold text-navy-900">{log.actor_name}</p>
                      <p className="text-[10px] text-slate-400 capitalize">{log.actor_role}</p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {log.complaint_id ? (
                        <Link
                          to={`/admin/complaints/${log.complaint_id}`}
                          className="font-mono text-forest-800 font-bold hover:underline"
                        >
                          {log.ticket_number || log.complaint_id}
                        </Link>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredLogs.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          itemName="audit records"
        />
      </Card>
    </div>
  );
};
