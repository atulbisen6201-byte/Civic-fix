import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  Camera, 
  CheckCircle2, 
  Save, 
  Upload,
  AlertTriangle,
  Clock,
  Sparkles,
  ShieldCheck,
  Check,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { Complaint, ComplaintStatus } from '../../types';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card, CardContent } from '../../components/common/Card';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { ErrorState } from '../../components/feedback/ErrorState';
import { formatDate } from '../../lib/utils';

export const StaffIssueDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmCompleteModal, setConfirmCompleteModal] = useState(false);
  const [successBanner, setSuccessBanner] = useState(false);

  // Field update inputs
  const [status, setStatus] = useState<ComplaintStatus>('in_progress');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [materialsUsed, setMaterialsUsed] = useState('');

  useEffect(() => {
    if (id) {
      IssueService.getComplaintById(id).then((data) => {
        if (data) {
          setComplaint(data);
          setStatus(data.status === 'reported' || data.status === 'under_review' ? 'in_progress' : data.status);
          setResolutionNotes(data.resolution_notes || '');
          setEvidenceUrl(data.resolution_evidence_url || '');
        }
        setIsLoading(false);
      });
    }
  }, [id]);

  const handleValidateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    // Strict validation when marking as Resolved
    if (status === 'resolved') {
      if (!evidenceUrl.trim()) {
        setValidationError('Resolution photo evidence is required before marking this ticket resolved. Please upload or input a photographic proof URL.');
        return;
      }
      if (!resolutionNotes.trim() || resolutionNotes.trim().length < 15) {
        setValidationError('Resolution notes are mandatory and must be at least 15 characters long detailing the physical work done on site.');
        return;
      }
      // Open confirmation dialog
      setConfirmCompleteModal(true);
      return;
    }

    // Direct submit for non-resolved status transitions (e.g. in_progress)
    executeSave();
  };

  const executeSave = async () => {
    if (!complaint) return;
    setIsSubmitting(true);
    setValidationError(null);

    try {
      const fullNotes = materialsUsed.trim()
        ? `${resolutionNotes.trim()} (Materials Used: ${materialsUsed.trim()})`
        : resolutionNotes.trim();

      const updated = await IssueService.updateComplaint(complaint.id, {
        status,
        resolution_notes: fullNotes,
        resolution_evidence_url: evidenceUrl.trim(),
        resolved_at: status === 'resolved' ? new Date().toISOString() : undefined,
      });

      // Log audit event
      await IssueService.logAuditEvent(
        status === 'resolved' ? 'Resolution Submitted & Closed' : 'Field Progress Updated',
        `Field officer ${user?.name || 'Vikram Patel'} updated work order to ${status}. Notes: ${fullNotes.slice(0, 70)}...`,
        { id: user?.id || 'staff-01', name: user?.name || 'Vikram Patel', role: 'staff' },
        { id: updated.id, ticket_number: updated.ticket_number }
      );

      setComplaint(updated);
      setConfirmCompleteModal(false);
      setSuccessBanner(true);

      setTimeout(() => {
        navigate('/staff/assigned-issues');
      }, 1500);
    } catch (err) {
      console.error(err);
      setValidationError('Failed to update work order. Please check network and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUseSampleResolution = () => {
    setEvidenceUrl('https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80');
    setStatus('resolved');
    setResolutionNotes('Repairs completed on site by municipal crew. Quality inspection passed and area cleared for pedestrian and vehicular safety.');
    setMaterialsUsed('1.4 metric tons hot-mix bitumen, vibrating road roller, safety barriers.');
    setValidationError(null);
  };

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading field work order..." />;
  }

  if (!complaint) {
    return (
      <div className="py-12">
        <ErrorState title="Task not found" message="This work order is not available or has been reassigned." />
        <div className="text-center mt-4">
          <Link to="/staff/assigned-issues">
            <Button variant="outline">Back to Queue</Button>
          </Link>
        </div>
      </div>
    );
  }

  const isOverdue = IssueService.isComplaintOverdue(complaint);
  const citizenImages = complaint.images && complaint.images.length > 0
    ? complaint.images
    : complaint.image_url
    ? [complaint.image_url]
    : [];

  return (
    <div className="space-y-6">
      {/* Top back navigation */}
      <Link
        to="/staff/assigned-issues"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Assigned Work Queue</span>
      </Link>

      {successBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Work order successfully completed and submitted for verification! Redirecting...</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Complaint Details & Citizen Report */}
        <div className="lg:col-span-6 space-y-6">
          <Card className="border-slate-200 bg-white p-6 space-y-5 shadow-subtle">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-forest-900 bg-forest-100/70 px-2.5 py-1 rounded-lg border border-forest-200/50">
                  {complaint.ticket_number}
                </span>
                {isOverdue && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                    OVERDUE
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={complaint.priority} />
                <StatusBadge status={complaint.status} />
              </div>
            </div>

            <div>
              <h1 className="text-xl font-extrabold text-navy-900 tracking-tight leading-snug">
                {complaint.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-2">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {complaint.location.address} {complaint.location.ward ? `(${complaint.location.ward})` : ''}
                </span>
                {complaint.location.landmark && (
                  <>
                    <span>•</span>
                    <span>Landmark: {complaint.location.landmark}</span>
                  </>
                )}
              </div>
            </div>

            {/* Target SLA Deadline Callout */}
            {complaint.target_resolution_date && (
              <div className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs ${
                isOverdue ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-forest-50 border-forest-200 text-forest-900'
              }`}>
                <Clock className="w-4 h-4 shrink-0" />
                <div>
                  <p className="font-bold">Target Resolution SLA</p>
                  <p className="text-[11px]">
                    Due by: {new Date(complaint.target_resolution_date).toLocaleString()}
                  </p>
                </div>
              </div>
            )}

            {/* Citizen photos */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Original Citizen Inspection Photos ({citizenImages.length})
              </p>
              {citizenImages.length === 0 ? (
                <div className="p-4 rounded-xl bg-surface-soft border border-dashed border-slate-200 text-xs text-slate-400 text-center">
                  No photographic evidence provided with report.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {citizenImages.map((img, idx) => (
                    <div key={idx} className="rounded-xl overflow-hidden border border-slate-200 h-36 bg-slate-100">
                      <img src={img} alt={`Citizen photo ${idx + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-surface-soft border border-slate-100 text-xs space-y-1">
              <p className="font-semibold text-navy-900">Citizen Statement</p>
              <p className="text-slate-600 leading-relaxed">{complaint.description}</p>
            </div>
          </Card>
        </div>

        {/* Right Column: Resolution Evidence & Action Form */}
        <div className="lg:col-span-6 space-y-6">
          <Card className="border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-card">
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-navy-900">Field Resolution Report</h3>
                <p className="text-xs text-slate-500">Record proof of work, materials used, and close ticket.</p>
              </div>
              <button
                type="button"
                onClick={handleUseSampleResolution}
                className="text-xs font-bold text-forest-800 hover:text-forest-900 bg-forest-50 hover:bg-forest-100 px-3 py-1.5 rounded-xl border border-forest-200 transition-colors flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5 text-forest-600" />
                <span>Auto-Fill Sample Proof</span>
              </button>
            </div>

            {/* Validation alert */}
            {validationError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{validationError}</span>
              </div>
            )}

            <form onSubmit={handleValidateAndSubmit} className="space-y-4 text-xs">
              {/* Task Status */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Update Task Status
                </label>
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as ComplaintStatus);
                    setValidationError(null);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle cursor-pointer"
                >
                  <option value="in_progress">In Progress (Work underway on-site)</option>
                  <option value="resolved">Resolved (Work completed & verified)</option>
                  <option value="pending">On Hold (Pending heavy machinery/parts)</option>
                </select>
                {status === 'resolved' && (
                  <p className="text-[11px] text-forest-800 mt-1 font-semibold">
                    * Resolution requires completion photo and detailed work notes before submission.
                  </p>
                )}
              </div>

              {/* Photo Evidence URL */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Resolution Evidence Photo URL {status === 'resolved' && <span className="text-rose-600">*</span>}
                </label>
                <input
                  type="text"
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
                />
              </div>

              {evidenceUrl && (
                <div className="rounded-xl overflow-hidden border border-emerald-300 h-44 bg-slate-100 shadow-subtle">
                  <img
                    src={evidenceUrl}
                    alt="Evidence Preview"
                    className="w-full h-full object-cover"
                    onError={() => setValidationError('Invalid image URL. Please check the link.')}
                  />
                </div>
              )}

              {/* Resolution Notes */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Physical Action & Repair Summary {status === 'resolved' && <span className="text-rose-600">*</span>}
                </label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Describe repair actions taken on site, area cleared, contractor details, inspector clearance..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
                />
              </div>

              {/* Materials & Resources Log */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Materials & Machinery Log (Optional)
                </label>
                <input
                  type="text"
                  value={materialsUsed}
                  onChange={(e) => setMaterialsUsed(e.target.value)}
                  placeholder="e.g. 1.2 tons asphalt patch, compacted roller, replacement valve..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  className="w-full justify-center"
                  isLoading={isSubmitting}
                  leftIcon={status === 'resolved' ? <CheckCircle2 className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
                >
                  {status === 'resolved' ? 'Verify & Mark Grievance Resolved' : 'Save Work Progress Updates'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>

      {/* Confirmation Dialog before marking resolved */}
      {confirmCompleteModal && (
        <ConfirmationModal
          isOpen={confirmCompleteModal}
          onClose={() => setConfirmCompleteModal(false)}
          onConfirm={executeSave}
          title={`Confirm Ticket Resolution: ${complaint.ticket_number}`}
          message="You are about to officially mark this municipal grievance as resolved. The photographic evidence and resolution notes will be published to the citizen and recorded in the audit registry."
          confirmText="Confirm Resolution"
          variant="primary"
          isLoading={isSubmitting}
        />
      )}
    </div>
  );
};
