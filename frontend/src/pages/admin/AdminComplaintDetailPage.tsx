import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  UserCheck, 
  Building2, 
  CheckCircle2, 
  Save,
  AlertTriangle,
  Clock,
  Send,
  Lock,
  MessageSquare,
  History,
  Tag,
  ShieldAlert,
  Image as ImageIcon,
  ExternalLink
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { IssueService } from '../../services/issues.service';
import { Complaint, ComplaintStatus, ComplaintPriority, ComplaintCategory, ComplaintComment, StaffMember } from '../../types';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card, CardContent } from '../../components/common/Card';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { ErrorState } from '../../components/feedback/ErrorState';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import { Modal } from '../../components/common/Modal';
import { formatDate } from '../../lib/utils';
import { MUNICIPAL_DEPARTMENTS, COMPLAINT_PRIORITIES, COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } from '../../lib/constants';

export const AdminComplaintDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  // Form states
  const [status, setStatus] = useState<ComplaintStatus>('reported');
  const [priority, setPriority] = useState<ComplaintPriority>('medium');
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [deadlinePreset, setDeadlinePreset] = useState<number>(24);
  const [targetDate, setTargetDate] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');

  // Category correction modal
  const [correctCategoryModal, setCorrectCategoryModal] = useState(false);
  const [newCategory, setNewCategory] = useState<ComplaintCategory>('Roads and Footpaths');
  const [categoryCorrectionReason, setCategoryCorrectionReason] = useState('');
  const [isCorrectingCategory, setIsCorrectingCategory] = useState(false);

  // Rejection modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  // Internal Note form state
  const [internalNoteText, setInternalNoteText] = useState('');
  const [isPostingNote, setIsPostingNote] = useState(false);

  // Active photo preview modal
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  const loadData = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const [c, staff] = await Promise.all([
        IssueService.getComplaintById(id),
        IssueService.getStaffMembers(),
      ]);
      if (c) {
        setComplaint(c);
        setStatus(c.status);
        setPriority(c.priority);
        setSelectedStaffId(c.assigned_staff_id || '');
        setResolutionNotes(c.resolution_notes || '');
        if (c.target_resolution_date) {
          setTargetDate(c.target_resolution_date.slice(0, 16));
        } else {
          // Default deadline 24h
          const d = new Date(Date.now() + 24 * 3600 * 1000);
          setTargetDate(d.toISOString().slice(0, 16));
        }
        setNewCategory(c.category);
      }
      setStaffList(staff);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleApplyPreset = (hours: number) => {
    setDeadlinePreset(hours);
    const d = new Date(Date.now() + hours * 3600 * 1000);
    setTargetDate(d.toISOString().slice(0, 16));
  };

  // Commit general updates
  const handleSaveTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    setIsSaving(true);

    try {
      const staff = staffList.find((s) => s.id === selectedStaffId);
      if (staff && (staff.account_status === 'suspended' || staff.status === 'Suspended' || (staff.status as string) === 'suspended')) {
        alert(`Cannot assign tickets to suspended officer ${staff.name}.`);
        setIsSaving(false);
        return;
      }

      const updated = await IssueService.updateComplaint(complaint.id, {
        status,
        priority,
        assigned_staff_id: staff?.id || complaint.assigned_staff_id,
        assigned_staff_name: staff?.name || complaint.assigned_staff_name,
        assigned_department: staff?.department || complaint.assigned_department,
        target_resolution_date: targetDate ? new Date(targetDate).toISOString() : complaint.target_resolution_date,
        resolution_notes: resolutionNotes,
        resolved_at: status === 'resolved' ? new Date().toISOString() : undefined,
      });

      // Also log audit event
      await IssueService.logAuditEvent(
        'Triage Committed',
        `Admin modified status to ${status}, priority ${priority}, assigned to ${staff?.name || 'Unassigned'}`,
        { id: 'admin-01', name: 'Elena Rostova', role: 'admin' },
        { id: updated.id, ticket_number: updated.ticket_number }
      );

      setComplaint(updated);
      setSaveSuccessMessage('Administrative changes committed successfully!');
      setTimeout(() => setSaveSuccessMessage(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  // Reclassify category
  const handleConfirmCorrectCategory = async () => {
    if (!complaint || !categoryCorrectionReason.trim()) return;
    setIsCorrectingCategory(true);
    try {
      const updated = await IssueService.correctCategory(
        complaint.id,
        newCategory,
        categoryCorrectionReason,
        'Elena Rostova'
      );
      setComplaint(updated);
      setCorrectCategoryModal(false);
      setCategoryCorrectionReason('');
      setSaveSuccessMessage(`Category changed to "${newCategory}"!`);
      setTimeout(() => setSaveSuccessMessage(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsCorrectingCategory(false);
    }
  };

  // Rejection
  const handleConfirmReject = async () => {
    if (!complaint || !rejectionReason.trim()) return;
    setIsRejecting(true);
    try {
      const updated = await IssueService.rejectComplaint(
        complaint.id,
        rejectionReason,
        'Elena Rostova'
      );
      setComplaint(updated);
      setStatus('rejected');
      setRejectModalOpen(false);
      setRejectionReason('');
      setSaveSuccessMessage('Grievance marked as Rejected.');
      setTimeout(() => setSaveSuccessMessage(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsRejecting(false);
    }
  };

  // Add internal note
  const handleAddInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !internalNoteText.trim()) return;
    setIsPostingNote(true);
    try {
      await IssueService.addComment(complaint.id, {
        user_id: 'user-admin-01',
        user_name: 'Elena Rostova',
        user_role: 'admin',
        content: internalNoteText.trim(),
        is_internal: true,
      });

      // Reload complaint
      const refreshed = await IssueService.getComplaintById(complaint.id);
      if (refreshed) setComplaint(refreshed);
      setInternalNoteText('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsPostingNote(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading grievance audit file..." />;
  }

  if (!complaint) {
    return (
      <div className="py-12">
        <ErrorState title="Complaint not found" message="Invalid complaint ID or deleted ticket." />
        <div className="text-center mt-4">
          <Link to="/admin/complaints">
            <Button variant="outline">Back to Grievance Registry</Button>
          </Link>
        </div>
      </div>
    );
  }

  const isOverdue = IssueService.isComplaintOverdue(complaint);
  const allImages = complaint.images && complaint.images.length > 0 
    ? complaint.images 
    : complaint.image_url 
    ? [complaint.image_url] 
    : [];

  const detailPinIcon = L.divIcon({
    className: 'detail-pin',
    html: `
      <div style="
        background-color: #176B65;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 2px solid white;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });

  return (
    <div className="space-y-6">
      {/* Top back navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/admin/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Grievance Registry</span>
        </Link>
        {isOverdue && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>SLA TARGET BREACHED</span>
          </span>
        )}
      </div>

      {saveSuccessMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveSuccessMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Complaint Details & Verification Gallery */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-subtle">
            {/* Header badges */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-forest-900 bg-forest-100/70 px-2.5 py-1 rounded-lg border border-forest-200/50">
                  {complaint.ticket_number}
                </span>
                <CategoryBadge category={complaint.category} />
                <button
                  type="button"
                  onClick={() => setCorrectCategoryModal(true)}
                  className="text-[11px] font-bold text-forest-800 hover:underline flex items-center gap-1 ml-1"
                  title="Reclassify Category"
                >
                  <Tag className="w-3 h-3" />
                  <span>Correct</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={complaint.priority} />
                <StatusBadge status={complaint.status} />
              </div>
            </div>

            {/* Title & Metadata */}
            <div>
              <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight leading-snug">
                {complaint.title}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-2.5">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  Filed on {formatDate(complaint.created_at)}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {complaint.location.address} {complaint.location.ward ? `(${complaint.location.ward})` : ''}
                </span>
              </div>
            </div>

            {/* Photo Evidence Gallery */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Citizen Evidence Photos ({allImages.length})</span>
                </h3>
                <span className="text-[11px] text-slate-400">Click photo to zoom</span>
              </div>

              {allImages.length === 0 ? (
                <div className="p-6 rounded-2xl bg-surface-soft border border-dashed border-slate-200 text-center text-xs text-slate-400">
                  No photographic evidence submitted with this report.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {allImages.map((img, idx) => (
                    <div
                      key={idx}
                      onClick={() => setPreviewPhoto(img)}
                      className="group relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-32 cursor-pointer shadow-subtle hover:border-forest-600 transition-all"
                    >
                      <img src={img} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      <div className="absolute inset-0 bg-navy-950/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <ExternalLink className="w-4 h-4 text-white drop-shadow" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Geographic Inspection Map */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-forest-700" />
                  <span>Geographic Location & Field Coordinates</span>
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  {complaint.location.lat.toFixed(5)}, {complaint.location.lng.toFixed(5)}
                </span>
              </div>
              <div className="h-56 w-full rounded-2xl overflow-hidden border border-slate-200 shadow-subtle">
                <MapContainer
                  center={[complaint.location.lat, complaint.location.lng]}
                  zoom={15}
                  scrollWheelZoom={false}
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <Marker
                    position={[complaint.location.lat, complaint.location.lng]}
                    icon={detailPinIcon}
                  >
                    <Popup>
                      <div className="text-xs font-bold p-1">
                        <p className="font-mono text-forest-800">{complaint.ticket_number}</p>
                        <p className="font-medium text-navy-900 mt-0.5">{complaint.title}</p>
                        <p className="font-normal text-slate-500 mt-0.5">{complaint.location.address}</p>
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
            </div>

            {/* Resolution Evidence (if resolved) */}
            {complaint.resolution_evidence_url && (
              <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Field Resolution Evidence</span>
                  </p>
                  <span className="text-[11px] text-emerald-700">Verified by Field Staff</span>
                </div>
                <div
                  onClick={() => setPreviewPhoto(complaint.resolution_evidence_url!)}
                  className="rounded-xl overflow-hidden border border-emerald-200 h-44 cursor-pointer hover:opacity-95"
                >
                  <img src={complaint.resolution_evidence_url} alt="Resolution evidence" className="w-full h-full object-cover" />
                </div>
                {complaint.resolution_notes && (
                  <p className="text-xs text-emerald-950 leading-relaxed pt-1">
                    <strong>Completion Notes:</strong> {complaint.resolution_notes}
                  </p>
                )}
              </div>
            )}

            {/* Description */}
            <div className="space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Citizen Statement & Defect Context
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-surface-soft p-4 rounded-2xl border border-slate-100">
                {complaint.description}
              </p>
            </div>

            {/* Reporting Citizen info */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
              <div>
                <p className="font-bold text-navy-900">{complaint.citizen_name}</p>
                <p className="text-slate-500 text-[11px]">{complaint.citizen_email || 'No email registered'}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white text-slate-700 border border-slate-200">
                Verified Citizen
              </span>
            </div>
          </Card>

          {/* Internal Notes & Discussion Thread */}
          <Card className="border-slate-200 bg-white p-6 space-y-4 shadow-subtle">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-navy-900">Internal Operational Notes</h3>
              </div>
              <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                Restricted to Admin & Staff
              </span>
            </div>

            {/* Notes List */}
            <div className="space-y-3">
              {(!complaint.comments || complaint.comments.filter((c) => c.is_internal).length === 0) ? (
                <p className="text-xs text-slate-400 italic py-2">
                  No internal team notes recorded for this ticket yet.
                </p>
              ) : (
                complaint.comments
                  .filter((c) => c.is_internal)
                  .map((comment) => (
                    <div key={comment.id} className="p-3 rounded-xl bg-amber-50/40 border border-amber-100 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-navy-900">
                          {comment.user_name}{' '}
                          <span className="text-[10px] text-slate-500 font-normal">({comment.user_role})</span>
                        </span>
                        <span className="text-[10px] text-slate-400">{formatDate(comment.created_at)}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{comment.content}</p>
                    </div>
                  ))
              )}
            </div>

            {/* Add Note Form */}
            <form onSubmit={handleAddInternalNote} className="pt-2 flex items-center gap-2">
              <input
                type="text"
                value={internalNoteText}
                onChange={(e) => setInternalNoteText(e.target.value)}
                placeholder="Add confidential note (e.g. contractor contact, asphalt delivery delay)..."
                className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-forest-600"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isPostingNote}
                disabled={!internalNoteText.trim()}
                leftIcon={<Send className="w-3.5 h-3.5" />}
              >
                Post Note
              </Button>
            </form>
          </Card>

          {/* Timeline & Audit History */}
          <Card className="border-slate-200 bg-white p-6 space-y-4 shadow-subtle">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <History className="w-4 h-4 text-forest-800" />
              <h3 className="text-sm font-bold text-navy-900">Audit History & Event Log</h3>
            </div>

            <div className="space-y-4">
              {complaint.timeline?.map((ev, idx) => (
                <div key={ev.id || idx} className="flex items-start gap-3 text-xs">
                  <div className="w-2 h-2 rounded-full bg-forest-700 mt-1.5 shrink-0" />
                  <div className="space-y-0.5 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-navy-900">{ev.title}</p>
                      <span className="text-[10px] text-slate-400">{formatDate(ev.timestamp)}</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed text-[11px]">{ev.description}</p>
                    <p className="text-[10px] text-slate-400">By {ev.performed_by_name} ({ev.role})</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Column: Administrative Triage & Workforce Action Panel */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="border-slate-200 bg-white p-6 sm:p-7 space-y-6 shadow-card sticky top-20">
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-navy-900">Administrative Action Panel</h3>
                <p className="text-xs text-slate-500">Update status, allocate staff, and calibrate SLA.</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRejectModalOpen(true)}
                className="text-rose-600 hover:bg-rose-50 text-xs font-bold"
              >
                Reject Report
              </Button>
            </div>

            <form onSubmit={handleSaveTriage} className="space-y-4 text-xs">
              {/* Status Selector */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Workflow Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ComplaintStatus)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle cursor-pointer"
                >
                  <option value="reported">Reported (Fresh Grievance)</option>
                  <option value="under_review">Under Municipal Review</option>
                  <option value="assigned">Assigned to Department / Staff</option>
                  <option value="in_progress">In Progress (Field Dispatched)</option>
                  <option value="resolved">Resolved & Closed</option>
                  <option value="rejected">Rejected / Invalid</option>
                </select>
              </div>

              {/* Priority Escalation */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Priority Escalation
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle cursor-pointer"
                >
                  {COMPLAINT_PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label} Severity
                    </option>
                  ))}
                </select>
              </div>

              {/* Staff Assignment Dropdown */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Assign Field Staff Officer
                </label>
                <select
                  value={selectedStaffId}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle cursor-pointer"
                >
                  <option value="">-- Select Field Engineer --</option>
                  {staffList.map((s) => {
                    const isSusp = s.account_status === 'suspended' || s.status === 'Suspended' || (s.status as string) === 'suspended';
                    return (
                      <option key={s.id} value={s.id} disabled={isSusp}>
                        {s.name} • {s.department} {isSusp ? '— [SUSPENDED - CANNOT ASSIGN]' : `(${s.activeTicketsCount} active jobs)`}
                      </option>
                    );
                  })}
                </select>
                {selectedStaffId && (
                  <p className="text-[11px] text-forest-800 mt-1 font-semibold">
                    Department will be set to:{' '}
                    {staffList.find((s) => s.id === selectedStaffId)?.department}
                  </p>
                )}
              </div>

              {/* SLA Target Deadline */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Target Resolution Deadline (SLA)
                </label>
                <div className="flex items-center gap-1.5 mb-2">
                  {[
                    { label: '12h', hours: 12 },
                    { label: '24h', hours: 24 },
                    { label: '48h', hours: 48 },
                    { label: '72h', hours: 72 },
                  ].map((p) => (
                    <button
                      key={p.hours}
                      type="button"
                      onClick={() => handleApplyPreset(p.hours)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                        deadlinePreset === p.hours
                          ? 'bg-forest-800 text-white border-forest-800'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      +{p.label}
                    </button>
                  ))}
                </div>
                <input
                  type="datetime-local"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
                />
              </div>

              {/* Resolution Notes / Instructions */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Official Instructions / Resolution Log
                </label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Field instructions, required machinery, contractor mandate..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  className="w-full justify-center"
                  isLoading={isSaving}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  Commit Triage Updates
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>

      {/* Correct Category Modal Dialog */}
      {correctCategoryModal && (
        <Modal
          isOpen={correctCategoryModal}
          onClose={() => setCorrectCategoryModal(false)}
          title="Reclassify Grievance Category"
          description="Update the category if the citizen misidentified the civic issue. This will adjust the default department and SLA."
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-navy-900 mb-1">New Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ComplaintCategory)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              >
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-navy-900 mb-1">Reason for Reclassification</label>
              <textarea
                rows={3}
                required
                value={categoryCorrectionReason}
                onChange={(e) => setCategoryCorrectionReason(e.target.value)}
                placeholder="e.g. Issue involves drainage block under footpath rather than surface asphalt damage..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" onClick={() => setCorrectCategoryModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmCorrectCategory}
                isLoading={isCorrectingCategory}
                disabled={!categoryCorrectionReason.trim()}
              >
                Save Category
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Rejection Modal Dialog */}
      {rejectModalOpen && (
        <ConfirmationModal
          isOpen={rejectModalOpen}
          onClose={() => setRejectModalOpen(false)}
          onConfirm={handleConfirmReject}
          title={`Reject Grievance ${complaint.ticket_number}`}
          message="Are you certain you want to reject this complaint? Please state a clear administrative reason so the citizen understands why their report cannot be addressed."
          confirmText="Confirm Rejection"
          variant="danger"
          isLoading={isRejecting}
        >
          <div className="pt-3 space-y-2">
            <label className="block text-xs font-bold text-navy-900">
              Rejection Rationale (Mandatory)
            </label>
            <textarea
              rows={3}
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Private gated community jurisdiction; duplicate of complaint CF-2025-102; unverified GPS location..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>
        </ConfirmationModal>
      )}

      {/* Photo Preview Modal */}
      {previewPhoto && (
        <Modal
          isOpen={!!previewPhoto}
          onClose={() => setPreviewPhoto(null)}
          title="Evidence Photo Inspection"
          maxWidth="2xl"
        >
          <div className="rounded-xl overflow-hidden bg-slate-900 max-h-[70vh] flex items-center justify-center">
            <img src={previewPhoto} alt="Evidence inspection" className="max-h-full max-w-full object-contain" />
          </div>
        </Modal>
      )}
    </div>
  );
};
