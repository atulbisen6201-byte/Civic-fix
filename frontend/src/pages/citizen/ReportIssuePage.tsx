import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Check, 
  ArrowRight, 
  ArrowLeft, 
  MapPin, 
  Camera, 
  Upload, 
  AlertTriangle, 
  CheckCircle2, 
  Trash2, 
  Layers, 
  Send, 
  Sparkles,
  ShieldAlert,
  ThumbsUp,
  Clock,
  Building2,
  FolderTree,
  FileText
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { StorageService } from '../../services/storage.service';
import { COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES, SAMPLE_DEFECT_PHOTOS } from '../../lib/constants';
import { ComplaintCategory, ComplaintPriority, Complaint } from '../../types';
import { Button } from '../../components/common/Button';
import { CITY_COORDINATES } from '../../lib/gis';
import { Card, CardContent } from '../../components/common/Card';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';

// Map click handler component for interactive pin placement
const LocationPickerMarker: React.FC<{
  position: [number, number];
  onLocationChange: (lat: number, lng: number) => void;
}> = ({ position, onLocationChange }) => {
  useMapEvents({
    click(e) {
      onLocationChange(e.latlng.lat, e.latlng.lng);
    },
  });

  const markerIcon = L.divIcon({
    className: 'custom-picker-pin',
    html: `
      <div style="
        background-color: #166534;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 4px 12px rgba(0,0,0,0.35);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  });

  return <Marker position={position} icon={markerIcon} />;
};

export const ReportIssuePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Step Tracker: 1 to 5 (Step 6 is confirmation)
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Form State
  const [category, setCategory] = useState<ComplaintCategory>('Roads and Footpaths');
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Location
  const [address, setAddress] = useState<string>('');
  const [landmark, setLandmark] = useState<string>('');
  const [ward, setWard] = useState<string>('Ward 24 - Central Zone');
  const [coordinates, setCoordinates] = useState<[number, number]>([28.614, 77.210]);

  // Priority
  const [priority, setPriority] = useState<ComplaintPriority>('medium');

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Duplicate issues detection
  const [duplicateWarning, setDuplicateWarning] = useState<Complaint[]>([]);
  const [upvotedDuplicateIds, setUpvotedDuplicateIds] = useState<Record<string, boolean>>({});

  // Submission
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedComplaint, setConfirmedComplaint] = useState<Complaint | null>(null);

  const handleUpvoteDuplicate = async (comp: Complaint) => {
    try {
      await IssueService.toggleUpvote(comp.id);
      setUpvotedDuplicateIds(prev => ({ ...prev, [comp.id]: true }));
    } catch (err) {
      console.warn('Error upvoting duplicate issue:', err);
    }
  };

  // Check for duplicate issues when Category, Location, or Title changes
  useEffect(() => {
    if (title.length > 5 || currentStep >= 4) {
      IssueService.checkNearbyDuplicates(category, coordinates[0], coordinates[1], title).then(
        (dupes) => {
          setDuplicateWarning(dupes);
        }
      );
    }
  }, [category, coordinates, title, currentStep]);

  // Validation by step
  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      if (!category) newErrors.category = 'Please select a complaint category';
    } else if (step === 2) {
      if (!title.trim() || title.trim().length < 5) {
        newErrors.title = 'Title must be at least 5 characters long';
      }
      if (!description.trim() || description.trim().length < 15) {
        newErrors.description = 'Please describe the problem in more detail (min 15 characters)';
      }
    } else if (step === 3) {
      if (photos.length === 0) {
        newErrors.photos = 'Please attach at least one photo of the civic defect';
      }
    } else if (step === 4) {
      if (!address.trim() || address.trim().length < 5) {
        newErrors.address = 'Please enter a valid street address for municipal inspection';
      }
      if (!ward.trim()) {
        newErrors.ward = 'Please select or specify your municipal ward';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 5));
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  // Real multi-file device upload with StorageService
  const handleRealFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError(null);
    const fileList = Array.from(files);

    for (const f of fileList) {
      const check = StorageService.validateImageFile(f);
      if (!check.isValid) {
        setUploadError(check.error || 'Invalid image file.');
        return;
      }
    }

    try {
      setUploadProgress(10);
      const results = await StorageService.uploadMultipleImages(
        fileList,
        user?.id,
        'issues',
        (p: number) => setUploadProgress(p)
      );
      setPhotos((prev) => [...prev, ...results.map((r) => r.url)]);
      setTimeout(() => setUploadProgress(null), 400);
    } catch (err: any) {
      setUploadError(err.message || 'Photo upload failed');
      setUploadProgress(null);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Simulate file upload with progress bar
  const handleSimulatePhotoUpload = (url: string) => {
    setUploadProgress(15);
    const interval = setInterval(() => {
      setUploadProgress((p) => {
        if (p === null || p >= 100) {
          clearInterval(interval);
          setPhotos((prev) => [...prev, url]);
          setTimeout(() => setUploadProgress(null), 300);
          return 100;
        }
        return p + 25;
      });
    }, 150);
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Address handler with intelligent city detection & geocoding
  const handleAddressChange = (newAddress: string) => {
    setAddress(newAddress);
    const lower = newAddress.toLowerCase();
    for (const [cityName, coords] of Object.entries(CITY_COORDINATES)) {
      const cityRegex = new RegExp(`\\b${cityName}\\b`, 'i');
      if (cityRegex.test(lower)) {
        setCoordinates(coords);
        if (!ward || ward === 'Ward 24 - Central Zone') {
          setWard(`${cityName.charAt(0).toUpperCase() + cityName.slice(1)} Ward`);
        }
        break;
      }
    }
  };

  const handleUseCurrentLocation = () => {
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(5));
          const lng = Number(pos.coords.longitude.toFixed(5));
          setCoordinates([lat, lng]);
          setAddress(`GPS Detected: ${lat}, ${lng}`);
          setLandmark('Current Resident Location Pin');
          setWard('Ward 24 - Central Zone');
        },
        () => {
          setCoordinates([28.618, 77.209]);
          setAddress('Outer Ring Road, Near Gate 2, Metro Pillar 42');
          setLandmark('Opposite City Health Clinic');
          setWard('Ward 24 - Central Zone');
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else {
      setCoordinates([28.618, 77.209]);
      setAddress('Outer Ring Road, Near Gate 2, Metro Pillar 42');
      setLandmark('Opposite City Health Clinic');
      setWard('Ward 24 - Central Zone');
    }
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;
    setIsSubmitting(true);
    try {
      const created = await IssueService.createComplaint({
        title,
        description,
        category,
        priority,
        status: 'reported',
        location: {
          address,
          landmark,
          ward,
          lat: coordinates[0],
          lng: coordinates[1],
        },
        image_url: photos[0] || undefined,
        images: photos,
        citizen_id: user?.id || 'citizen-demo',
        citizen_name: user?.name || 'Aarav Sharma',
        citizen_email: user?.email || 'citizen@civicfix.gov',
      });
      setConfirmedComplaint(created);
      setCurrentStep(6);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 6. Confirmation Page View
  if (currentStep === 6 && confirmedComplaint) {
    return (
      <div className="max-w-3xl mx-auto py-10 px-4">
        <Card className="border-emerald-200 bg-white p-8 sm:p-12 text-center space-y-6 shadow-card">
          <div className="w-20 h-20 rounded-3xl bg-emerald-100 border-2 border-emerald-200 flex items-center justify-center text-emerald-700 mx-auto shadow-subtle animate-in zoom-in-95">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Grievance Registered Successfully
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight mt-2">
              Complaint Lodged with Municipal Corporation!
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
              Your defect report has been assigned to the automated municipal dispatch queue. Live updates will be sent via SMS and your citizen dashboard.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-forest-50 border border-forest-200/80 inline-block space-y-1">
            <p className="text-xs text-slate-500 font-semibold">Your Official Redressal Ticket</p>
            <p className="font-mono text-2xl sm:text-3xl font-black text-forest-900">
              {confirmedComplaint.ticket_number}
            </p>
            <p className="text-[11px] text-forest-800 font-medium">
              SLA Mandated Response: <strong>Within 24 Hours</strong>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left max-w-xl mx-auto text-xs bg-surface-soft p-4 rounded-2xl border border-slate-200">
            <div>
              <span className="text-slate-400 font-medium block">Category</span>
              <span className="font-bold text-navy-900">{confirmedComplaint.category}</span>
            </div>
            <div>
              <span className="text-slate-400 font-medium block">Priority</span>
              <PriorityBadge priority={confirmedComplaint.priority} />
            </div>
            <div>
              <span className="text-slate-400 font-medium block">Ward</span>
              <span className="font-bold text-navy-900">{confirmedComplaint.location.ward}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate(`/citizen/complaints/${confirmedComplaint.id}`)}
              className="w-full sm:w-auto font-bold"
            >
              Track Progress & Status
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => navigate('/citizen/complaints')}
              className="w-full sm:w-auto font-semibold"
            >
              View My Complaints
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => {
                setConfirmedComplaint(null);
                setCurrentStep(1);
                setTitle('');
                setDescription('');
                setPhotos([]);
                setAddress('');
              }}
              className="w-full sm:w-auto"
            >
              Report Another Defect
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-6 space-y-8">
      {/* Flow Header & Step Progress Bar */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Report a Civic Grievance
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Complete the guided steps below to alert municipal authorities and field engineers.
          </p>
        </div>

        {/* Step Progress Indicators */}
        <div className="grid grid-cols-5 gap-2 pt-2">
          {[
            { num: 1, label: 'Category' },
            { num: 2, label: 'Details' },
            { num: 3, label: 'Photos' },
            { num: 4, label: 'Location' },
            { num: 5, label: 'Review' },
          ].map((s) => (
            <div key={s.num} className="space-y-1.5">
              <div
                className={`h-2 rounded-full transition-all duration-300 ${
                  currentStep >= s.num ? 'bg-forest-800' : 'bg-slate-200'
                }`}
              />
              <p
                className={`text-[11px] font-bold truncate text-center hidden sm:block ${
                  currentStep >= s.num ? 'text-forest-900' : 'text-slate-400'
                }`}
              >
                {s.num}. {s.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Duplicate Warning Alert Banner (if nearby match found) */}
      {duplicateWarning.length > 0 && currentStep >= 2 && (
        <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-300 space-y-2 animate-in fade-in">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Similar Nearby Complaint Detected ({duplicateWarning.length} matching)</span>
          </div>
          <p className="text-xs text-amber-800 leading-relaxed">
            Another resident has already reported: <strong>"{duplicateWarning[0].title}"</strong> ({duplicateWarning[0].ticket_number}) in {duplicateWarning[0].location.address}.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleUpvoteDuplicate(duplicateWarning[0])}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm ${
                upvotedDuplicateIds[duplicateWarning[0].id]
                  ? 'bg-emerald-600 text-white'
                  : 'bg-amber-600 hover:bg-amber-700 text-white'
              }`}
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              <span>
                {upvotedDuplicateIds[duplicateWarning[0].id]
                  ? 'Upvoted! (+1)'
                  : 'Upvote Existing Issue (+1)'}
              </span>
            </button>
            <Link
              to={`/issues/${duplicateWarning[0].id}`}
              target="_blank"
              className="text-xs font-bold text-forest-800 hover:underline flex items-center gap-1"
            >
              Inspect Existing Ticket <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <span className="text-[11px] text-slate-500">• You can still proceed if your issue is distinct.</span>
          </div>
        </div>
      )}

      {/* Main Step Body Card */}
      <Card className="border-slate-200 bg-white p-6 sm:p-8 shadow-card">
        
        {/* STEP 1: Select Category */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-navy-900">Step 1: Select Defect Category</h2>
              <p className="text-xs text-slate-500 mt-1">
                Choose the primary municipal sector responsible for this infrastructure amenity.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {COMPLAINT_CATEGORIES.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`p-4 rounded-2xl border text-left transition-all duration-150 flex flex-col justify-between ${
                      isSelected
                        ? 'border-forest-800 bg-forest-50/70 ring-2 ring-forest-800/20 shadow-subtle'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <CategoryBadge category={cat} />
                      {isSelected && <Check className="w-4 h-4 text-forest-800" />}
                    </div>
                    <span className="font-bold text-xs text-navy-900 mt-1">{cat}</span>
                  </button>
                );
              })}
            </div>
            {errors.category && <p className="text-xs text-rose-600 font-semibold">{errors.category}</p>}
          </div>
        )}

        {/* STEP 2: Title & Description */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-navy-900">Step 2: Describe the Issue</h2>
              <p className="text-xs text-slate-500 mt-1">
                Provide an accurate summary and contextual details to guide field engineers.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Complaint Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Deep pothole cluster causing two-wheeler skids"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
                />
                <div className="flex justify-between items-center mt-1 text-[11px] text-slate-400">
                  <span>Minimum 5 characters</span>
                  <span>{title.length}/100</span>
                </div>
                {errors.title && <p className="text-xs text-rose-600 font-medium mt-1">{errors.title}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Detailed Description & Hazards <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the severity: How deep is the pothole? Is there water accumulation? Is pedestrian traffic blocked? How long has the problem persisted?"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle resize-y"
                />
                <div className="flex justify-between items-center mt-1 text-[11px] text-slate-400">
                  <span>Be as specific as possible (min 15 characters)</span>
                  <span>{description.length} chars</span>
                </div>
                {errors.description && <p className="text-xs text-rose-600 font-medium mt-1">{errors.description}</p>}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Upload One or More Photos */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-navy-900">Step 3: Attach Photographic Evidence</h2>
              <p className="text-xs text-slate-500 mt-1">
                Visual proof is mandatory for municipal dispatch and validation. Upload one or more clear photos.
              </p>
            </div>

            {/* Upload Drag/Drop Box */}
            <div className="p-6 rounded-2xl border-2 border-dashed border-slate-300 bg-surface-soft text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-forest-100 text-forest-700 flex items-center justify-center mx-auto">
                <Camera className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-navy-900">Attach Defect Photographs</p>
                <p className="text-xs text-slate-500">Supports JPG, PNG, WEBP up to 10MB per file</p>
              </div>

              {/* Real device file input */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleRealFileUpload}
                className="hidden"
              />

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  Browse Photos from Device
                </Button>
              </div>

              {uploadError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-center gap-2 max-w-md mx-auto">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Quick sample photo buttons for 1-click test upload */}
              <div className="pt-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Or pick a test sample image:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {SAMPLE_DEFECT_PHOTOS.map((sample) => (
                    <button
                      key={sample.title}
                      type="button"
                      onClick={() => handleSimulatePhotoUpload(sample.url)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-forest-50 text-xs font-semibold text-slate-700 transition-colors shadow-subtle"
                    >
                      + {sample.title}
                    </button>
                  ))}
                </div>
              </div>

              {uploadProgress !== null && (
                <div className="max-w-xs mx-auto pt-2 space-y-1">
                  <div className="flex justify-between text-xs font-bold text-forest-800">
                    <span>Uploading photo...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-forest-700 h-full transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Uploaded Photos Gallery Preview */}
            {photos.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Uploaded Photos ({photos.length})
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {photos.map((url, idx) => (
                    <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-200 h-32 group">
                      <img src={url} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-rose-600 text-white shadow-subtle hover:bg-rose-700 transition-colors"
                        title="Remove photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {errors.photos && <p className="text-xs text-rose-600 font-semibold">{errors.photos}</p>}
          </div>
        )}

        {/* STEP 4: Location (Interactive Leaflet Map + Manual Address) */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-navy-900">Step 4: Pin Location & Municipal Ward</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Click on the map to place the defect marker, or enter street details manually.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleUseCurrentLocation}
                leftIcon={<MapPin className="w-3.5 h-3.5 text-forest-700" />}
                className="shrink-0 font-bold text-xs"
              >
                Use GPS Sample Pin
              </Button>
            </div>

            {/* Interactive Leaflet Pin Placement Map */}
            <div className="h-64 sm:h-72 w-full rounded-2xl overflow-hidden border border-slate-300 relative shadow-subtle">
              <MapContainer
                center={coordinates}
                zoom={14}
                scrollWheelZoom={true}
                className="h-full w-full"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <LocationPickerMarker
                  position={coordinates}
                  onLocationChange={(lat, lng) => setCoordinates([lat, lng])}
                />
              </MapContainer>
              <div className="absolute top-3 left-3 z-20 bg-white/95 px-3 py-1.5 rounded-xl border border-slate-200 text-[11px] font-semibold text-slate-700 shadow-card">
                📍 Lat: {coordinates[0].toFixed(4)}, Lng: {coordinates[1].toFixed(4)} (Click map to reposition)
              </div>
            </div>

            {/* Address fields */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                  Exact Street Address / Road Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => handleAddressChange(e.target.value)}
                  placeholder="e.g. 5th Cross Road, Indira Nagar, Outer Ring Road"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
                />
                {errors.address && <p className="text-xs text-rose-600 font-medium mt-1">{errors.address}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                    Nearby Landmark
                  </label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="e.g. Opposite Government Hospital Gate 2"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy-800 mb-1.5">
                    Municipal Ward <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    placeholder="e.g. Ward 24 - Central Zone"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-subtle"
                  />
                  {errors.ward && <p className="text-xs text-rose-600 font-medium mt-1">{errors.ward}</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Suggested Priority & Final Review */}
        {currentStep === 5 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-navy-900">Step 5: Suggested Priority & Final Review</h2>
              <p className="text-xs text-slate-500 mt-1">
                Select urgency classification and review all complaint parameters before final municipal dispatch.
              </p>
            </div>

            {/* Suggested Priority Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-navy-800">
                Suggested Priority Level
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {COMPLAINT_PRIORITIES.map((p) => {
                  const isSelected = priority === p.value;
                  return (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => setPriority(p.value)}
                      className={`p-3 rounded-2xl border text-center transition-all ${
                        isSelected
                          ? 'border-forest-800 bg-forest-50/80 ring-2 ring-forest-800/20 shadow-subtle'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <PriorityBadge priority={p.value} />
                      <p className="text-[11px] text-slate-500 mt-2 capitalize font-medium">{p.label}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Review Summary Container */}
            <div className="p-5 rounded-2xl bg-surface-soft border border-slate-200 space-y-4 text-xs">
              <h4 className="font-bold text-navy-900 border-b border-slate-200 pb-2">
                Summary of Submission
              </h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block font-medium">Category</span>
                  <CategoryBadge category={category} className="mt-1" />
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Assigned Priority</span>
                  <PriorityBadge priority={priority} className="mt-1" />
                </div>
              </div>

              <div>
                <span className="text-slate-400 block font-medium">Title</span>
                <p className="font-bold text-navy-900 text-sm mt-0.5">{title}</p>
              </div>

              <div>
                <span className="text-slate-400 block font-medium">Description</span>
                <p className="text-slate-700 leading-relaxed mt-0.5">{description}</p>
              </div>

              <div>
                <span className="text-slate-400 block font-medium">Location</span>
                <p className="font-semibold text-navy-900 mt-0.5">
                  {address} {landmark ? `(Near ${landmark})` : ''} • {ward}
                </p>
              </div>

              {photos.length > 0 && (
                <div>
                  <span className="text-slate-400 block font-medium mb-1.5">
                    Attached Photos ({photos.length})
                  </span>
                  <div className="flex gap-2 overflow-x-auto">
                    {photos.map((pUrl, i) => (
                      <img key={i} src={pUrl} alt="Review thumb" className="w-16 h-16 rounded-xl object-cover border" />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step Navigation Controls */}
        <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
          {currentStep > 1 ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleBack}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Back
            </Button>
          ) : (
            <div />
          )}

          {currentStep < 5 ? (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleNext}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Continue to Step {currentStep + 1}
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleSubmit}
              isLoading={isSubmitting}
              leftIcon={<Send className="w-4 h-4 text-forest-300" />}
              className="font-bold shadow-elevated"
            >
              Submit & Register Grievance
            </Button>
          )}
        </div>

      </Card>
    </div>
  );
};
