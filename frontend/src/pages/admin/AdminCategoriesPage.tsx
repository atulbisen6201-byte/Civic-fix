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
  Check,
  RotateCcw,
  Zap,
  HelpCircle,
  TrendingUp,
  AlertTriangle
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
  const [complaintStats, setComplaintStats] = useState<Record<string, { total: number; resolved: number; active: number }>>({});
  const [isLoading, setIsLoading] = useState(true);

  // Edit category modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryConfig | null>(null);
  const [editSlaHours, setEditSlaHours] = useState(24);
  const [editResponseHours, setEditResponseHours] = useState(4);
  const [editDepartment, setEditDepartment] = useState('');
  const [editPriority, setEditPriority] = useState<ComplaintPriority>('medium');
  const [autoRecalculate, setAutoRecalculate] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Add category modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDept, setNewCatDept] = useState(MUNICIPAL_DEPARTMENTS[0]);
  const [newCatSla, setNewCatSla] = useState(24);
  const [newCatResponseSla, setNewCatResponseSla] = useState(4);
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatPriority, setNewCatPriority] = useState<ComplaintPriority>('medium');
  const [isAdding, setIsAdding] = useState(false);

  // Recalculating state per category
  const [recalculatingId, setRecalculatingId] = useState<string | null>(null);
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
      const statsMap: Record<string, { total: number; resolved: number; active: number }> = {};
      complaints.forEach((c) => {
        if (!statsMap[c.category]) statsMap[c.category] = { total: 0, resolved: 0, active: 0 };
        statsMap[c.category].total += 1;
        if (c.status === 'resolved') {
          statsMap[c.category].resolved += 1;
        } else if (c.status !== 'rejected') {
          statsMap[c.category].active += 1;
        }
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
    setEditResponseHours(cat.responseSlaHours || 4);
    setEditDepartment(cat.department);
    setEditPriority(cat.escalationPriority);
    setAutoRecalculate(true);
    setEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    setIsSaving(true);
    try {
      const updated = await IssueService.updateCategory(editingCategory.id, {
        slaHours: editSlaHours,
        responseSlaHours: editResponseHours,
        department: editDepartment,
        escalationPriority: editPriority,
      });

      let recalcNotice = '';
      if (autoRecalculate) {
        const result = await IssueService.recalculateCategoryDeadlines(
          editingCategory.name,
          editSlaHours,
          'Elena Rostova'
        );
        if (result.updatedCount > 0) {
          recalcNotice = ` Recalculated target deadlines for ${result.updatedCount} active ticket(s).`;
        }
      }

      setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setEditModalOpen(false);
      setSuccessBanner(`Updated SLA policies and department mapping for "${updated.name}"!${recalcNotice}`);
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleManualRecalculate = async (cat: CategoryConfig) => {
    setRecalculatingId(cat.id);
    try {
      const result = await IssueService.recalculateCategoryDeadlines(
        cat.name,
        cat.slaHours,
        'Elena Rostova'
      );
      setSuccessBanner(
        result.updatedCount > 0
          ? `Recalibrated target deadlines for ${result.updatedCount} active ticket(s) in "${cat.name}" to ${cat.slaHours}h standard.`
          : `All tickets in "${cat.name}" are resolved or already within current target deadline.`
      );
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err) {
      console.error(err);
    } finally {
      setRecalculatingId(null);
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
        responseSlaHours: newCatResponseSla,
        description: newCatDesc.trim() || 'General municipal category issues.',
        escalationPriority: newCatPriority,
        isActive: true,
      });

      setCategories((prev) => [...prev, created]);
      setAddModalOpen(false);
      setNewCatName('');
      setNewCatDesc('');
      setSuccessBanner(`Created new category "${created.name}" with ${created.slaHours}h resolution SLA!`);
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
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              Categories & SLA Governance
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-forest-100 text-forest-800 border border-forest-200">
              Response & Resolution Policies
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Mandated municipal service level agreements (SLAs), response thresholds, department affiliations, escalation priorities, and target deadline recalibration.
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((cat) => {
          const stats = complaintStats[cat.name] || { total: 0, resolved: 0, active: 0 };
          const compliancePct = stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 100;
          const isRecalculating = recalculatingId === cat.id;

          return (
            <Card key={cat.id} hoverEffect className="p-5 border-slate-200 bg-white space-y-4 flex flex-col justify-between shadow-subtle">
              <div className="space-y-3">
                {/* Header badges */}
                <div className="flex items-start justify-between gap-2">
                  <CategoryBadge category={cat.name} />
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[10px] font-bold text-sky-900 bg-sky-50 px-2 py-0.5 rounded border border-sky-200" title="First Response SLA">
                      ⚡ {cat.responseSlaHours || 4}h Ack
                    </span>
                    <span className="font-mono text-[10px] font-bold text-forest-900 bg-forest-50 px-2 py-0.5 rounded border border-forest-200" title="Target Resolution SLA">
                      ⏱ {cat.slaHours}h Fix
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>

                {/* Routing & Priority Metadata */}
                <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      <span>Assigned Department:</span>
                    </span>
                    <span className="font-bold text-navy-900 truncate max-w-[170px]" title={cat.department}>
                      {cat.department}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-slate-400" />
                      <span>Escalation Severity:</span>
                    </span>
                    <PriorityBadge priority={cat.escalationPriority} />
                  </div>
                </div>

                {/* Resolution & Active Workload */}
                <div className="space-y-1.5 pt-1 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="font-semibold text-navy-900">SLA Resolution Rate</span>
                    <span className="font-bold text-forest-800">{compliancePct}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-forest-700 h-full rounded-full transition-all duration-300"
                      style={{ width: `${compliancePct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                    <span>{stats.total} total filed</span>
                    <span className="text-sky-700 font-semibold">{stats.active} currently active</span>
                    <span className="text-emerald-700 font-semibold">{stats.resolved} completed</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleManualRecalculate(cat)}
                  isLoading={isRecalculating}
                  title="Recalculate target deadlines for all active complaints in this category"
                  className="text-xs text-slate-600 hover:text-navy-900"
                  leftIcon={<RotateCcw className="w-3 h-3 text-forest-700" />}
                >
                  Recalculate
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenEdit(cat)}
                  leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                >
                  Configure SLA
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
          title={`Configure SLA: ${editingCategory.name}`}
          description="Calibrate first-response and target resolution SLA windows, designated municipal branch, and escalation priority."
          maxWidth="md"
        >
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            {/* Resolution SLA */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-navy-900">
                  Target Resolution SLA Window (Hours)
                </label>
                <span className="font-mono font-bold text-forest-800">{editSlaHours}h</span>
              </div>
              <div className="flex items-center gap-2 mb-2">
                {[12, 24, 48, 72, 96].map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => setEditSlaHours(hrs)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      editSlaHours === hrs
                        ? 'bg-forest-800 text-white border-forest-800 shadow-subtle'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {hrs}h
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={336}
                value={editSlaHours}
                onChange={(e) => setEditSlaHours(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              />
            </div>

            {/* Response SLA */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-navy-900">
                  Initial Acknowledgment / Response SLA (Hours)
                </label>
                <span className="font-mono font-bold text-sky-800">{editResponseHours}h</span>
              </div>
              <div className="flex items-center gap-2 mb-2">
                {[2, 4, 6, 12].map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => setEditResponseHours(hrs)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      editResponseHours === hrs
                        ? 'bg-sky-700 text-white border-sky-700 shadow-subtle'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {hrs}h
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={48}
                value={editResponseHours}
                onChange={(e) => setEditResponseHours(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              />
            </div>

            {/* Department Association */}
            <div>
              <label className="block font-bold text-navy-900 mb-1">
                Designated Municipal Department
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

            {/* Escalation Priority */}
            <div>
              <label className="block font-bold text-navy-900 mb-1">
                Default Escalation Severity Priority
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

            {/* Auto Recalculate Active Deadlines Checkbox */}
            <div className="p-3 rounded-xl bg-forest-50/70 border border-forest-100 flex items-start gap-2.5">
              <input
                type="checkbox"
                id="autoRecalc"
                checked={autoRecalculate}
                onChange={(e) => setAutoRecalculate(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-forest-700 focus:ring-forest-600"
              />
              <label htmlFor="autoRecalc" className="text-xs text-forest-950 font-medium cursor-pointer">
                <strong>Recalculate target deadlines</strong> for all active complaints in this category based on new {editSlaHours}h resolution SLA.
              </label>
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
          description="Define a new urban incident sector, designate response thresholds, and assign default department."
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
              <label className="block font-bold text-navy-900 mb-1">Designated Municipal Department</label>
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-navy-900 mb-1">Response SLA (Hours)</label>
                <input
                  type="number"
                  min={1}
                  max={48}
                  value={newCatResponseSla}
                  onChange={(e) => setNewCatResponseSla(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
                />
              </div>

              <div>
                <label className="block font-bold text-navy-900 mb-1">Resolution SLA (Hours)</label>
                <input
                  type="number"
                  min={1}
                  max={168}
                  value={newCatSla}
                  onChange={(e) => setNewCatSla(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Default Escalation Priority</label>
              <select
                value={newCatPriority}
                onChange={(e) => setNewCatPriority(e.target.value as ComplaintPriority)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              >
                {COMPLAINT_PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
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
