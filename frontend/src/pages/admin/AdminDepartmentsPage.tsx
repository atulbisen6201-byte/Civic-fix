import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Building2, 
  Users, 
  FolderTree, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Plus, 
  Edit3, 
  Mail, 
  Phone, 
  ShieldCheck, 
  ArrowRight,
  TrendingUp,
  ExternalLink,
  Search
} from 'lucide-react';
import { IssueService } from '../../services/issues.service';
import { Department, Complaint, ComplaintCategory } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { COMPLAINT_CATEGORIES } from '../../lib/constants';

export const AdminDepartmentsPage: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Edit department modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editHod, setEditHod] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategories, setEditCategories] = useState<ComplaintCategory[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Add department modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newHod, setNewHod] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategories, setNewCategories] = useState<ComplaintCategory[]>([]);
  const [isAdding, setIsAdding] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [depts, allComplaints] = await Promise.all([
        IssueService.getDepartments(),
        IssueService.getComplaints(),
      ]);
      setDepartments(depts);
      setComplaints(allComplaints);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenEdit = (dept: Department) => {
    setEditingDept(dept);
    setEditName(dept.name);
    setEditCode(dept.code);
    setEditHod(dept.head_of_department);
    setEditEmail(dept.contact_email);
    setEditPhone(dept.contact_phone);
    setEditDesc(dept.description);
    setEditCategories([...dept.categories]);
    setEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDept || !editName.trim()) return;
    setIsSaving(true);
    try {
      const updated = await IssueService.updateDepartment(editingDept.id, {
        name: editName.trim(),
        code: editCode.trim().toUpperCase(),
        head_of_department: editHod.trim(),
        contact_email: editEmail.trim(),
        contact_phone: editPhone.trim(),
        description: editDesc.trim(),
        categories: editCategories,
      });

      setDepartments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setEditModalOpen(false);
      setSuccessBanner(`Department "${updated.name}" updated successfully!`);
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newCode.trim()) return;
    setIsAdding(true);
    try {
      const created = await IssueService.addDepartment({
        name: newName.trim(),
        code: newCode.trim().toUpperCase(),
        head_of_department: newHod.trim() || 'Designated Director',
        contact_email: newEmail.trim() || 'dept@civicfix.gov',
        contact_phone: newPhone.trim() || '+91 11 2345 6700',
        description: newDesc.trim() || 'Municipal operational department.',
        categories: newCategories,
        active_staff_count: 1,
      });

      setDepartments((prev) => [...prev, created]);
      setAddModalOpen(false);
      setNewName('');
      setNewCode('');
      setNewHod('');
      setNewEmail('');
      setNewPhone('');
      setNewDesc('');
      setNewCategories([]);
      setSuccessBanner(`New department "${created.name}" created successfully!`);
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAdding(false);
    }
  };

  const toggleCategoryInList = (
    cat: ComplaintCategory,
    list: ComplaintCategory[],
    setter: (val: ComplaintCategory[]) => void
  ) => {
    if (list.includes(cat)) {
      setter(list.filter((c) => c !== cat));
    } else {
      setter([...list, cat]);
    }
  };

  const filteredDepartments = departments.filter((dept) => {
    const q = search.toLowerCase().trim();
    return (
      !q ||
      dept.name.toLowerCase().includes(q) ||
      dept.code.toLowerCase().includes(q) ||
      dept.head_of_department.toLowerCase().includes(q) ||
      dept.categories.some((c) => c.toLowerCase().includes(q))
    );
  });

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading municipal departments, routing rules, and workload metrics..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              Municipal Departments Management
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-forest-100 text-forest-800 border border-forest-200">
              Administrative Architecture
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage city operating departments, designate divisional leadership, associate grievance categories, and supervise complaint workloads.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setAddModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Department
          </Button>
        </div>
      </div>

      {successBanner && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* KPI Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Departments</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">{departments.length}</h3>
          <p className="text-[11px] text-forest-700 font-semibold mt-0.5">Municipal branches</p>
        </Card>
        <Card className="p-4 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Complaint Categories</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">{COMPLAINT_CATEGORIES.length}</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">Associated with divisions</p>
        </Card>
        <Card className="p-4 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">Active Work Orders</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">
            {complaints.filter((c) => c.status !== 'resolved' && c.status !== 'rejected').length}
          </h3>
          <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">Under field execution</p>
        </Card>
        <Card className="p-4 border-slate-200 bg-white">
          <p className="text-xs font-bold uppercase tracking-wider text-purple-600">City Resolution Rate</p>
          <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">
            {complaints.length > 0
              ? `${Math.round((complaints.filter((c) => c.status === 'resolved').length / complaints.length) * 100)}%`
              : '100%'}
          </h3>
          <p className="text-[11px] text-purple-700 font-semibold mt-0.5">City-wide resolution</p>
        </Card>
      </div>

      {/* Search Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search department by name, code, or leader..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
        </div>
      </div>

      {/* Departments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredDepartments.map((dept) => {
          const deptComplaints = complaints.filter(
            (c) => c.assigned_department === dept.name || dept.categories.includes(c.category)
          );
          const totalCount = deptComplaints.length;
          const activeCount = deptComplaints.filter(
            (c) => c.status === 'in_progress' || c.status === 'assigned' || c.status === 'reported' || c.status === 'under_review'
          ).length;
          const resolvedCount = deptComplaints.filter((c) => c.status === 'resolved').length;
          const overdueCount = deptComplaints.filter((c) => IssueService.isComplaintOverdue(c)).length;
          const resolutionRate = totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 100;

          return (
            <Card key={dept.id} hoverEffect className="p-6 border-slate-200 bg-white flex flex-col justify-between shadow-subtle">
              <div className="space-y-4">
                {/* Title & Code */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-forest-800 bg-forest-50 px-2 py-0.5 rounded-lg border border-forest-200">
                        {dept.code}
                      </span>
                      <h3 className="font-extrabold text-base text-navy-900 leading-snug">{dept.name}</h3>
                    </div>
                    <p className="text-xs text-forest-900 font-semibold flex items-center gap-1.5 pt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-forest-700 shrink-0" />
                      <span>Head of Dept: {dept.head_of_department}</span>
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEdit(dept)}
                    leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                  >
                    Edit
                  </Button>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed bg-surface-soft p-3 rounded-xl border border-slate-100">
                  {dept.description}
                </p>

                {/* Contact details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                  <span className="flex items-center gap-1.5 truncate">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{dept.contact_email}</span>
                  </span>
                  <span className="flex items-center gap-1.5 truncate">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{dept.contact_phone}</span>
                  </span>
                </div>

                {/* Associated Complaint Categories */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <FolderTree className="w-3 h-3 text-slate-400" />
                    <span>Associated Categories ({dept.categories.length})</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {dept.categories.length === 0 ? (
                      <span className="text-xs text-slate-400 italic">No categories currently mapped.</span>
                    ) : (
                      dept.categories.map((cat) => (
                        <span
                          key={cat}
                          className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200"
                        >
                          {cat}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                {/* Department-wise Complaint Statistics */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-navy-900">Complaint Resolution Statistics</span>
                    <span className="font-bold text-forest-800">{resolutionRate}% Resolved</span>
                  </div>

                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-forest-600 h-full rounded-full transition-all"
                      style={{ width: `${resolutionRate}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center pt-1 text-[11px]">
                    <div className="p-1 rounded bg-white border border-slate-200">
                      <p className="text-slate-400 text-[10px] font-bold uppercase">Total</p>
                      <p className="font-extrabold text-navy-900">{totalCount}</p>
                    </div>
                    <div className="p-1 rounded bg-white border border-slate-200">
                      <p className="text-sky-600 text-[10px] font-bold uppercase">Active</p>
                      <p className="font-extrabold text-sky-800">{activeCount}</p>
                    </div>
                    <div className="p-1 rounded bg-white border border-slate-200">
                      <p className="text-emerald-600 text-[10px] font-bold uppercase">Resolved</p>
                      <p className="font-extrabold text-emerald-800">{resolvedCount}</p>
                    </div>
                    <div className="p-1 rounded bg-white border border-slate-200">
                      <p className="text-rose-600 text-[10px] font-bold uppercase">Overdue</p>
                      <p className="font-extrabold text-rose-700">{overdueCount}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action footer */}
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-500">
                  {dept.active_staff_count || 1} Officers on Duty
                </span>
                <Link
                  to={`/admin/complaints?department=${encodeURIComponent(dept.name)}`}
                  className="font-bold text-forest-800 hover:text-forest-900 hover:underline flex items-center gap-1"
                >
                  <span>View Complaints</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Edit Department Modal */}
      {editModalOpen && editingDept && (
        <Modal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          title={`Edit ${editingDept.name}`}
          description="Update department leadership, contact communications, and associated complaint categories."
          maxWidth="lg"
        >
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-navy-900 mb-1">Department Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
                />
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">Division Code</label>
                <input
                  type="text"
                  required
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  placeholder="e.g. PWD"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono focus:ring-2 focus:ring-forest-600 uppercase"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Head of Department (Director / Lead)</label>
              <input
                type="text"
                required
                value={editHod}
                onChange={(e) => setEditHod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-navy-900 mb-1">Contact Email</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
                />
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">Contact Phone</label>
                <input
                  type="text"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Scope & Operational Mandate</label>
              <textarea
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              />
            </div>

            {/* Associate Complaint Categories */}
            <div>
              <label className="block font-bold text-navy-900 mb-1.5">
                Associate Complaint Categories with this Department
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl bg-surface-soft border border-slate-200">
                {COMPLAINT_CATEGORIES.map((cat) => {
                  const isChecked = editCategories.includes(cat);
                  return (
                    <label
                      key={cat}
                      className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCategoryInList(cat, editCategories, setEditCategories)}
                        className="rounded border-slate-300 text-forest-700 focus:ring-forest-600"
                      />
                      <span>{cat}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" type="button" onClick={() => setEditModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" isLoading={isSaving}>
                Save Department Changes
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Department Modal */}
      {addModalOpen && (
        <Modal
          isOpen={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          title="Register New Municipal Department"
          description="Establish a new city division, designate its head, and associate complaint categories."
          maxWidth="lg"
        >
          <form onSubmit={handleCreateDepartment} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-navy-900 mb-1">Department Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Bridge Maintenance Division"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
                />
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">Division Code</label>
                <input
                  type="text"
                  required
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="e.g. BMD"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono focus:ring-2 focus:ring-forest-600 uppercase"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Head of Department (Director / Lead)</label>
              <input
                type="text"
                required
                value={newHod}
                onChange={(e) => setNewHod(e.target.value)}
                placeholder="e.g. Chief Engineer Rajesh Verma"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-navy-900 mb-1">Contact Email</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="bridge-division@civicfix.gov"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
                />
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">Contact Phone</label>
                <input
                  type="text"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+91 11 2345 6708"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Scope & Operational Mandate</label>
              <textarea
                rows={3}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Describe operational responsibilities and emergency triage guidelines..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-forest-600"
              />
            </div>

            {/* Associate Complaint Categories */}
            <div>
              <label className="block font-bold text-navy-900 mb-1.5">
                Associate Complaint Categories with this Department
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl bg-surface-soft border border-slate-200">
                {COMPLAINT_CATEGORIES.map((cat) => {
                  const isChecked = newCategories.includes(cat);
                  return (
                    <label
                      key={cat}
                      className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCategoryInList(cat, newCategories, setNewCategories)}
                        className="rounded border-slate-300 text-forest-700 focus:ring-forest-600"
                      />
                      <span>{cat}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" type="button" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" isLoading={isAdding}>
                Register Department
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
