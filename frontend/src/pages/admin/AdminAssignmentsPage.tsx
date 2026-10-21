import React, { useState, useEffect } from 'react';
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
  Send
} from 'lucide-react';
import { IssueService } from '../../services/issues.service';
import { StaffMember, Complaint } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { MUNICIPAL_DEPARTMENTS } from '../../lib/constants';

export const AdminAssignmentsPage: React.FC = () => {
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [unassignedComplaints, setUnassignedComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  // Add staff modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDepartment, setNewDepartment] = useState(MUNICIPAL_DEPARTMENTS[0]);
  const [newRole, setNewRole] = useState('Field Officer');
  const [isAdding, setIsAdding] = useState(false);

  // Assign task modal state
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [selectedComplaintId, setSelectedComplaintId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [staff, complaints] = await Promise.all([
        IssueService.getStaffMembers(),
        IssueService.getComplaints(),
      ]);
      setStaffList(staff);
      setUnassignedComplaints(
        complaints.filter((c) => !c.assigned_staff_name && c.status !== 'resolved' && c.status !== 'rejected')
      );
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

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

  const handleOpenAssign = (staff: StaffMember) => {
    setSelectedStaff(staff);
    setSelectedComplaintId(unassignedComplaints[0]?.id || '');
    setAssignModalOpen(true);
  };

  const handleConfirmAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaff || !selectedComplaintId) return;
    setIsAssigning(true);
    try {
      await IssueService.assignStaff(
        selectedComplaintId,
        selectedStaff.id,
        selectedStaff.name,
        selectedStaff.department,
        24,
        `Directly dispatched to ${selectedStaff.name} via Workforce Portal`,
        'Elena Rostova'
      );

      // Refresh list
      await loadData();
      setAssignModalOpen(false);
      setSuccessBanner(`Task successfully assigned to ${selectedStaff.name}!`);
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err) {
      console.error(err);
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

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading municipal workforce rosters and live workload capacity..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Workforce & Field Assignments
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Dispatch, monitor live workload distribution, and assess field engineering teams across municipal zones.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setAddModalOpen(true)}
            leftIcon={<UserPlus className="w-4 h-4" />}
          >
            Register Field Staff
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
            {staffList.reduce((acc, s) => acc + s.activeTicketsCount, 0)}
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">Under field execution</p>
        </Card>
        <Card className="p-4 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">Total Completed Fixes</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">
            {staffList.reduce((acc, s) => acc + s.resolvedTicketsCount, 0)}
          </h3>
          <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">Verified resolutions</p>
        </Card>
        <Card className="p-4 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600">Unassigned Backlog</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">{unassignedComplaints.length}</h3>
          <p className="text-[11px] text-amber-700 font-semibold mt-0.5">Awaiting dispatch</p>
        </Card>
      </div>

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
          // Workload capacity calculation: 0-2 low (green), 3-4 optimal (amber), 5+ high load (rose)
          const isHighLoad = staff.activeTicketsCount >= 5;
          const isModerateLoad = staff.activeTicketsCount >= 3 && staff.activeTicketsCount < 5;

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
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      staff.status === 'Available'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-blue-50 text-blue-800 border-blue-200'
                    }`}
                  >
                    {staff.status}
                  </span>
                </div>

                {/* Workload Gauge */}
                <div className="my-4 p-3 rounded-2xl bg-surface-soft border border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-navy-900 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                      <span>Assigned Workload Capacity</span>
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                        isHighLoad
                          ? 'bg-rose-100 text-rose-800'
                          : isModerateLoad
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {staff.activeTicketsCount} Active Tasks
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isHighLoad ? 'bg-rose-600' : isModerateLoad ? 'bg-amber-500' : 'bg-forest-600'
                      }`}
                      style={{ width: `${Math.min(100, (staff.activeTicketsCount / 6) * 100)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                    <span>Lifetime Resolved: <strong className="text-navy-900">{staff.resolvedTicketsCount}</strong></span>
                    <span>{isHighLoad ? 'Heavy queue' : isModerateLoad ? 'Active load' : 'Capacity available'}</span>
                  </div>
                </div>

                {/* Contact info */}
                <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                  <span className="flex items-center gap-1.5 truncate">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {staff.phone}
                  </span>
                  <span className="flex items-center gap-1.5 truncate">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {staff.email}
                  </span>
                </div>
              </div>

              {/* Action */}
              <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">ID: {staff.id}</span>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleOpenAssign(staff)}
                  leftIcon={<Send className="w-3.5 h-3.5" />}
                >
                  Assign Grievance
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Assign Task Modal */}
      {assignModalOpen && selectedStaff && (
        <Modal
          isOpen={assignModalOpen}
          onClose={() => setAssignModalOpen(false)}
          title={`Assign Grievance to ${selectedStaff.name}`}
          description={`Directly allocate an open complaint to ${selectedStaff.department}.`}
          maxWidth="md"
        >
          <form onSubmit={handleConfirmAssign} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-navy-900 mb-1">
                Select Open Complaint
              </label>
              {unassignedComplaints.length === 0 ? (
                <p className="text-slate-500 italic p-3 rounded-xl bg-slate-50 border border-slate-200">
                  No unassigned complaints currently in the triage backlog.
                </p>
              ) : (
                <select
                  value={selectedComplaintId}
                  onChange={(e) => setSelectedComplaintId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-forest-600"
                >
                  {unassignedComplaints.map((c) => (
                    <option key={c.id} value={c.id}>
                      [{c.ticket_number}] {c.title.slice(0, 45)}... ({c.priority.toUpperCase()})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="p-3 rounded-xl bg-forest-50/70 border border-forest-100 space-y-1">
              <p className="font-bold text-forest-900">Assigned Field Officer</p>
              <p className="text-forest-800">
                {selectedStaff.name} • {selectedStaff.role} ({selectedStaff.department})
              </p>
              <p className="text-[11px] text-forest-700">
                Standard 24h SLA deadline will be applied automatically.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" type="button" onClick={() => setAssignModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                isLoading={isAssigning}
                disabled={unassignedComplaints.length === 0}
              >
                Confirm Assignment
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
    </div>
  );
};
