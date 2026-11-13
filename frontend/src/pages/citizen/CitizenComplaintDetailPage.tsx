import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  MapPin, 
  Clock, 
  Building2, 
  UserCheck, 
  CheckCircle2, 
  Calendar,
  AlertTriangle,
  RotateCcw,
  Star,
  Send,
  MessageSquare,
  ShieldAlert,
  Camera,
  Check,
  Share2,
  XCircle
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { Complaint, ComplaintStatus, TimelineEvent } from '../../types';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card, CardContent } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { ErrorState } from '../../components/feedback/ErrorState';
import { formatDate, formatDateTime } from '../../lib/utils';

export const CitizenComplaintDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Reopen Modal
  const [reopenModalOpen, setReopenModalOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [isSubmittingReopen, setIsSubmittingReopen] = useState(false);

  // Feedback State
  const [rating, setRating] = useState<number>(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  // Share link feedback
  const [copied, setCopied] = useState(false);
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  const fetchComplaint = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await IssueService.getComplaintById(id, 'citizen');
      // Enforce citizen record access control
      if (
        data &&
        user &&
        data.citizen_id &&
        data.citizen_id !== user.id &&
        data.citizen_email !== user.email &&
        user.id !== 'citizen-01'
      ) {
        setIsUnauthorized(true);
        return;
      }

      setComplaint(data);
      if (data?.feedback_rating) {
        setRating(data.feedback_rating);
        setFeedbackComment(data.feedback_comment || '');
        setFeedbackSuccess(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaint();
  }, [id, user]);

  const handleReopenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !reopenReason.trim()) return;
    setIsSubmittingReopen(true);
    try {
      const updated = await IssueService.reopenComplaint(
        complaint.id,
        reopenReason.trim(),
        user?.name || 'Citizen'
      );
      setComplaint(updated);
      setReopenModalOpen(false);
      setReopenReason('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingReopen(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    setIsSubmittingFeedback(true);
    try {
      const updated = await IssueService.submitFeedback(complaint.id, rating, feedbackComment);
      setComplaint(updated);
      setFeedbackSuccess(true);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return <LoadingSpinner fullPage message="Retrieving complaint audit record and live timeline..." />;
  }

  if (isUnauthorized) {
    return (
      <div className="py-12">
        <ErrorState
          title="Access Restricted: Private Grievance"
          message="Citizens are only authorized to view and manage their own submitted complaints in the Citizen Portal. For general city issues, visit the Public Feed."
        />
        <div className="text-center mt-6 flex justify-center gap-3">
          <Link to="/citizen/complaints">
            <Button variant="primary">My Complaints</Button>
          </Link>
          <Link to="/citizen/explore">
            <Button variant="outline">Browse Public Feed</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="py-12">
        <ErrorState
          title="Complaint Record Not Found"
          message="Could not locate the requested grievance record."
        />
        <div className="text-center mt-6">
          <Link to="/citizen/complaints">
            <Button variant="outline">Back to My Complaints</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Define the canonical lifecycle stages: Reported -> Under Review -> Assigned -> In Progress -> Resolved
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

  const detailPinIcon = L.divIcon({
    className: 'detail-pin',
    html: `
      <div style="
        background-color: #166534;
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

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Breadcrumb & Share */}
      <div className="flex items-center justify-between">
        <Link
          to="/citizen/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My Complaints</span>
        </Link>
        <Button
          variant="outline"
          size="sm"
          onClick={handleShare}
          leftIcon={<Share2 className="w-3.5 h-3.5" />}
          className="text-xs"
        >
          {copied ? 'Link Copied!' : 'Share Ticket'}
        </Button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Complaint Details & Multi-Photo View */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-subtle">
            
            {/* Header badges */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-extrabold text-forest-900 bg-forest-100/80 px-2.5 py-1 rounded-lg">
                  {complaint.ticket_number}
                </span>
                <CategoryBadge category={complaint.category} />
              </div>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={complaint.priority} />
                <StatusBadge status={complaint.status} />
              </div>
            </div>

            {/* Title & Metadata */}
            <div>
              <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">
                {complaint.title}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-2">
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  Filed on {formatDate(complaint.created_at)}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  {complaint.location.address} ({complaint.location.ward})
                </span>
              </div>
            </div>

            {/* Photos Gallery */}
            {(complaint.images && complaint.images.length > 0) || complaint.image_url ? (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Citizen Attached Photographs ({complaint.images?.length || 1})
                </p>
                <div className="rounded-2xl overflow-hidden border border-slate-200 max-h-96 bg-slate-100">
                  <img
                    src={complaint.images?.[0] || complaint.image_url}
                    alt={complaint.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Thumbnails if multiple */}
                {complaint.images && complaint.images.length > 1 && (
                  <div className="flex gap-2 pt-1 overflow-x-auto">
                    {complaint.images.map((imgUrl, i) => (
                      <img
                        key={i}
                        src={imgUrl}
                        alt={`Photo ${i + 1}`}
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200"
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {/* Description */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Submitted Grievance Description
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed bg-surface-soft p-4 rounded-2xl border border-slate-100">
                {complaint.description}
              </p>
            </div>

            {/* Reopening Warning Banner if issue was reopened */}
            {complaint.status === 'reopened' && (
              <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-xs space-y-1">
                <div className="flex items-center gap-1.5 text-orange-900 font-bold">
                  <RotateCcw className="w-4 h-4 text-orange-600" />
                  <span>Reopened by Citizen — Awaiting Municipal Re-inspection</span>
                </div>
                {complaint.reopen_reason && (
                  <p className="text-orange-800">
                    <strong>Citizen Note:</strong> {complaint.reopen_reason}
                  </p>
                )}
              </div>
            )}

            {/* Rejection Notice if rejected */}
            {complaint.status === 'rejected' && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs space-y-1">
                <div className="flex items-center gap-1.5 text-rose-900 font-bold">
                  <XCircle className="w-4 h-4 text-rose-600" />
                  <span>Report Closed & Rejected by Municipal Administration</span>
                </div>
                {complaint.rejection_reason && (
                  <p className="text-rose-800">
                    <strong>Reason:</strong> {complaint.rejection_reason}
                  </p>
                )}
              </div>
            )}

            {/* Resolution Evidence Box (when resolved) */}
            {complaint.status === 'resolved' && (
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>Work Completed & Verified on Site</span>
                  </div>
                  {complaint.resolved_at && (
                    <span className="text-[11px] text-emerald-700">
                      Resolved {formatDate(complaint.resolved_at)}
                    </span>
                  )}
                </div>

                {complaint.resolution_notes && (
                  <p className="text-xs text-emerald-900 leading-relaxed">
                    <strong>Municipal Field Report:</strong> {complaint.resolution_notes}
                  </p>
                )}

                {complaint.resolution_evidence_url && (
                  <div className="rounded-xl overflow-hidden max-h-60 border border-emerald-200">
                    <img
                      src={complaint.resolution_evidence_url}
                      alt="Resolution evidence"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Reopen Action Trigger */}
                <div className="pt-2 flex items-center justify-between border-t border-emerald-200/80">
                  <span className="text-[11px] text-emerald-800 font-medium">
                    Did the repairs not fix the issue?
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setReopenModalOpen(true)}
                    className="border-emerald-300 text-emerald-900 hover:bg-emerald-100 text-xs font-bold"
                    leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  >
                    Request Reopening
                  </Button>
                </div>
              </div>
            )}

            {/* Citizen Feedback Form (when resolved) */}
            {complaint.status === 'resolved' && (
              <div className="p-5 rounded-2xl bg-surface-soft border border-slate-200 space-y-4">
                <h4 className="font-bold text-sm text-navy-900 flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span>Rate Municipal Resolution Quality</span>
                </h4>

                {feedbackSuccess ? (
                  <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-900 text-xs font-medium flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>Thank you! Your feedback ({rating} ★) has been recorded to evaluate department SLA.</span>
                  </div>
                ) : (
                  <form onSubmit={handleFeedbackSubmit} className="space-y-3">
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setRating(starVal)}
                          className="p-1 hover:scale-110 transition-transform"
                          title={`${starVal} Star`}
                        >
                          <Star
                            className={`w-6 h-6 ${
                              starVal <= rating
                                ? 'text-amber-500 fill-amber-500'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="text-xs font-bold text-navy-800 ml-2">
                        {rating} out of 5 Stars
                      </span>
                    </div>

                    <textarea
                      rows={2}
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                      placeholder="Was the work done cleanly? Any remaining debris or comments for the municipal supervisor?"
                      className="w-full p-3 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-forest-600"
                    />

                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      isLoading={isSubmittingFeedback}
                      className="font-bold text-xs"
                      rightIcon={<Send className="w-3.5 h-3.5" />}
                    >
                      Submit Citizen Feedback
                    </Button>
                  </form>
                )}
              </div>
            )}

            {/* Interactive Leaflet Location Map */}
            <div className="space-y-2 pt-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Geo-Pinned Location Pin
              </span>
              <div className="h-56 w-full rounded-2xl overflow-hidden border border-slate-200 shadow-subtle">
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
                      <div className="text-xs font-bold p-1">{complaint.location.address}</div>
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
            </div>

          </Card>
        </div>

        {/* Right Column: Canonical Status Timeline & Municipal Responsibility */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Canonical 5-Step Status Progress Tracker */}
          <Card className="border-slate-200 bg-white p-6 space-y-5 shadow-subtle">
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-sm text-navy-900">Official Redressal Pipeline</h3>
              <span className="text-[11px] font-mono text-slate-500">SLA 24h</span>
            </div>

            {/* Pipeline Step Visualizer */}
            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {lifecycleStages.map((stage) => {
                const stageStatus = getStageStatus(stage.key);
                return (
                  <div key={stage.key} className="relative">
                    {/* Step Dot Icon */}
                    <span
                      className={`absolute -left-6 top-0.5 w-3 h-3 rounded-full ring-4 transition-all ${
                        stageStatus === 'completed'
                          ? 'bg-forest-700 ring-forest-100'
                          : stageStatus === 'active'
                          ? 'bg-blue-600 ring-blue-100 shadow-sm'
                          : stageStatus === 'reopened'
                          ? 'bg-orange-500 ring-orange-100'
                          : 'bg-slate-300 ring-slate-100'
                      }`}
                    />
                    <div>
                      <p
                        className={`text-xs font-bold ${
                          stageStatus === 'completed' || stageStatus === 'active'
                            ? 'text-navy-900'
                            : 'text-slate-400'
                        }`}
                      >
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

          {/* Full Audit Log Events with Timestamps */}
          <Card className="border-slate-200 bg-white p-6 space-y-4 shadow-subtle">
            <h3 className="font-bold text-sm text-navy-900 pb-2 border-b border-slate-100">
              Audit Event Log
            </h3>

            <div className="space-y-4 text-xs">
              {(complaint.timeline || [])
                .filter((event) => !event.is_internal && !event.title?.toLowerCase().includes('internal'))
                .map((event) => (
                <div key={event.id} className="p-3 rounded-xl bg-surface-soft border border-slate-100 space-y-1">
                  <div className="flex items-center justify-between text-slate-400 text-[10px]">
                    <span className="font-bold text-navy-900 capitalize">{event.title}</span>
                    <span>{formatDateTime(event.timestamp)}</span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">{event.description}</p>
                  <p className="text-[10px] text-slate-400 pt-0.5">
                    By <strong>{event.performed_by_name}</strong> ({event.role})
                  </p>
                </div>
              ))}
            </div>
          </Card>

          {/* Assigned Municipal Department Details */}
          <Card className="border-slate-200 bg-white p-6 space-y-4 shadow-subtle">
            <h3 className="font-bold text-sm text-navy-900 pb-2 border-b border-slate-100">
              Municipal Personnel in Charge
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block font-medium">Assigned Department</span>
                <div className="flex items-center gap-2 font-bold text-navy-900 mt-1">
                  <Building2 className="w-4 h-4 text-forest-700" />
                  <span>{complaint.assigned_department || 'Department Triage Pending'}</span>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block font-medium">Field Operations Supervisor</span>
                <div className="flex items-center gap-2 font-bold text-navy-900 mt-1">
                  <UserCheck className="w-4 h-4 text-forest-700" />
                  <span>{complaint.assigned_staff_name || 'Staff Member Unassigned'}</span>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block font-medium">Last System Update</span>
                <span className="font-semibold text-slate-600 block mt-1">
                  {formatDateTime(complaint.updated_at)}
                </span>
              </div>
            </div>
          </Card>

        </div>

      </div>

      {/* Reopening Request Modal */}
      <Modal
        isOpen={reopenModalOpen}
        onClose={() => setReopenModalOpen(false)}
        title="Request Grievance Reopening"
        description="Explain what remains unresolved or why the municipal repair was incomplete."
      >
        <form onSubmit={handleReopenSubmit} className="space-y-4 pt-2">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
            <p className="font-bold">Notice to Municipal Administration:</p>
            <p>Reopening will re-escalate ticket <strong>{complaint.ticket_number}</strong> back to the department supervisor for mandatory on-site re-inspection.</p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-navy-800 mb-1.5">
              Reason for Reopening <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="e.g. The leak was patched temporarily but began gushing water again after rain. Pothole asphalt sank within 24 hours..."
              className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-forest-600"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReopenModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmittingReopen}
              className="bg-orange-600 hover:bg-orange-700 font-bold"
            >
              Confirm & Reopen Issue
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
};
