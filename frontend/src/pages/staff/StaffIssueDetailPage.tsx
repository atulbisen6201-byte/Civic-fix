import React, { useState, useEffect, useRef } from 'react';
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
  ShieldAlert,
  Check,
  AlertCircle,
  Building2,
  Play,
  MessageSquare,
  Lock,
  PlusCircle,
  FileText,
  UserCheck
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { StorageService } from '../../services/storage.service';
import { Complaint, ComplaintStatus, TimelineEvent } from '../../types';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { ErrorState } from '../../components/feedback/ErrorState';
import { formatDate, formatDateTime } from '../../lib/utils';

export const StaffIssueDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmCompleteModal, setConfirmCompleteModal] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Field status & resolution inputs
  const [status, setStatus] = useState<ComplaintStatus>('in_progress');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [materialsUsed, setMaterialsUsed] = useState('');

  // Storage file upload state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Progress Update Modal state
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [progressTitle, setProgressTitle] = useState('');
  const [progressNote, setProgressNote] = useState('');
  const [progressAttachmentUrl, setProgressAttachmentUrl] = useState('');
  const [isSubmittingProgress, setIsSubmittingProgress] = useState(false);

  // Internal Operational Note state
  const [internalNoteText, setInternalNoteText] = useState('');
  const [isSubmittingInternalNote, setIsSubmittingInternalNote] = useState(false);
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  const fetchComplaint = async () => {
    if (!id) return;
    try {
      const data = await IssueService.getComplaintById(id, 'staff');
      if (data) {
        // Enforce staff authorization: Must be assigned officer or belong to complaint's department
        const staffName = user?.name || 'Vikram Patel';
        const staffDept = user?.department || 'Public Works Department (PWD)';
        const isAssignedDirectly =
          data.assigned_staff_id === user?.id ||
          (user?.id === 'staff-01' && data.assigned_staff_id === 'user-staff-01') ||
          (user?.id === 'staff-02' && data.assigned_staff_id === 'user-staff-02') ||
          (data.assigned_staff_name && data.assigned_staff_name === staffName);

        // If explicitly assigned to another officer, deny unauthorized staff access
        const isAssignedToOther =
          (data.assigned_staff_id && !isAssignedDirectly) ||
          (data.assigned_staff_name && data.assigned_staff_name !== staffName);

        const isUnassignedDeptTask =
          !data.assigned_staff_id && !data.assigned_staff_name && data.assigned_department === staffDept;

        if (user?.role === 'staff' && (isAssignedToOther || (!isAssignedDirectly && !isUnassignedDeptTask))) {
          setIsUnauthorized(true);
          return;
        }

        setComplaint(data);
        setStatus(data.status === 'reported' || data.status === 'under_review' ? 'in_progress' : data.status);
        setResolutionNotes(data.resolution_notes || '');
        setEvidenceUrl(data.resolution_evidence_url || '');
      }
    } catch (err) {
      console.warn('Error fetching issue:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaint();
  }, [id, user]);

  // One-click Start Work on Site
  const handleStartWork = async () => {
    if (!complaint) return;
    setIsSubmitting(true);
    try {
      const updated = await IssueService.startWork(complaint.id, {
        id: user?.id || 'staff-01',
        name: user?.name || 'Vikram Patel',
        department: user?.department || 'Public Works Department (PWD)',
      });
      setComplaint(updated);
      setStatus('in_progress');
      setSuccessBanner('Field work started! Ticket marked In Progress and citizen notified.');
      setTimeout(() => setSuccessBanner(null), 3500);
    } catch (err) {
      console.warn(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Upload resolution proof photograph using StorageService to 'issue-evidence' bucket
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    const validation = StorageService.validateImageFile(file);
    if (!validation.isValid) {
      setUploadError(validation.error || 'Invalid file format or size exceeds 10MB.');
      return;
    }

    setIsUploadingPhoto(true);
    setUploadProgress(15);
    try {
      const result = await StorageService.uploadIssueImage(
        file,
        user?.id,
        'resolutions',
        (p) => setUploadProgress(p)
      );
      setEvidenceUrl(result.url);
      setValidationError(null);
    } catch (err: any) {
      console.warn('Resolution upload error:', err);
      setUploadError(err.message || 'Failed to upload photo. Please retry or enter image URL.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Submit Progress Milestone
  const handleProgressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !progressTitle.trim() || !progressNote.trim()) return;

    setIsSubmittingProgress(true);
    try {
      const updated = await IssueService.recordProgressUpdate(
        complaint.id,
        progressTitle.trim(),
        progressNote.trim(),
        {
          id: user?.id || 'staff-01',
          name: user?.name || 'Vikram Patel',
          department: user?.department || 'Public Works Department (PWD)',
        },
        progressAttachmentUrl.trim() || undefined
      );

      setComplaint(updated);
      setProgressModalOpen(false);
      setProgressTitle('');
      setProgressNote('');
      setProgressAttachmentUrl('');
      setSuccessBanner('Progress update milestone recorded and logged to audit trail.');
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err) {
      console.warn(err);
    } finally {
      setIsSubmittingProgress(false);
    }
  };

  // Submit Internal Operational Note
  const handleInternalNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !internalNoteText.trim()) return;

    setIsSubmittingInternalNote(true);
    try {
      const updated = await IssueService.addInternalNote(
        complaint.id,
        internalNoteText.trim(),
        {
          id: user?.id || 'staff-01',
          name: user?.name || 'Vikram Patel',
          department: user?.department || 'Public Works Department (PWD)',
        }
      );

      setComplaint(updated);
      setInternalNoteText('');
      setSuccessBanner('Internal operational note saved (restricted to staff & admin).');
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err) {
      console.warn(err);
    } finally {
      setIsSubmittingInternalNote(false);
    }
  };

  // Submit status update / resolution
  const handleValidateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (status === 'resolved') {
      if (!evidenceUrl.trim()) {
        setValidationError('A resolution proof photograph is mandatory before marking this ticket resolved. Please upload or input photographic proof.');
        return;
      }
      if (!resolutionNotes.trim() || resolutionNotes.trim().length < 15) {
        setValidationError('Resolution notes are mandatory and must be at least 15 characters long detailing the repair work done on site.');
        return;
      }
      setConfirmCompleteModal(true);
      return;
    }

    executeSave();
  };

  const executeSave = async () => {
    if (!complaint) return;
    setIsSubmitting(true);
    setValidationError(null);

    try {
      const fullNotes = materialsUsed.trim()
        ? `${resolutionNotes.trim()} (Materials/Equipment: ${materialsUsed.trim()})`
        : resolutionNotes.trim();

      const updated = await IssueService.updateComplaint(complaint.id, {
        status,
        resolution_notes: fullNotes,
        resolution_evidence_url: evidenceUrl.trim(),
        resolved_at: status === 'resolved' ? new Date().toISOString() : undefined,
        assigned_staff_name: user?.name || 'Vikram Patel',
      });

      await IssueService.logAuditEvent(
        status === 'resolved' ? 'Resolution Submitted & Closed' : 'Field Progress Status Updated',
        `Field officer ${user?.name || 'Vikram Patel'} updated ticket to ${status}. Notes: ${fullNotes.slice(0, 70)}...`,
        { id: user?.id || 'staff-01', name: user?.name || 'Vikram Patel', role: 'staff' },
        { id: updated.id, ticket_number: updated.ticket_number }
      );

      setComplaint(updated);
      setConfirmCompleteModal(false);
      setSuccessBanner(
        status === 'resolved'
          ? 'Work order resolved and closed with proof! Citizen notified.'
          : 'Status updated successfully!'
      );

      if (status === 'resolved') {
        setTimeout(() => {
          navigate('/staff/assigned-issues');
        }, 1500);
      }
    } catch (err: any) {
      console.error(err);
      setValidationError(err.message || 'Failed to update work order. Please check network and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUseSampleResolution = () => {
    setEvidenceUrl('https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80');
    setStatus('resolved');
    setResolutionNotes('On-site repairs completed by municipal engineering squad. Quality clearance verified and safety perimeter demobilized.');
    setMaterialsUsed('1.4 metric tons hot-mix bitumen, vibrating roller, sealant.');
    setValidationError(null);
  };

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading field work order..." />;
  }

  if (isUnauthorized) {
    return (
      <div className="py-12">
        <ErrorState
          title="Access Restricted: Department Jurisdiction"
          message="Staff officers are only authorized to manage work orders assigned to them or within their department. You do not have clearance for this issue."
        />
        <div className="text-center mt-6">
          <Link to="/staff/assigned-issues">
            <Button variant="primary">Return to Assigned Queue</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="py-12">
        <ErrorState title="Work order not found" message="This work order is not available or has been reassigned." />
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
  });

  const lifecycleStages = [
    { key: 'reported', label: 'Reported' },
    { key: 'under_review', label: 'Under Review' },
    { key: 'assigned', label: 'Assigned' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'resolved', label: 'Resolved' },
  ];

  const getStageStatus = (stageKey: string) => {
    const order = ['reported', 'under_review', 'assigned', 'in_progress', 'resolved'];
    const currentStatusNormalized = complaint.status === 'pending' ? 'under_review' : complaint.status;
    const currentIndex = order.indexOf(currentStatusNormalized);
    const targetIndex = order.indexOf(stageKey);

    if (complaint.status === 'rejected') {
      if (stageKey === 'reported') return 'completed';
      return 'rejected';
    }
    if (complaint.status === 'reopened') {
      return 'reopened';
    }
    if (targetIndex < currentIndex || (complaint.status === 'resolved' && targetIndex <= currentIndex)) {
      return 'completed';
    }
    if (targetIndex === currentIndex) {
      return 'active';
    }
    return 'pending';
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top back navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/staff/assigned-issues"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Assigned Work Queue</span>
        </Link>

        {complaint.status === 'assigned' && (
          <Button
            variant="primary"
            size="sm"
            onClick={handleStartWork}
            isLoading={isSubmitting}
            leftIcon={<Play className="w-3.5 h-3.5" />}
            className="text-xs font-bold bg-blue-600 hover:bg-blue-700"
          >
            Start Work on Site
          </Button>
        )}
      </div>

      {successBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2 animate-in fade-in shadow-subtle">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Main Grid: Details + Map + Timeline on Left; Resolution & Operational Notes on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Complaint Details, Citizen Photos, Leaflet Map, & Timeline */}
        <div className="lg:col-span-6 space-y-6">
          <Card className="border-slate-200 bg-white p-6 space-y-5 shadow-subtle">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-forest-900 bg-forest-100/70 px-2.5 py-1 rounded-lg border border-forest-200/50">
                  {complaint.ticket_number}
                </span>
                {isOverdue && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 animate-pulse flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" />
                    <span>OVERDUE SLA</span>
                  </span>
                )}
                <CategoryBadge category={complaint.category} />
              </div>
              <div className="flex items-center gap-1.5">
                <PriorityBadge priority={complaint.priority} />
                <StatusBadge status={complaint.status} />
              </div>
            </div>

            {/* Title & Metadata */}
            <div>
              <h1 className="text-xl font-extrabold text-navy-900 tracking-tight leading-snug">
                {complaint.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-2">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  Filed: {formatDate(complaint.created_at)}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-forest-700" />
                  {complaint.assigned_department || 'Municipal Dept'}
                </span>
              </div>
            </div>

            {/* SLA Deadline Banner */}
            {complaint.target_resolution_date && (
              <div className={`p-3.5 rounded-2xl border flex items-center gap-3 text-xs ${
                isOverdue ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-forest-50 border-forest-200 text-forest-900'
              }`}>
                <Clock className={`w-5 h-5 shrink-0 ${isOverdue ? 'text-rose-600' : 'text-forest-700'}`} />
                <div className="flex-1">
                  <p className="font-extrabold text-[12px]">
                    {isOverdue ? 'Mandated SLA Breached' : 'Target Resolution SLA Deadline'}
                  </p>
                  <p className="text-[11px] mt-0.5 opacity-90">
                    Mandated deadline: {new Date(complaint.target_resolution_date).toLocaleString()}
                  </p>
                </div>
              </div>
            )}

            {/* Citizen Statement */}
            <div className="p-4 rounded-xl bg-surface-soft border border-slate-100 text-xs space-y-1">
              <div className="flex items-center justify-between text-slate-500 text-[11px]">
                <span className="font-bold text-navy-900">Citizen Description</span>
                <span>Citizen: {complaint.citizen_name}</span>
              </div>
              <p className="text-slate-700 leading-relaxed pt-1">{complaint.description}</p>
            </div>

            {/* Citizen Attached Photographs */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Citizen Attached Photographs ({citizenImages.length})
              </p>
              {citizenImages.length === 0 ? (
                <div className="p-4 rounded-xl bg-surface-soft border border-dashed border-slate-200 text-xs text-slate-400 text-center">
                  No photographic evidence provided with initial report.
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

            {/* Interactive Leaflet Location Map & Coordinates */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Location & Map Coordinates
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  {complaint.location.lat.toFixed(4)}, {complaint.location.lng.toFixed(4)}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-surface-soft border border-slate-100 text-xs text-slate-700 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-forest-700 shrink-0" />
                <span className="truncate">
                  {complaint.location.address} {complaint.location.ward ? `(${complaint.location.ward})` : ''}
                </span>
              </div>

              <div className="h-52 w-full rounded-2xl overflow-hidden border border-slate-200 shadow-subtle">
                <MapContainer
                  center={[complaint.location.lat, complaint.location.lng]}
                  zoom={14}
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
                        <p>{complaint.ticket_number}</p>
                        <p className="font-normal text-slate-600 mt-0.5">{complaint.location.address}</p>
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
            </div>

          </Card>

          {/* Visual Redressal Status Pipeline */}
          <Card className="border-slate-200 bg-white p-6 space-y-5 shadow-subtle">
            <h3 className="font-bold text-sm text-navy-900 pb-2 border-b border-slate-100">
              Official Redressal Pipeline
            </h3>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {lifecycleStages.map((stage) => {
                const stageStatus = getStageStatus(stage.key);
                return (
                  <div key={stage.key} className="relative">
                    <span
                      className={`absolute -left-6 top-0.5 w-3 h-3 rounded-full ring-4 transition-all ${
                        stageStatus === 'completed'
                          ? 'bg-forest-700 ring-forest-50'
                          : stageStatus === 'active'
                          ? 'bg-blue-600 ring-blue-50 animate-ping'
                          : stageStatus === 'reopened'
                          ? 'bg-orange-500 ring-orange-50'
                          : 'bg-slate-300 ring-slate-100'
                      }`}
                    />
                    <div>
                      <p className={`text-xs font-bold ${
                        stageStatus === 'completed' || stageStatus === 'active'
                          ? 'text-navy-900'
                          : 'text-slate-400'
                      }`}>
                        {stage.label}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {stage.key === 'reported' && `Filed on ${formatDate(complaint.created_at)}`}
                        {stage.key === 'under_review' && (complaint.status !== 'reported' ? 'Triage verified' : 'Pending inspection')}
                        {stage.key === 'assigned' && (complaint.assigned_department || 'Routing in queue')}
                        {stage.key === 'in_progress' && (complaint.assigned_staff_name ? `Field crew: ${complaint.assigned_staff_name}` : 'Awaiting crew')}
                        {stage.key === 'resolved' && (complaint.status === 'resolved' ? 'Closed with proof' : 'Pending work verification')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Complaint Timeline Audit Events */}
          <Card className="border-slate-200 bg-white p-6 space-y-4 shadow-subtle">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm text-navy-900">Complaint Timeline Events</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setProgressModalOpen(true)}
                leftIcon={<PlusCircle className="w-3.5 h-3.5 text-forest-700" />}
                className="text-xs font-bold"
              >
                Record Progress
              </Button>
            </div>

            <div className="space-y-3 text-xs">
              {(complaint.timeline || []).map((event) => (
                <div key={event.id} className="p-3 rounded-xl bg-surface-soft border border-slate-100 space-y-1">
                  <div className="flex items-center justify-between text-slate-400 text-[10px]">
                    <span className="font-bold text-navy-900 capitalize">{event.title}</span>
                    <span>{formatDateTime(event.timestamp)}</span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">{event.description}</p>
                  {event.attachment_url && (
                    <div className="mt-1 rounded-lg overflow-hidden border border-slate-200 max-h-36">
                      <img src={event.attachment_url} alt="Attachment" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <p className="text-[10px] text-slate-400 pt-0.5">
                    By <strong>{event.performed_by_name}</strong> ({event.role})
                  </p>
                </div>
              ))}
            </div>
          </Card>

        </div>

        {/* Right Column: Work Progress Controls, Resolution Submission, and Internal Operational Notes */}
        <div className="lg:col-span-6 space-y-6">

          {/* Card 1: Resolution Submission & Status Update */}
          <Card className="border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-card">
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-navy-900">Field Resolution & Status</h3>
                <p className="text-xs text-slate-500">Update status, upload resolution proof photo, and close ticket.</p>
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
                  Complaint Status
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
                    * Resolution requires completion photo proof and detailed work notes before submission.
                  </p>
                )}
              </div>

              {/* Photo Evidence Upload (Supabase Storage bucket 'issue-evidence') */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Resolution Proof Photograph {status === 'resolved' && <span className="text-rose-600">*</span>}
                </label>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                />

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    isLoading={isUploadingPhoto}
                    leftIcon={<Upload className="w-3.5 h-3.5" />}
                    className="text-xs font-bold"
                  >
                    Upload Photo Proof
                  </Button>
                  <input
                    type="text"
                    value={evidenceUrl}
                    onChange={(e) => setEvidenceUrl(e.target.value)}
                    placeholder="Or paste photographic proof URL..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
                  />
                </div>

                {isUploadingPhoto && (
                  <div className="mt-2 space-y-1">
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-forest-600 h-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Uploading to Supabase Storage ({uploadProgress}%)...
                    </span>
                  </div>
                )}

                {uploadError && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{uploadError}</p>
                )}
              </div>

              {/* Evidence Preview */}
              {evidenceUrl && (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Uploaded Proof Preview
                  </span>
                  <div className="rounded-xl overflow-hidden border border-emerald-300 h-44 bg-slate-100 shadow-subtle">
                    <img
                      src={evidenceUrl}
                      alt="Evidence Preview"
                      className="w-full h-full object-cover"
                      onError={() => setValidationError('Invalid image URL. Please check the link or re-upload.')}
                    />
                  </div>
                </div>
              )}

              {/* Resolution Notes */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Resolution Summary & Physical Actions Taken {status === 'resolved' && <span className="text-rose-600">*</span>}
                </label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Detail repair actions taken on site, clearing of debris, contractor clearance, and inspection confirmation..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
                />
              </div>

              {/* Materials & Resources Log */}
              <div>
                <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Materials, Machinery & Crew Log (Optional)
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
                  {status === 'resolved' ? 'Verify & Submit Resolution Proof' : 'Save Work Progress Updates'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Card 2: Internal Operational Notes (Staff & Admin Only) */}
          <Card className="border-slate-200 bg-white p-6 space-y-4 shadow-subtle">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Lock className="w-4 h-4 text-slate-500" />
              <div>
                <h3 className="font-bold text-sm text-navy-900">Internal Operational Notes</h3>
                <p className="text-[11px] text-slate-500">Restricted internal log. Not visible on public citizen portal.</p>
              </div>
            </div>

            <form onSubmit={handleInternalNoteSubmit} className="space-y-3">
              <textarea
                rows={2}
                value={internalNoteText}
                onChange={(e) => setInternalNoteText(e.target.value)}
                placeholder="Log internal crew observations, supplier delays, or coordination notes..."
                className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  isLoading={isSubmittingInternalNote}
                  disabled={!internalNoteText.trim()}
                  leftIcon={<MessageSquare className="w-3.5 h-3.5" />}
                  className="text-xs font-bold"
                >
                  Save Internal Note
                </Button>
              </div>
            </form>

            {/* Existing internal comments list */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              {complaint.comments && complaint.comments.filter(c => c.is_internal).length > 0 ? (
                complaint.comments.filter(c => c.is_internal).map((comm) => (
                  <div key={comm.id} className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/70 text-xs space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-amber-900 font-bold">
                      <span className="flex items-center gap-1">
                        <Lock className="w-3 h-3 text-amber-700" />
                        <span>{comm.user_name} ({comm.user_role})</span>
                      </span>
                      <span className="text-amber-700/80 font-normal">{formatDateTime(comm.created_at)}</span>
                    </div>
                    <p className="text-amber-950 text-[11px] leading-relaxed">{comm.content}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 italic">No internal operational notes logged yet.</p>
              )}
            </div>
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
          message="You are about to officially mark this municipal grievance as resolved. The photographic proof and resolution notes will be recorded in the audit registry and published to the reporting citizen."
          confirmText="Confirm & Close Ticket"
          variant="primary"
          isLoading={isSubmitting}
        />
      )}

      {/* Record Progress Milestone Modal */}
      <Modal
        isOpen={progressModalOpen}
        onClose={() => setProgressModalOpen(false)}
        title="Record Field Progress Milestone"
        description="Add an on-site milestone update without closing the grievance."
      >
        <form onSubmit={handleProgressSubmit} className="space-y-4 pt-2 text-xs">
          <div>
            <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1">
              Milestone Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={progressTitle}
              onChange={(e) => setProgressTitle(e.target.value)}
              placeholder="e.g. Excavation Complete, Surface Prepared..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-forest-600"
            />
          </div>

          <div>
            <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1">
              Progress Notes <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={progressNote}
              onChange={(e) => setProgressNote(e.target.value)}
              placeholder="Explain physical work accomplished so far, pending curing or parts..."
              className="w-full p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-forest-600"
            />
          </div>

          <div>
            <label className="block font-bold uppercase tracking-wider text-navy-800 mb-1">
              Optional Milestone Photo URL
            </label>
            <input
              type="text"
              value={progressAttachmentUrl}
              onChange={(e) => setProgressAttachmentUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-forest-600"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setProgressModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmittingProgress}
              className="font-bold"
            >
              Save Milestone Update
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
};

export default StaffIssueDetailPage;
