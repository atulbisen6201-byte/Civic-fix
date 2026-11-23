import React, { useState, useEffect } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  ArrowLeft, 
  MapPin, 
  Clock, 
  ThumbsUp, 
  Building2, 
  UserCheck, 
  CheckCircle2, 
  Share2,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { IssueService } from '../../services/issues.service';
import { Complaint } from '../../types';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card, CardContent } from '../../components/common/Card';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner';
import { ErrorState } from '../../components/feedback/ErrorState';
import { formatDate, formatDateTime } from '../../lib/utils';

export const IssueDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isCitizenPortal = location.pathname.startsWith('/citizen');
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (id) {
      IssueService.getComplaintById(id).then((data) => {
        setComplaint(data);
        setIsLoading(false);
      });
    }
  }, [id]);

  const handleUpvote = async () => {
    if (!complaint) return;
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      return;
    }
    const updated = await IssueService.toggleUpvote(complaint.id);
    setComplaint(updated);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading complaint timeline and evidence..." />;
  }

  if (!complaint) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <ErrorState
          title="Complaint not found"
          message="The requested complaint ID does not exist or may have been archived."
        />
        <div className="text-center mt-6">
          <Link to={isCitizenPortal ? "/citizen/explore" : "/explore"}>
            <Button variant="outline">Back to Explore Complaints</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Back button and breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          to={isCitizenPortal ? "/citizen/explore" : "/explore"}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Complaints</span>
        </Link>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleShare}
            leftIcon={<Share2 className="w-3.5 h-3.5" />}
          >
            {copied ? 'Link Copied!' : 'Share'}
          </Button>
        </div>
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Complaint Details & Timeline */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-subtle">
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

            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
                {complaint.title}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-3">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  Reported on {formatDate(complaint.created_at)}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  {complaint.location.address} ({complaint.location.ward})
                </span>
              </div>
            </div>

            {/* Photo Evidence */}
            {complaint.image_url && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Citizen Uploaded Photographic Evidence
                </p>
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 max-h-96">
                  <img
                    src={complaint.image_url}
                    alt={complaint.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}

            {/* Full Description */}
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-navy-900">Incident Description</h3>
              <p className="text-sm text-slate-700 leading-relaxed bg-surface-soft p-4 rounded-2xl border border-slate-100">
                {complaint.description}
              </p>
            </div>

            {/* Upvote Callout */}
            <div className="p-4 rounded-2xl bg-forest-50/70 border border-forest-200/60 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-forest-900">Affects your daily commute or neighborhood?</p>
                <p className="text-[11px] text-slate-600">Upvotes notify municipal supervisors of heightened local urgency.</p>
              </div>
              <Button
                variant={complaint.user_has_upvoted ? 'primary' : 'outline'}
                size="sm"
                onClick={handleUpvote}
                leftIcon={<ThumbsUp className="w-4 h-4" />}
              >
                {complaint.user_has_upvoted ? 'Upvoted' : 'Upvote'} ({complaint.upvotes})
              </Button>
            </div>

            {/* Resolution Evidence Box (if resolved) */}
            {complaint.status === 'resolved' && (
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
                <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Work Completed & Verified by Municipal Crew</span>
                </div>
                {complaint.resolution_notes && (
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    <strong>Completion Note:</strong> {complaint.resolution_notes}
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
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Municipal Assignment & SLA Timeline */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="p-6 space-y-5 bg-white border-slate-200">
            <h3 className="text-sm font-bold text-navy-900 pb-3 border-b border-slate-100">
              Municipal Triage Status
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <p className="text-slate-400 font-semibold mb-1">Assigned Department</p>
                <div className="flex items-center gap-2 font-bold text-navy-900">
                  <Building2 className="w-4 h-4 text-forest-700" />
                  <span>{complaint.assigned_department || 'Pending Department Routing'}</span>
                </div>
              </div>

              <div>
                <p className="text-slate-400 font-semibold mb-1">Field Officer In-Charge</p>
                <div className="flex items-center gap-2 font-bold text-navy-900">
                  <UserCheck className="w-4 h-4 text-forest-700" />
                  <span>{complaint.assigned_staff_name || 'Staff Assignment In Queue'}</span>
                </div>
              </div>

              <div>
                <p className="text-slate-400 font-semibold mb-1">Reporting Citizen</p>
                <p className="font-semibold text-navy-900">
                  {user && (user.role === 'admin' || user.role === 'staff' || user.id === complaint.citizen_id)
                    ? complaint.citizen_name
                    : complaint.citizen_name
                    ? `${complaint.citizen_name.split(' ')[0]} (Verified Resident)`
                    : 'Verified Resident'}
                </p>
              </div>

              <div>
                <p className="text-slate-400 font-semibold mb-1">Last System Update</p>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{formatDateTime(complaint.updated_at)}</span>
                </div>
              </div>
            </div>

            {/* Simulated Timeline Steps */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold text-navy-900 mb-3">Redressal Progress</h4>
              <div className="relative pl-5 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                <div className="relative">
                  <span className="absolute -left-5 top-0.5 w-2.5 h-2.5 rounded-full bg-forest-700 ring-4 ring-forest-50" />
                  <p className="text-xs font-bold text-navy-900">Complaint Registered</p>
                  <p className="text-[11px] text-slate-500">{formatDate(complaint.created_at)}</p>
                </div>

                <div className="relative">
                  <span
                    className={`absolute -left-5 top-0.5 w-2.5 h-2.5 rounded-full ${
                      complaint.status !== 'pending' ? 'bg-forest-700 ring-4 ring-forest-50' : 'bg-slate-300'
                    }`}
                  />
                  <p className="text-xs font-bold text-navy-900">Department Assigned</p>
                  <p className="text-[11px] text-slate-500">
                    {complaint.assigned_department ? 'Triaged to field squad' : 'Pending verification'}
                  </p>
                </div>

                <div className="relative">
                  <span
                    className={`absolute -left-5 top-0.5 w-2.5 h-2.5 rounded-full ${
                      complaint.status === 'resolved' ? 'bg-forest-700 ring-4 ring-forest-50' : 'bg-slate-300'
                    }`}
                  />
                  <p className="text-xs font-bold text-navy-900">Resolution & Closure</p>
                  <p className="text-[11px] text-slate-500">
                    {complaint.status === 'resolved' ? 'Verified on site' : 'Awaiting completion'}
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
