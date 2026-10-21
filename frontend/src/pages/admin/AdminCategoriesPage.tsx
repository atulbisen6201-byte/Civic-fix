import React, { useState, useEffect } from 'react';
import { 
  FolderTree, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Plus, 
  Edit3, 
  ShieldCheck, 
  Building2,
  Save,
  Check
} from 'lucide-react';
import { IssueService } from '../../services/issues.service';
import { CategoryConfig, ComplaintCategory, ComplaintPriority } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { CategoryBadge, PriorityBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { MUNICIPAL_DEPARTMENTS, COMPLAINT_PRIORITIES } from '../../lib/constants';

export const AdminCategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<CategoryConfig[]>([]);
  const [complaintStats, setComplaintStats] = useState<Record<string, { total: number; resolved: number }>>({});
  const [isLoading, setIsLoading] = useState(true);

  // Edit category modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryConfig | null>(null);
  const [editSlaHours, setEditSlaHours] = useState(24);
  const [editDepartment, setEditDepartment] = useState('');
  const [editPriority, setEditPriority] = useState<ComplaintPriority>('medium');
  const [isSaving, setIsSaving] = useState(false);

  // Add category modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDept, setNewCatDept] = useState(MUNICIPAL_DEPARTMENTS[0]);
  const [newCatSla, setNewCatSla] = useState(24);
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatPriority, setNewCatPriority] = useState<ComplaintPriority>('medium');
  const [isAdding, setIsAdding] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [cats, complaints] = await Promise.all([
        IssueService.getCategories(),
        IssueService.getComplaints(),
      ]);
      setCategories(cats);

      // Compute live category complaint stats
      const statsMap: Record<string, { total: number; resolved: number }> = {};
      complaints.forEach((c) => {
        if (!statsMap[c.category]) statsMap[c.category] = { total: 0, resolved: 0 };
        statsMap[c.category].total += 1;
        if (c.status === 'resolved') statsMap[c.category].resolved += 1;
      });
      setComplaintStats(statsMap);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenEdit = (cat: CategoryConfig) => {
    setEditingCategory(cat);
    setEditSlaHours(cat.slaHours);
    setEditDepartment(cat.department);
    setEditPriority(cat.escalationPriority);
    setEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    setIsSaving(true);
    try {
      const updated = await IssueService.updateCategory(editingCategory.id, {
        slaHours: editSlaHours,
        department: editDepartment,
        escalationPriority: editPriority,
      });

      setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setEditModalOpen(false);
      setSuccessBanner(`Updated SLA and routing rule for ${updated.name}!`);
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setIsAdding(true);
    try {
      const created = await IssueService.addCategory({
        name: newCatName.trim() as ComplaintCategory,
        department: newCatDept,
        slaHours: newCatSla,
        description: newCatDesc.trim() || 'General municipal category issues.',
        escalationPriority: newCatPriority,
        isActive: true,
      });

      setCategories((prev) => [...prev, created]);
      setAddModalOpen(false);
      setNewCatName('');
      setNewCatDesc('');
      setSuccessBanner(`Created new category "${created.name}"!`);
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAdding(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading municipal service level agreements and category routing rules..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Categories & SLA Standards
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Mandated municipal service level agreements (SLAs), routing departments, and escalation policies.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setAddModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Civic Category
          </Button>
        </div>
      </div>

      {successBanner && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const stats = complaintStats[cat.name] || { total: 0, resolved: 0 };
          const compliancePct = stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 100;

          return (
            <Card key={cat.id} className="p-5 border-slate-200 bg-white space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <CategoryBadge category={cat.name} />
                  <span className="font-mono text-xs font-bold text-forest-900 bg-forest-50 px-2 py-0.5 rounded border border-forest-200/50 shrink-0">
                    {cat.slaHours}h Max SLA
                  </span>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>

                <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Default Department:</span>
                    <span className="font-bold text-navy-900 truncate max-w-[180px]">{cat.department}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Default Severity:</span>
                    <PriorityBadge priority={cat.escalationPriority} />
                  </div>
                </div>

                {/* Live Resolution Rate */}
                <div className="space-y-1.5 pt-1 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Resolution Compliance</span>
                    <span className="font-bold text-forest-800">{compliancePct}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-forest-700 h-full rounded-full transition-all duration-300"
                      style={{ width: `${compliancePct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{stats.total} total filed</span>
                    <span className="text-emerald-700 font-semibold">{stats.resolved} completed</span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenEdit(cat)}
                  leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                >
                  Configure SLA & Routing
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Edit Category Modal */}
      {editModalOpen && editingCategory && (
        <Modal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          title={`Configure ${editingCategory.name}`}
          description="Adjust mandated municipal SLA resolution window and designated routing department."
          maxWidth="md"
        >
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-navy-900 mb-1">
                Mandated SLA Window (Hours)
              </label>
              <div className="flex items-center gap-2">
                {[12, 24, 48, 72].map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => setEditSlaHours(hrs)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      editSlaHours === hrs
                        ? 'bg-forest-800 text-white border-forest-800'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {hrs} Hours
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">
                Default Municipal Branch
              </label>
              <select
                value={editDepartment}
                onChange={(e) => setEditDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              >
                {MUNICIPAL_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">
                Default Severity / Priority
              </label>
              <select
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as ComplaintPriority)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              >
                {COMPLAINT_PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" type="button" onClick={() => setEditModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" isLoading={isSaving} leftIcon={<Save className="w-3.5 h-3.5" />}>
                Save Changes
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Category Modal */}
      {addModalOpen && (
        <Modal
          isOpen={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          title="Add New Civic Category"
          description="Define a new urban incident sector and assign standard response guidelines."
          maxWidth="md"
        >
          <form onSubmit={handleCreateCategory} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-navy-900 mb-1">Category Title</label>
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Stray Animal Control & Shelter"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Default Department</label>
              <select
                value={newCatDept}
                onChange={(e) => setNewCatDept(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              >
                {MUNICIPAL_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">SLA Target (Hours)</label>
              <input
                type="number"
                min={1}
                max={168}
                value={newCatSla}
                onChange={(e) => setNewCatSla(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Description</label>
              <textarea
                rows={2}
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Brief guidelines describing common issues under this category..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" type="button" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" isLoading={isAdding}>
                Create Category
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
