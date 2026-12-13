import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, 
  Building2, 
  CheckCircle2, 
  Clock, 
  Phone, 
  Mail, 
  Plus, 
  Search, 
  UserPlus, 
  Briefcase,
  AlertCircle,
  HardHat,
  Send,
  History,
  Calendar,
  RotateCcw,
  ArrowRight,
  ShieldAlert,
  Tag,
  ExternalLink
} from 'lucide-react';
import { IssueService } from '../../services/issues.service';
import { useAuth } from '../../context/AuthContext';
import { StaffMember, StaffInvitation, Complaint, AuditLog } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { formatDate } from '../../lib/utils';
import { MUNICIPAL_DEPARTMENTS } from '../../lib/constants';

export const AdminAssignmentsPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'roster' | 'invitations' | 'reassign' | 'history'>('roster');
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [invitations, setInvitations] = useState<StaffInvitation[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  // Staff Invitation modal state
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteDepartment, setInviteDepartment] = useState(MUNICIPAL_DEPARTMENTS[0]);
  const [inviteRole, setInviteRole] = useState<'staff' | 'admin'>('staff');
  const [isInviting, setIsInviting] = useState(false);

  // Add staff modal state (direct registration fallback)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDepartment, setNewDepartment] = useState(MUNICIPAL_DEPARTMENTS[0]);
  const [newRole, setNewRole] = useState('Field Officer');
  const [isAdding, setIsAdding] = useState(false);

  // Dispatch / Reassign modal state
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [targetComplaint, setTargetComplaint] = useState<Complaint | null>(null);
  const [selectedDept, setSelectedDept] = useState(MUNICIPAL_DEPARTMENTS[0]);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [deadlinePreset, setDeadlinePreset] = useState<number>(24);
  const [customDeadline, setCustomDeadline] = useState('');
  const [dispatchNote, setDispatchNote] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);
  const [preselectedStaffMode, setPreselectedStaffMode] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const isOfficerSuspended = (s: StaffMember) =>
    s.account_status === 'suspended' || s.status === 'Suspended' || (s.status as string) === 'suspended';

  const toLocalDateTimeInput = (date: Date) => {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [staff, allComplaints, logs, invites] = await Promise.all([
        IssueService.getStaffMembers(),
        IssueService.getComplaints(),
        IssueService.getAuditLogs(),
        IssueService.getStaffInvitations(),
      ]);
      setStaffList(staff);
      setComplaints(allComplaints);
      setAuditLogs(logs);
      setInvitations(invites);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !inviteName.trim()) return;
    setIsInviting(true);
    try {
      const created = await IssueService.inviteStaffMember({
        email: inviteEmail.trim(),
        full_name: inviteName.trim(),
        department: inviteDepartment,
        role: inviteRole,
      });

      await loadData();
      setInviteModalOpen(false);
      setInviteEmail('');
      setInviteName('');
      setSuccessBanner(`Invitation generated and sent to ${created.full_name} (${created.email})! Token: ${created.invitation_token || 'Hashed & Dispatched'}`);
      setTimeout(() => setSuccessBanner(null), 5000);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Failed to send invitation');
    } finally {
      setIsInviting(false);
    }
  };

  const handleResendInvite = async (id: string) => {
    try {
      const resent = await IssueService.resendStaffInvitation(id);
      await loadData();
      setSuccessBanner(`Invitation token renewed for ${resent.email} (valid for 7 days).`);
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Failed to resend invitation');
    }
  };

  const handleRevokeInvite = async (id: string) => {
    if (!window.confirm('Are you sure you want to revoke this invitation token?')) return;
    try {
      await IssueService.revokeStaffInvitation(id);
      await loadData();
      setSuccessBanner('Invitation successfully revoked.');
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Failed to revoke invitation');
    }
  };

  const handleToggleStaffStatus = async (staffId: string, currentStatus?: string) => {
    const nextStatus = currentStatus === 'suspended' || currentStatus === 'Suspended' ? 'active' : 'suspended';
    try {
      await IssueService.updateStaffStatus(staffId, nextStatus);
      await loadData();
      setSuccessBanner(`Officer status updated to ${nextStatus}.`);
      setTimeout(() => setSuccessBanner(null), 3500);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Failed to update staff status');
    }
  };

  const activeAssignableComplaints = complaints.filter(
    (c) => c.status !== 'resolved' && c.status !== 'rejected'
  );

  const unassignedComplaints = activeAssignableComplaints.filter(
    (c) => !c.assigned_staff_name
  );

  const assignedActiveComplaints = activeAssignableComplaints.filter(
    (c) => Boolean(c.assigned_staff_name)
  );

  // Filter audit logs for assignment & dispatch history
  const assignmentHistory = auditLogs.filter(
    (l) =>
      l.action.toLowerCase().includes('assign') ||
      l.action.toLowerCase().includes('reassign') ||
      l.action.toLowerCase().includes('dispatch') ||
      l.action.toLowerCase().includes('triage')
  );

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    setIsAdding(true);
    try {
      const created = await IssueService.addStaffMember({
        id: `staff-${Date.now()}`,
        name: newName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim() || '+91 98000 00000',
        department: newDepartment,
        role: newRole,
        avatar_url: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80`,
        status: 'Available',
      });

      setStaffList((prev) => [...prev, created]);
      setAddModalOpen(false);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setSuccessBanner(`Staff member ${created.name} registered successfully!`);
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAdding(false);
    }
  };

  const handleOpenAssignModal = (complaint?: Complaint, staff?: StaffMember) => {
    setDispatchError(null);
    const comp = complaint || unassignedComplaints[0] || activeAssignableComplaints[0] || null;
    setTargetComplaint(comp);

    if (staff) {
      setPreselectedStaffMode(true);
      setSelectedDept(staff.department || MUNICIPAL_DEPARTMENTS[0]);
      setSelectedStaffId(isOfficerSuspended(staff) ? '' : staff.id);
    } else {
      setPreselectedStaffMode(false);
      if (comp?.assigned_department) {
        setSelectedDept(comp.assigned_department);
        const currentAssigned = comp.assigned_staff_id
          ? staffList.find((s) => s.id === comp.assigned_staff_id && !isOfficerSuspended(s))
          : undefined;
        const matchStaff =
          currentAssigned ||
          staffList.find((s) => s.department === comp.assigned_department && !isOfficerSuspended(s));
        setSelectedStaffId(matchStaff?.id || '');
      } else {
        const defaultDept = MUNICIPAL_DEPARTMENTS[0];
        setSelectedDept(defaultDept);
        const matchStaff = staffList.find((s) => s.department === defaultDept && !isOfficerSuspended(s));
        setSelectedStaffId(matchStaff?.id || staffList.find((s) => !isOfficerSuspended(s))?.id || '');
      }
    }

    setDeadlinePreset(24);
    setCustomDeadline(toLocalDateTimeInput(new Date(Date.now() + 24 * 3600 * 1000)));
    setDispatchNote('');
    setDispatchModalOpen(true);
  };

  const handleApplyPreset = (hours: number) => {
    setDeadlinePreset(hours);
    setCustomDeadline(toLocalDateTimeInput(new Date(Date.now() + hours * 3600 * 1000)));
  };

  const handleConfirmDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setDispatchError(null);

    if (!targetComplaint) {
      setDispatchError('Please select an active grievance to assign.');
      return;
    }

    if (targetComplaint.status === 'resolved' || targetComplaint.status === 'rejected') {
      setDispatchError(`Cannot assign grievance #${targetComplaint.ticket_number} because it is already ${targetComplaint.status}.`);
      return;
    }

    if (!selectedStaffId) {
      setDispatchError('Please select a field staff officer to assign.');
      return;
    }

    const chosenStaff = staffList.find((s) => s.id === selectedStaffId);
    if (!chosenStaff) {
      setDispatchError('Selected staff officer could not be found. Please refresh and try again.');
      return;
    }

    if (isOfficerSuspended(chosenStaff)) {
      setDispatchError(`Cannot assign tickets to suspended officer ${chosenStaff.name}.`);
      return;
    }

    let targetIso: string | undefined;
    if (customDeadline) {
      const parsed = new Date(customDeadline);
      if (Number.isNaN(parsed.getTime())) {
        setDispatchError('Please enter a valid target completion deadline.');
        return;
      }
      targetIso = parsed.toISOString();
    }

    setIsAssigning(true);

    try {
      const isReassignment = !!targetComplaint.assigned_staff_name;
      const effectiveHours = targetIso
        ? Math.max(1, Math.round((new Date(targetIso).getTime() - Date.now()) / 3600000))
        : deadlinePreset || 24;
      const adminName = user?.name || 'Elena Rostova';

      await IssueService.assignStaff(
        targetComplaint.id,
        chosenStaff.id,
        chosenStaff.name,
        selectedDept || chosenStaff.department,
        effectiveHours,
        dispatchNote || (isReassignment ? `Reassigned to ${chosenStaff.name}` : `Dispatched to ${chosenStaff.name}`),
        adminName,
        targetIso
      );

      await loadData();
      setDispatchModalOpen(false);
      setDispatchError(null);
      setSuccessBanner(
        isReassignment
          ? `Grievance #${targetComplaint.ticket_number} successfully reassigned to ${chosenStaff.name}!`
          : `Grievance #${targetComplaint.ticket_number} dispatched to ${chosenStaff.name}!`
      );
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err: any) {
      console.error('Failed to dispatch grievance:', err);
      setDispatchError(err?.message || 'Failed to complete grievance assignment. Please try again.');
    } finally {
      setIsAssigning(false);
    }
  };

  const filteredStaff = staffList.filter((s) => {
    const matchesDept = departmentFilter === 'all' || s.department === departmentFilter;
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.role.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q);
    return matchesDept && matchesSearch;
  });

  const staffInSelectedDept = staffList.filter((s) => s.department === selectedDept);

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading municipal workforce rosters, assignment queues, and dispatch logs..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              Workforce & Grievance Dispatch
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-forest-100 text-forest-800 border border-forest-200">
              Operational Triage
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Assign complaints to departments, allocate field officers, manage reassignments, set SLA deadlines, and audit dispatch trails.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleOpenAssignModal()}
            leftIcon={<Send className="w-3.5 h-3.5" />}
          >
            Dispatch Grievance
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setInviteModalOpen(true)}
            leftIcon={<Mail className="w-3.5 h-3.5" />}
          >
            Invite Staff
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setAddModalOpen(true)}
            leftIcon={<UserPlus className="w-4 h-4" />}
          >
            Register Officer
          </Button>
        </div>
      </div>

      {successBanner && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Workforce Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Active Field Officers</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">{staffList.length}</h3>
          <p className="text-[11px] text-forest-700 font-semibold mt-0.5">Across all 7 departments</p>
        </Card>
        <Card className="p-4 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Active Work Orders</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">
            {assignedActiveComplaints.length}
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">Under field execution</p>
        </Card>
        <Card className="p-4 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600">Unassigned Backlog</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">{unassignedComplaints.length}</h3>
          <p className="text-[11px] text-amber-700 font-semibold mt-0.5">Awaiting first dispatch</p>
        </Card>
        <Card className="p-4 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-purple-600">Total Dispatch Audits</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">{assignmentHistory.length}</h3>
          <p className="text-[11px] text-purple-700 font-semibold mt-0.5">Assignment history events</p>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 text-xs">
        <button
          onClick={() => setActiveTab('roster')}
          className={`pb-3 px-3 font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'roster'
              ? 'border-forest-800 text-forest-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Staff Directory & Workloads ({staffList.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('invitations')}
          className={`pb-3 px-3 font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'invitations'
              ? 'border-forest-800 text-forest-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Mail className="w-4 h-4" />
          <span>Staff Invitations ({invitations.filter((i) => i.status === 'pending').length} pending)</span>
        </button>
        <button
          onClick={() => setActiveTab('reassign')}
          className={`pb-3 px-3 font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'reassign'
              ? 'border-forest-800 text-forest-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reassign Active Complaints ({assignedActiveComplaints.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`pb-3 px-3 font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'history'
              ? 'border-forest-800 text-forest-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Assignment History ({assignmentHistory.length})</span>
        </button>
      </div>

      {/* TAB 1: Staff Directory & Workload Dispatch */}
      {activeTab === 'roster' && (
        <div className="space-y-4">
          {/* Filter and Search */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search officer by name, role, dept..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            </div>

            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
            >
              <option value="all">All Departments ({staffList.length})</option>
              {MUNICIPAL_DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Staff Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredStaff.map((staff) => {
              const activeCount = complaints.filter(
                (c) =>
                  (c.assigned_staff_id === staff.id ||
                    (staff.id === 'staff-01' && c.assigned_staff_id === 'user-staff-01') ||
                    (staff.id === 'staff-02' && c.assigned_staff_id === 'user-staff-02') ||
                    c.assigned_staff_name === staff.name) &&
                  c.status !== 'resolved' &&
                  c.status !== 'rejected'
              ).length;
              const isHighLoad = activeCount >= 4;
              const isAvailable = staff.status === 'Available';

              return (
                <Card key={staff.id} hoverEffect className="p-6 border-slate-200 bg-white flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <img
                          src={staff.avatar_url}
                          alt={staff.name}
                          className="w-12 h-12 rounded-2xl object-cover border border-slate-200"
                        />
                        <div>
                          <h3 className="font-bold text-base text-navy-900">{staff.name}</h3>
                          <p className="text-xs text-forest-800 font-semibold">{staff.role}</p>
                          <p className="text-[11px] text-slate-500">{staff.department}</p>
                        </div>
                      </div>
                      {staff.account_status === 'suspended' || staff.status === 'Suspended' ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-rose-50 text-rose-800 border-rose-200">
                          Suspended
                        </span>
                      ) : (
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            isAvailable
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-blue-50 text-blue-800 border-blue-200'
                          }`}
                        >
                          {staff.status}
                        </span>
                      )}
                    </div>

                    {/* Workload Gauge */}
                    <div className="my-4 p-3 rounded-2xl bg-surface-soft border border-slate-100 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-navy-900 flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                          <span>Assigned Workload</span>
                        </span>
                        <span
                          className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                            isHighLoad
                              ? 'bg-rose-100 text-rose-800'
                              : activeCount >= 2
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {activeCount} Active Issues
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isHighLoad ? 'bg-rose-500' : activeCount >= 2 ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(activeCount * 25, 100)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                        <span>Capacity: 4 max</span>
                        <span>{staff.resolvedTicketsCount || 20}+ resolved total</span>
                      </div>
                    </div>

                    {/* Contact Channels */}
                    <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                      <p className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{staff.email}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{staff.phone}</span>
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleStaffStatus(staff.id, staff.account_status || (staff.status === 'Suspended' ? 'suspended' : 'active'))}
                      className={`text-[11px] font-semibold underline transition-colors ${
                        staff.account_status === 'suspended' || staff.status === 'Suspended'
                          ? 'text-emerald-700 hover:text-emerald-800'
                          : 'text-rose-600 hover:text-rose-700'
                      }`}
                    >
                      {staff.account_status === 'suspended' || staff.status === 'Suspended' ? 'Reinstate Officer' : 'Suspend Officer'}
                    </button>
                    {staff.account_status === 'suspended' || staff.status === 'Suspended' ? (
                      <span className="text-[11px] text-slate-400 italic">Barred from dispatch</span>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleOpenAssignModal(undefined, staff)}
                        leftIcon={<Send className="w-3.5 h-3.5" />}
                      >
                        Assign Grievance
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: Staff Invitations & Access */}
      {activeTab === 'invitations' && (
        <Card className="border-slate-200 bg-white overflow-hidden shadow-card">
          <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm text-navy-900">Municipal Staff Invitations</h3>
              <p className="text-xs text-slate-500">
                Authorized invitations for field engineers and departmental administrators with cryptographic 7-day tokens.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setInviteModalOpen(true)}
              leftIcon={<Mail className="w-3.5 h-3.5" />}
            >
              Issue New Invitation
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider bg-slate-50/80">
                  <th className="py-3 px-4">Invitee Name & Email</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Issued Date</th>
                  <th className="py-3 px-4">Expires</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invitations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No staff invitations issued yet. Click "Issue New Invitation" to invite personnel.
                    </td>
                  </tr>
                ) : (
                  invitations.map((inv) => {
                    const isPending = inv.status === 'pending';
                    const isExpired = inv.status === 'expired';
                    const isRevoked = inv.status === 'revoked';

                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-navy-900">{inv.full_name}</p>
                          <p className="text-[11px] text-slate-500">{inv.email}</p>
                          {inv.invitation_token && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-mono">
                              Dev Token: {inv.invitation_token.slice(0, 10)}...
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-navy-900">
                          {inv.department}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="capitalize font-semibold text-slate-700">{inv.role}</span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {formatDate(inv.created_at)}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {formatDate(inv.expires_at)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                              isPending
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : isExpired
                                ? 'bg-slate-100 text-slate-600 border-slate-200'
                                : isRevoked
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isPending && (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleResendInvite(inv.id)}
                                >
                                  Resend
                                </Button>
                                <button
                                  type="button"
                                  onClick={() => handleRevokeInvite(inv.id)}
                                  className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold underline px-2 py-1"
                                >
                                  Revoke
                                </button>
                              </>
                            )}
                            {isExpired && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleResendInvite(inv.id)}
                              >
                                Renew Token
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
        </Card>
      )}

      {/* TAB 2: Reassign Active Complaints */}
      {activeTab === 'reassign' && (
        <Card className="border-slate-200 bg-white overflow-hidden shadow-card">
          <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-sm text-navy-900">Active Field Assignments</h3>
              <p className="text-xs text-slate-500">
                Reassign complaints to different staff members or departments when workload or field conditions require transfer.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider bg-slate-50/80">
                  <th className="py-3 px-4">Ticket & Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Current Department</th>
                  <th className="py-3 px-4">Assigned Officer</th>
                  <th className="py-3 px-4">Target SLA Deadline</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignedActiveComplaints.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No complaints currently assigned to active field officers.
                    </td>
                  </tr>
                ) : (
                  assignedActiveComplaints.map((c) => {
                    const isOverdue = IssueService.isComplaintOverdue(c);

                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <Link
                            to={`/admin/complaints/${c.id}`}
                            className="font-mono font-bold text-forest-800 hover:underline block"
                          >
                            {c.ticket_number}
                          </Link>
                          <p className="font-bold text-navy-900 line-clamp-1">{c.title}</p>
                          <p className="text-[11px] text-slate-500">{c.location.address}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <CategoryBadge category={c.category} />
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-navy-900">{c.assigned_department || '—'}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 text-slate-800 font-semibold text-[11px]">
                            <HardHat className="w-3.5 h-3.5 text-forest-800" />
                            {c.assigned_staff_name}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {c.target_resolution_date ? (
                            <div className="space-y-0.5">
                              <span
                                className={`text-[11px] font-bold ${
                                  isOverdue ? 'text-rose-700' : 'text-slate-700'
                                }`}
                              >
                                {formatDate(c.target_resolution_date)}
                              </span>
                              {isOverdue && (
                                <span className="block text-[10px] text-rose-600 font-semibold">
                                  SLA Breached
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">No deadline set</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenAssignModal(c)}
                            leftIcon={<RotateCcw className="w-3 h-3 text-forest-800" />}
                          >
                            Reassign
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 3: Assignment & Dispatch History */}
      {activeTab === 'history' && (
        <Card className="border-slate-200 bg-white overflow-hidden shadow-card">
          <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-sm text-navy-900">Dispatch Audit History</h3>
              <p className="text-xs text-slate-500">
                Cryptographic audit trail tracking all municipal dispatches, personnel assignments, and deadline recalibrations.
              </p>
            </div>
            <Link to="/admin/audit-logs">
              <Button variant="ghost" size="sm" className="text-xs font-bold text-forest-800">
                View Full Audit Log →
              </Button>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider bg-slate-50/80">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Operation</th>
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Dispatch Action & Details</th>
                  <th className="py-3 px-4">Authorizing Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignmentHistory.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No assignment history logged yet.
                    </td>
                  </tr>
                ) : (
                  assignmentHistory.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {formatDate(log.timestamp)}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-navy-900">
                        {log.action}
                      </td>
                      <td className="py-3.5 px-4">
                        {log.complaint_id ? (
                          <Link
                            to={`/admin/complaints/${log.complaint_id}`}
                            className="font-mono font-bold text-forest-800 hover:underline flex items-center gap-1"
                          >
                            <span>{log.ticket_number || 'View Grievance'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 leading-relaxed max-w-md">
                        {log.details}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <span className="font-semibold text-navy-900">{log.actor_name}</span>
                        <span className="block text-[10px] text-slate-400 capitalize">{log.actor_role}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Dispatch / Reassign Complaint Modal */}
      {dispatchModalOpen && (
        <Modal
          isOpen={dispatchModalOpen}
          onClose={() => setDispatchModalOpen(false)}
          title={targetComplaint?.assigned_staff_name ? 'Reassign Field Personnel' : 'Dispatch Grievance to Workforce'}
          description="Allocate the grievance to an appropriate department and field engineering officer with a mandated target deadline."
          maxWidth="lg"
        >
          <form onSubmit={handleConfirmDispatch} className="space-y-4 text-xs">
            {dispatchError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{dispatchError}</span>
              </div>
            )}

            {/* Target Complaint Selector */}
            <div>
              <label className="block font-bold text-navy-900 mb-1">Select Grievance</label>
              <select
                value={targetComplaint?.id || ''}
                onChange={(e) => {
                  setDispatchError(null);
                  const comp = activeAssignableComplaints.find((c) => c.id === e.target.value) || null;
                  setTargetComplaint(comp);
                  if (comp && !preselectedStaffMode && comp.assigned_department) {
                    setSelectedDept(comp.assigned_department);
                    const currentOfficer = staffList.find((s) => s.id === selectedStaffId);
                    if (!currentOfficer || currentOfficer.department !== comp.assigned_department || isOfficerSuspended(currentOfficer)) {
                      const firstInDept = staffList.find(
                        (s) => s.department === comp.assigned_department && !isOfficerSuspended(s)
                      );
                      setSelectedStaffId(firstInDept?.id || '');
                    }
                  }
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-forest-600"
                required
              >
                {activeAssignableComplaints.length === 0 ? (
                  <option value="">-- No Active Complaints Available --</option>
                ) : (
                  <>
                    <option value="" disabled>
                      -- Select Grievance --
                    </option>
                    {activeAssignableComplaints.map((c) => (
                      <option key={c.id} value={c.id}>
                        [{c.ticket_number}] {c.title.slice(0, 45)}... ({c.category})
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>

            {/* Department Selection */}
            <div>
              <label className="block font-bold text-navy-900 mb-1">Target Municipal Department</label>
              <select
                value={selectedDept}
                onChange={(e) => {
                  setDispatchError(null);
                  const nextDept = e.target.value;
                  setSelectedDept(nextDept);
                  const currentOfficer = staffList.find((s) => s.id === selectedStaffId);
                  if (!currentOfficer || currentOfficer.department !== nextDept || isOfficerSuspended(currentOfficer)) {
                    const firstInDept = staffList.find(
                      (s) => s.department === nextDept && !isOfficerSuspended(s)
                    );
                    setSelectedStaffId(firstInDept?.id || '');
                  }
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-forest-600"
              >
                {MUNICIPAL_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
                {selectedDept && !MUNICIPAL_DEPARTMENTS.includes(selectedDept) && (
                  <option value={selectedDept}>{selectedDept}</option>
                )}
              </select>
            </div>

            {/* Staff Officer Selection */}
            <div>
              <label className="block font-bold text-navy-900 mb-1">Assign to Individual Staff Officer</label>
              {staffInSelectedDept.length === 0 ? (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                  No registered staff officers in this department. Register an officer or pick from all departments:
                  <select
                    value={selectedStaffId}
                    onChange={(e) => {
                      setDispatchError(null);
                      setSelectedStaffId(e.target.value);
                    }}
                    className="mt-2 w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    required
                  >
                    <option value="">-- Pick Any Available Officer --</option>
                    {staffList.map((s) => {
                      const isSusp = isOfficerSuspended(s);
                      return (
                        <option key={s.id} value={s.id} disabled={isSusp}>
                          {s.name} ({s.department}) - {isSusp ? 'SUSPENDED' : s.role}
                        </option>
                      );
                    })}
                  </select>
                </div>
              ) : (
                <select
                  value={selectedStaffId}
                  onChange={(e) => {
                    setDispatchError(null);
                    setSelectedStaffId(e.target.value);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-forest-600"
                  required
                >
                  <option value="">-- Choose Assigned Officer --</option>
                  {staffInSelectedDept.map((s) => {
                    const isSusp = isOfficerSuspended(s);
                    return (
                      <option key={s.id} value={s.id} disabled={isSusp}>
                        {s.name} ({s.role}) • {isSusp ? 'SUSPENDED - CANNOT ASSIGN' : s.status}
                      </option>
                    );
                  })}
                </select>
              )}
            </div>

            {/* Target Completion Deadline */}
            <div>
              <label className="block font-bold text-navy-900 mb-1">Target Completion Deadline</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {[
                  { hours: 12, label: '12h (Emergency)' },
                  { hours: 24, label: '24h (Standard)' },
                  { hours: 48, label: '48h (Extended)' },
                  { hours: 72, label: '72h (Major Works)' },
                ].map((item) => (
                  <button
                    key={item.hours}
                    type="button"
                    onClick={() => handleApplyPreset(item.hours)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      deadlinePreset === item.hours
                        ? 'bg-forest-800 text-white border-forest-800 shadow-subtle'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <input
                type="datetime-local"
                value={customDeadline}
                onChange={(e) => {
                  setCustomDeadline(e.target.value);
                  setDeadlinePreset(0);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium focus:ring-2 focus:ring-forest-600"
              />
            </div>

            {/* Operational Dispatch Instruction */}
            <div>
              <label className="block font-bold text-navy-900 mb-1">Operational Dispatch Instructions (Optional)</label>
              <textarea
                rows={2}
                value={dispatchNote}
                onChange={(e) => setDispatchNote(e.target.value)}
                placeholder="e.g. Expedite asphalt patch; coordinate with local traffic police for lane closure..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" type="button" onClick={() => setDispatchModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                isLoading={isAssigning}
                disabled={!selectedStaffId || !targetComplaint}
              >
                {targetComplaint?.assigned_staff_name ? 'Confirm Reassignment' : 'Confirm Dispatch'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Staff Modal */}
      {addModalOpen && (
        <Modal
          isOpen={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          title="Register Municipal Field Staff"
          description="Create a new field engineering personnel profile for incident allocation."
          maxWidth="md"
        >
          <form onSubmit={handleCreateStaff} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-navy-900 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Ramesh Chandra"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Government Email</label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="ramesh.pwd@civicfix.gov"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Contact Phone</label>
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98765 12345"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Department</label>
              <select
                value={newDepartment}
                onChange={(e) => setNewDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              >
                {MUNICIPAL_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Designation / Role Title</label>
              <input
                type="text"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                placeholder="e.g. Senior Asphalt Specialist / Grid Engineer"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" type="button" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" isLoading={isAdding}>
                Register Personnel
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Staff Invitation Modal */}
      {inviteModalOpen && (
        <Modal
          isOpen={inviteModalOpen}
          onClose={() => setInviteModalOpen(false)}
          title="Issue Staff Invitation"
          description="Send an invitation with a secure 7-day cryptographic access token."
          maxWidth="md"
        >
          <form onSubmit={handleSendInvite} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-navy-900 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="e.g. Inspector Suresh Sharma"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Government Email</label>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="suresh.pwd@civicfix.gov"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Department</label>
              <select
                value={inviteDepartment}
                onChange={(e) => setInviteDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              >
                {MUNICIPAL_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Administrative Role</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as 'staff' | 'admin')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              >
                <option value="staff">Field Staff Officer</option>
                <option value="admin">Municipal Administrator</option>
              </select>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-600 text-[11px] space-y-1">
              <p className="font-semibold text-navy-900">Security Safeguards Enforced:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>Cryptographic SHA-256 hashed token storage.</li>
                <li>Expires automatically after 7 days.</li>
                <li>Single-use activation; duplicate email checks enforced.</li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" type="button" onClick={() => setInviteModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" isLoading={isInviting}>
                Dispatch Invitation
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
