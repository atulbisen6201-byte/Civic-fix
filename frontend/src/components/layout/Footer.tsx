import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Building2, 
  Mail, 
  MessageSquare, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  Upload, 
  Trash2, 
  FileText, 
  HelpCircle,
  Shield,
  Eye,
  FileCheck2
} from 'lucide-react';
import { Logo } from '../common/Logo';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Textarea } from '../common/Textarea';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { StorageService } from '../../services/storage.service';
import { ComplaintCategory, Complaint } from '../../types';

const CONTACT_CATEGORY_OPTIONS = [
  { value: 'Road Damage / Potholes', label: 'Road Damage / Potholes' },
  { value: 'Water Leakage', label: 'Water Leakage' },
  { value: 'Garbage Collection', label: 'Garbage Collection' },
  { value: 'Streetlight Issues', label: 'Streetlight Issues' },
  { value: 'Drainage Problems', label: 'Drainage Problems' },
  { value: 'Other', label: 'Other' },
];

const CATEGORY_MAP: Record<string, ComplaintCategory> = {
  'Road Damage / Potholes': 'Roads and Footpaths',
  'Water Leakage': 'Water Supply',
  'Garbage Collection': 'Garbage and Cleanliness',
  'Streetlight Issues': 'Streetlights and Public Electricity',
  'Drainage Problems': 'Drainage and Sewage',
  'Other': 'Other Civic Issues',
};

export const Footer: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Contact Modal State
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [fullName, setFullName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [category, setCategory] = useState('Road Damage / Potholes');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);

  // Validation & Submission States
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedComplaint, setSubmittedComplaint] = useState<Complaint | null>(null);

  // Policy / Charter / Accessibility Info Modal State
  const [infoModalTitle, setInfoModalTitle] = useState<string | null>(null);

  const resetForm = () => {
    setFullName(user?.name || '');
    setEmail(user?.email || '');
    setCategory('Road Damage / Potholes');
    setTitle('');
    setDescription('');
    setLocation('');
    setAttachment(null);
    setAttachmentPreview(null);
    setErrors({});
    setSubmitError(null);
    setSubmittedComplaint(null);
  };

  const handleOpenContact = () => {
    resetForm();
    setIsContactOpen(true);
  };

  const handleCloseContact = () => {
    setIsContactOpen(false);
    setTimeout(resetForm, 300);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = StorageService.validateImageFile(file);
    if (!validation.isValid) {
      setErrors((prev) => ({ ...prev, attachment: validation.error || 'Invalid file' }));
      return;
    }

    setErrors((prev) => {
      const next = { ...prev };
      delete next.attachment;
      return next;
    });

    setAttachment(file);
    const previewUrl = URL.createObjectURL(file);
    setAttachmentPreview(previewUrl);
  };

  const handleRemoveAttachment = () => {
    if (attachmentPreview) {
      URL.revokeObjectURL(attachmentPreview);
    }
    setAttachment(null);
    setAttachmentPreview(null);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.attachment;
      return next;
    });
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      newErrors.fullName = 'Full name is required (at least 2 characters)';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!emailRegex.test(email.trim())) {
      newErrors.email = 'Please provide a valid email address';
    }

    if (!category) {
      newErrors.category = 'Please select an issue category';
    }

    if (!title.trim() || title.trim().length < 3) {
      newErrors.title = 'Issue title is required (at least 3 characters)';
    }

    if (!description.trim() || description.trim().length < 10) {
      newErrors.description = 'Please provide a brief description (at least 10 characters)';
    }

    if (!location.trim() || location.trim().length < 3) {
      newErrors.location = 'Please enter the street, area, or nearest landmark';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      let uploadedImageUrl: string | undefined = undefined;

      if (attachment) {
        const uploadResult = await StorageService.uploadIssueImage(
          attachment,
          user?.id || 'guest-contact',
          'issues'
        );
        uploadedImageUrl = uploadResult.url;
      }

      const domainCategory = CATEGORY_MAP[category] || 'Other Civic Issues';

      const created = await IssueService.createComplaint({
        title: title.trim(),
        description: description.trim(),
        category: domainCategory,
        priority: 'medium',
        status: 'reported',
        location: {
          address: location.trim(),
          lat: 28.6139,
          lng: 77.2090,
          ward: 'Municipal Public Grievance',
          landmark: location.trim(),
        },
        image_url: uploadedImageUrl,
        images: uploadedImageUrl ? [uploadedImageUrl] : [],
        citizen_id: user?.id || 'citizen-guest',
        citizen_name: fullName.trim(),
        citizen_email: email.trim(),
      });

      setSubmittedComplaint(created);
    } catch (err: any) {
      console.error('Failed to submit grievance via Contact Us:', err);
      setSubmitError(
        err?.message || 'Unable to submit your request to the server. Please check your connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-slate-300/80 bg-transparent text-navy-900 mt-auto selection:bg-forest-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          
          {/* Column 1 — Brand */}
          <div className="md:col-span-1 space-y-3.5">
            <Logo size="md" />
            <p className="text-xs text-navy-800 font-bold tracking-tight">
              Report It. Track It. Fix It.
            </p>
            <p className="text-xs text-navy-800 leading-relaxed">
              Making civic issue reporting simpler, more transparent, and accessible for everyone.
            </p>
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-navy-800 bg-forest-100/70 px-3 py-1.5 rounded-xl border border-navy-200 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-navy-900 shrink-0" />
              <span>Built for Smarter Cities</span>
            </div>
          </div>

          {/* Column 2 — Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 mb-3.5">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-xs text-navy-700 font-medium">
              <li>
                <a href="/#home" className="hover:text-forest-800 hover:underline underline-offset-4 transition-colors">
                  Home
                </a>
              </li>
              <li>
                <Link to="/explore" className="hover:text-forest-800 hover:underline underline-offset-4 transition-colors">
                  Public Complaints Feed
                </Link>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-forest-800 hover:underline underline-offset-4 transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="/#categories" className="hover:text-forest-800 hover:underline underline-offset-4 transition-colors">
                  Complaint Categories
                </a>
              </li>
              <li>
                <a href="/#about" className="hover:text-forest-800 hover:underline underline-offset-4 transition-colors">
                  About CivicFix
                </a>
              </li>
              <li>
                <Link to="/map" className="hover:text-forest-800 hover:underline underline-offset-4 transition-colors">
                  Live City Map
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3 — Platform */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 mb-3.5">
              Platform
            </h4>
            <ul className="space-y-2.5 text-xs text-navy-700 font-medium">
              <li>
                <Link to="/citizen/report" className="hover:text-forest-800 hover:underline underline-offset-4 transition-colors">
                  Report an Issue
                </Link>
              </li>
              <li>
                <Link to="/citizen/complaints" className="hover:text-forest-800 hover:underline underline-offset-4 transition-colors">
                  Track Complaints
                </Link>
              </li>
              <li>
                <Link to="/admin/dashboard" className="hover:text-forest-800 hover:underline underline-offset-4 transition-colors">
                  Municipal Dashboard
                </Link>
              </li>
              <li>
                <Link to="/staff/dashboard" className="hover:text-forest-800 hover:underline underline-offset-4 transition-colors">
                  Field Staff Operations
                </Link>
              </li>
              <li>
                <Link to="/admin/analytics" className="hover:text-forest-800 hover:underline underline-offset-4 transition-colors">
                  City Analytics
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4 — Contact Us */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900">
              Contact Us
            </h4>
            <div className="p-4 rounded-2xl bg-forest-50/90 border border-navy-300 space-y-3 shadow-2xs">
              <div>
                <h5 className="text-xs sm:text-sm font-bold text-navy-700 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-navy-700 shrink-0" />
                  <span>Need Assistance?</span>
                </h5>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Have a civic issue or need help? Get in touch with CivicFix.
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                leftIcon={<Mail className="w-3.5 h-3.5" />}
                onClick={handleOpenContact}
                className="w-full justify-center rounded-xl text-xs font-bold shadow-subtle"
              >
                Contact Us
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom Footer Bar */}
        <div className="pt-8 border-t border-slate-300/70 flex flex-col sm:flex-row items-center justify-between text-xs font-medium text-navy-900 gap-4">
          <p>© 2026 CivicFix. All rights reserved.</p>
          <div className="flex items-center gap-4 text-navy-800 font-medium">
             <span>•</span>
            <button
              type="button"
              onClick={() => setInfoModalTitle('Privacy Policy')}
              className="hover:text-navy-600 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setInfoModalTitle('Citizen Charter')}
              className="hover:text-navy-600 transition-colors cursor-pointer"
            >
              Citizen Charter
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setInfoModalTitle('Accessibility')}
              className="hover:text-navy-600 transition-colors cursor-pointer"
            >
              Accessibility
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          Contact Us Dialog Form Modal
          ========================================================================= */}
      <Modal
        isOpen={isContactOpen}
        onClose={handleCloseContact}
        title={submittedComplaint ? undefined : 'Contact CivicFix Assistance'}
        description={
          submittedComplaint
            ? undefined
            : 'Fill in your details and civic concern. Our municipal routing team will log and follow up.'
        }
        maxWidth="2xl"
        className="max-w-[672px]"
        bodyClassName={submittedComplaint ? "p-6 overflow-y-auto flex-1 min-h-0" : "p-0 flex flex-col flex-1 min-h-0 overflow-hidden"}
      >
        {submittedComplaint ? (
          /* Submission Success View */
          <div className="text-center py-4 space-y-5 animate-in zoom-in-95">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 border border-navy-300 text-emerald-700 flex items-center justify-center mx-auto shadow-subtle">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xl font-extrabold text-navy-900 tracking-tight">
                Report Submitted Successfully!
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                Your civic concern has been officially registered and queued for municipal inspection.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-forest-50/90 border border-forest-200/80 inline-block space-y-1 max-w-sm w-full text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-forest-800">
                Official Redressal Ticket
              </span>
              <p className="font-mono text-2xl font-black text-forest-900">
                {submittedComplaint.ticket_number}
              </p>
              <p className="text-[11px] text-slate-500">
                Category: <strong>{submittedComplaint.category}</strong>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  handleCloseContact();
                  navigate('/explore');
                }}
                className="w-full sm:w-auto font-bold rounded-xl"
              >
                View in City Feed
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCloseContact}
                className="w-full sm:w-auto rounded-xl border-slate-300"
              >
                Close
              </Button>
            </div>
          </div>
        ) : (
          /* Contact & Issue Form with proper flex-column, scrollable body, and fixed footer */
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            {submitError && (
              <div className="mx-6 mt-4 p-3.5 rounded-xl bg-rose-50 border border-navy-300 text-rose-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed font-medium">{submitError}</span>
              </div>
            )}

            {/* Independently Scrollable Form Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-4">
              {/* Desktop Row 1: Full Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  placeholder="e.g. Aarav Sharma"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  error={errors.fullName}
                  required
                />

                <Input
                  label="Email Address"
                  type="email"
                  placeholder="e.g. aarav@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={errors.email}
                  required
                />
              </div>

              {/* Desktop Row 2: Issue Category & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Issue Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  options={CONTACT_CATEGORY_OPTIONS}
                  error={errors.category}
                  required
                />

                <Input
                  label="Location / Area"
                  placeholder="e.g. MG Road, Near Metro Pillar 14"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  error={errors.location}
                  required
                />
              </div>

              {/* Row 3: Issue Title */}
              <Input
                label="Issue Title"
                placeholder="e.g. Broken water pipe flooding sidewalk"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                error={errors.title}
                required
              />

              {/* Row 4: Issue Description */}
              <Textarea
                label="Issue Description"
                rows={3}
                placeholder="Describe what you observed, potential hazards, and how long the issue has persisted..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                error={errors.description}
                required
              />

              {/* Row 5: Photo Attachment (Optional) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-navy-800">
                  Photo Attachment <span className="text-navy-600 font-normal">(Optional — JPG, PNG, WEBP max 10MB)</span>
                </label>

                {attachmentPreview ? (
                  <div className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-300 bg-white/80">
                    <img
                      src={attachmentPreview}
                      alt="Upload preview"
                      className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-navy-900 truncate">
                        {attachment?.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {attachment?.size ? `${(attachment.size / 1024).toFixed(1)} KB` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveAttachment}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                      title="Remove attachment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center gap-2 p-3.5 border border-dashed border-navy-400 rounded-xl hover:border-forest-600 hover:bg-forest-50/50 transition-colors cursor-pointer text-xs text-slate-600 font-medium">
                    <Upload className="w-4 h-4 text-navy-800" />
                    <span>Click to select an image from your device</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                )}
                {errors.attachment && (
                  <p className="text-xs text-rose-600 font-medium mt-1">{errors.attachment}</p>
                )}
              </div>
            </div>

            {/* Row 6: Permanently Visible Fixed Footer */}
            <div className="shrink-0 px-6 py-4 border-t border-[#E5E7E8] bg-white flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCloseContact}
                disabled={isSubmitting}
                className="text-xs rounded-xl"
              >
                Cancel
              </Button>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isSubmitting}
                className="font-bold text-xs rounded-xl shadow-subtle min-w-[120px]"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Report'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* =========================================================================
          Policy / Charter / Accessibility Information Modal
          ========================================================================= */}
      <Modal
        isOpen={Boolean(infoModalTitle)}
        onClose={() => setInfoModalTitle(null)}
        title={infoModalTitle || ''}
        maxWidth="lg"
      >
        <div className="space-y-4 text-xs text-slate-600 leading-relaxed py-2">
          {infoModalTitle === 'Privacy Policy' && (
            <>
              <p>
                CivicFix is dedicated to protecting citizen privacy. Location data and photographic evidence submitted through our platform are solely utilized for municipal defect verification, technician dispatch, and resolution tracking.
              </p>
              <p>
                We do not sell, license, or share citizen contact numbers or personal emails with third-party advertising networks. All internal officer audit logs are cryptographically secured.
              </p>
            </>
          )}

          {infoModalTitle === 'Citizen Charter' && (
            <>
              <p>
                Under the Smart City Public Service Guarantee, the CivicFix charter mandates standard turnaround SLAs:
              </p>
              <ul className="list-disc pl-5 space-y-1 font-medium text-navy-900">
                <li>Urgent hazards (Gas leaks, live cables, collapsed mains): Within 6 Hours.</li>
                <li>Potholes & Road repairs: Within 24 to 48 Hours.</li>
                <li>Garbage clearing & sanitation: Within 12 Hours.</li>
                <li>Streetlight replacements: Within 24 Hours.</li>
              </ul>
            </>
          )}

          {infoModalTitle === 'Accessibility' && (
            <>
              <p>
                CivicFix conforms to <strong>WCAG 2.1 AA</strong> standards, featuring keyboard navigation, high-contrast typography, screen reader accessible labels, and responsive layout scaling across all modern mobile and desktop browsers.
              </p>
              <p>
                If you encounter any barrier accessing our services, please submit a report through the Contact Us dialog.
              </p>
            </>
          )}

          <div className="pt-3 border-t border-slate-200 flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setInfoModalTitle(null)}
              className="rounded-xl border-slate-300"
            >
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </footer>
  );
};
