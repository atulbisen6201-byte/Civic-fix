import React, { useState, useEffect } from 'react';
import { 
  Search, 
  UserCheck, 
  Shield, 
  HardHat, 
  Mail, 
  Phone, 
  UserPlus, 
  Edit2, 
  Ban, 
  CheckCircle2, 
  AlertCircle,
  ShieldCheck
} from 'lucide-react';
import { IssueService } from '../../services/issues.service';
import { User, UserRole, Complaint, DutyStatus } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import { Pagination } from '../../components/common/Pagination';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { formatDate } from '../../lib/utils';
import { MUNICIPAL_DEPARTMENTS } from '../../lib/constants';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 8;

  // Edit user modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('citizen');
  const [editDept, setEditDept] = useState('');
  const [editDutyStatus, setEditDutyStatus] = useState<DutyStatus>('available');
  const [isUpdating, setIsUpdating] = useState(false);

  // Status toggle confirmation modal
  const [toggleStatusModal, setToggleStatusModal] = useState(false);
  const [userToToggle, setUserToToggle] = useState<User | null>(null);
  const [isToggling, setIsToggling] = useState(false);

  // Add user modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('citizen');
  const [newDept, setNewDept] = useState(MUNICIPAL_DEPARTMENTS[0]);
  const [isAdding, setIsAdding] = useState(false);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const [userData, allComplaints] = await Promise.all([
        IssueService.getUsers(),
        IssueService.getComplaints(),
      ]);
      setUsers(userData);
      setComplaints(allComplaints);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleOpenEdit = (user: User) => {
    setEditingUser(user);
    setEditRole(user.role);
    setEditDept(user.department || '');
    setEditDutyStatus(user.duty_status || 'available');
    setEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setIsUpdating(true);
    try {
      const updated = await IssueService.updateUser(editingUser.id, {
        role: editRole,
        department: editRole !== 'citizen' ? editDept : undefined,
        duty_status: editRole === 'staff' ? editDutyStatus : undefined,
      });

      await IssueService.logAuditEvent(
        'User Profile & Role Updated',
        `Updated role to ${editRole}${editRole !== 'citizen' ? ` and department to ${editDept}` : ''} for ${updated.name}`,
        { id: 'admin-01', name: 'Elena Rostova', role: 'admin' }
      );

      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setEditModalOpen(false);
      setSuccessBanner(`Updated role & access for ${updated.name}!`);
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleOpenToggleStatus = (user: User) => {
    setUserToToggle(user);
    setToggleStatusModal(true);
  };

  const handleConfirmToggleStatus = async () => {
    if (!userToToggle) return;
    setIsToggling(true);
    const newStatus = userToToggle.status === 'suspended' ? 'active' : 'suspended';
    try {
      const updated = await IssueService.updateUser(userToToggle.id, {
        status: newStatus,
      });

      await IssueService.logAuditEvent(
        newStatus === 'suspended' ? 'Account Suspended' : 'Account Reinstated',
        `Administrative workflow ${newStatus === 'suspended' ? 'suspended' : 'reinstated'} account for ${userToToggle.name} (${userToToggle.email})`,
        { id: 'admin-01', name: 'Elena Rostova', role: 'admin' }
      );

      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setToggleStatusModal(false);
      setSuccessBanner(`User ${updated.name} marked as ${newStatus}.`);
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsToggling(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    setIsAdding(true);
    try {
      const created = await IssueService.addUser({
        name: newName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim() || '+91 98000 00000',
        role: newRole,
        department: newRole !== 'citizen' ? newDept : undefined,
      });

      setUsers((prev) => [created, ...prev]);
      setAddModalOpen(false);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setSuccessBanner(`Account created for ${created.name} (${created.role})!`);
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAdding(false);
    }
  };

  const filtered = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.department && u.department.toLowerCase().includes(q));
    return matchesRole && matchesSearch;
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const paginated = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading municipal personnel and citizen directory..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            User & Personnel Directory
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage citizen profiles, administrative credentials, role promotions, and municipal workforce affiliations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setAddModalOpen(true)}
            leftIcon={<UserPlus className="w-4 h-4" />}
          >
            Create / Invite User
          </Button>
        </div>
      </div>

      {successBanner && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Role Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs pb-1 sm:pb-0">
          {['all', 'citizen', 'staff', 'admin'].map((r) => (
            <button
              key={r}
              onClick={() => {
                setRoleFilter(r);
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl font-semibold capitalize border transition-colors whitespace-nowrap ${
                roleFilter === r
                  ? 'bg-forest-800 text-white border-forest-800 shadow-subtle'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {r === 'all' ? 'All Roles' : `${r}s`}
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
            placeholder="Search by name, email, or dept..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
        </div>
      </div>

      {/* Users Table */}
      <Card className="border-slate-200 bg-white overflow-hidden shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Department / Affiliation</th>
                <th className="py-3.5 px-4">Workload & Status</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.map((u) => {
                const isSuspended = u.status === 'suspended';
                const staffActiveCount = complaints.filter(
                  (c) =>
                    (c.assigned_staff_id === u.id ||
                      (u.id === 'staff-01' && c.assigned_staff_id === 'user-staff-01') ||
                      (u.id === 'staff-02' && c.assigned_staff_id === 'user-staff-02') ||
                      c.assigned_staff_name === u.name) &&
                    c.status !== 'resolved' &&
                    c.status !== 'rejected'
                ).length;
                const citizenTicketCount = complaints.filter(
                  (c) => c.citizen_id === u.id || c.citizen_email === u.email
                ).length;

                return (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-navy-900">{u.name}</p>
                      <p className="text-[11px] text-slate-400">{u.email}</p>
                      {u.phone && <p className="text-[10px] text-slate-400">{u.phone}</p>}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold capitalize text-[10px] border ${
                          u.role === 'admin'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : u.role === 'staff'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {u.role === 'admin' && <Shield className="w-3 h-3" />}
                        {u.role === 'staff' && <HardHat className="w-3 h-3" />}
                        {u.role === 'citizen' && <UserCheck className="w-3 h-3" />}
                        <span>{u.role}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {u.department || 'General Public Citizen'}
                    </td>
                    <td className="py-3.5 px-4">
                      {u.role === 'staff' ? (
                        <div className="space-y-1">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              u.duty_status === 'off_duty'
                                ? 'bg-slate-100 text-slate-600'
                                : u.duty_status === 'on_duty'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {u.duty_status ? u.duty_status.replace('_', ' ') : 'Available'}
                          </span>
                          <p className="text-[11px] font-semibold text-slate-600">
                            {staffActiveCount} active work orders
                          </p>
                        </div>
                      ) : u.role === 'citizen' ? (
                        <span className="text-[11px] text-slate-600 font-medium">
                          {citizenTicketCount} complaints filed
                        </span>
                      ) : (
                        <span className="text-[11px] text-rose-700 font-semibold">
                          Superuser Command
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isSuspended
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {isSuspended ? 'Suspended' : 'Active'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenEdit(u)}
                          leftIcon={<Edit2 className="w-3 h-3" />}
                        >
                          Role & Dept
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenToggleStatus(u)}
                          className={isSuspended ? 'text-emerald-700 hover:bg-emerald-50' : 'text-rose-600 hover:bg-rose-50'}
                        >
                          {isSuspended ? 'Activate' : 'Suspend'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          itemName="users & officers"
        />
      </Card>

      {/* Edit Role & Department Modal */}
      {editModalOpen && editingUser && (
        <Modal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          title={`Modify Role & Access: ${editingUser.name}`}
          description="Elevate privileges or assign municipal branch responsibilities."
          maxWidth="md"
        >
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-navy-900 mb-1">Assigned System Role</label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-forest-600"
              >
                <option value="citizen">Citizen (General Public)</option>
                <option value="staff">Staff (Field Workforce & Resolution)</option>
                <option value="admin">Admin (Command & Triage Superuser)</option>
              </select>
            </div>

            {editRole !== 'citizen' && (
              <div>
                <label className="block font-bold text-navy-900 mb-1">Designated Department</label>
                <select
                  value={editDept}
                  onChange={(e) => setEditDept(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
                >
                  <option value="">-- Select Department --</option>
                  {MUNICIPAL_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {editRole === 'staff' && (
              <div>
                <label className="block font-bold text-navy-900 mb-1">Officer Duty & Availability Status</label>
                <select
                  value={editDutyStatus}
                  onChange={(e) => setEditDutyStatus(e.target.value as DutyStatus)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
                >
                  <option value="available">Available (Ready for Dispatch)</option>
                  <option value="on_duty">On Duty (Active Field Operations)</option>
                  <option value="off_duty">Off Duty / On Leave</option>
                </select>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" type="button" onClick={() => setEditModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" isLoading={isUpdating}>
                Save Permissions
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Toggle Status Confirmation Dialog */}
      {toggleStatusModal && userToToggle && (
        <ConfirmationModal
          isOpen={toggleStatusModal}
          onClose={() => setToggleStatusModal(false)}
          onConfirm={handleConfirmToggleStatus}
          title={userToToggle.status === 'suspended' ? 'Activate Account' : 'Suspend User Account'}
          message={`Are you sure you want to ${
            userToToggle.status === 'suspended' ? 'reactivate' : 'temporarily suspend'
          } ${userToToggle.name}'s account? ${
            userToToggle.status === 'suspended'
              ? 'They will regain immediate portal access.'
              : 'They will be blocked from logging in or filing/triaging grievances.'
          }`}
          confirmText={userToToggle.status === 'suspended' ? 'Activate Account' : 'Suspend Account'}
          variant={userToToggle.status === 'suspended' ? 'primary' : 'danger'}
          isLoading={isToggling}
        />
      )}

      {/* Add User Modal */}
      {addModalOpen && (
        <Modal
          isOpen={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          title="Create New User Account"
          description="Provision a new citizen, field staff officer, or administrator account."
          maxWidth="md"
        >
          <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-navy-900 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Shalini Deshmukh"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="shalini@example.com"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Contact Phone</label>
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98765 00000"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Role</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-forest-600"
              >
                <option value="citizen">Citizen (Public)</option>
                <option value="staff">Staff (Field Workforce)</option>
                <option value="admin">Admin (Municipal Headquarters)</option>
              </select>
            </div>

            {newRole !== 'citizen' && (
              <div>
                <label className="block font-bold text-navy-900 mb-1">Department</label>
                <select
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
                >
                  {MUNICIPAL_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" type="button" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" isLoading={isAdding}>
                Create Account
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
