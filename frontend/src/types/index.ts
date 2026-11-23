export type UserRole = 'guest' | 'citizen' | 'admin' | 'staff';

export type ComplaintCategory =
  | 'Roads and Footpaths'
  | 'Garbage and Cleanliness'
  | 'Water Supply'
  | 'Drainage and Sewage'
  | 'Streetlights and Public Electricity'
  | 'Parks and Public Facilities'
  | 'Traffic and Public Safety'
  | 'Environment and Fallen Trees'
  | 'Other Civic Issues';

export type ComplaintStatus =
  | 'reported'
  | 'under_review'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'rejected'
  | 'reopened'
  | 'pending'; // backward compatibility

export type ComplaintPriority = 'low' | 'medium' | 'high' | 'urgent';

export type DutyStatus = 'available' | 'on_duty' | 'off_duty';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar_url?: string;
  phone?: string;
  department?: string; // For staff / admin
  duty_status?: DutyStatus;
  status?: 'active' | 'suspended';
  created_at: string;
}

export interface GeoLocation {
  address: string;
  lat: number;
  lng: number;
  landmark?: string;
  ward?: string;
}

export interface TimelineEvent {
  id: string;
  complaint_id: string;
  status: ComplaintStatus;
  title: string;
  description: string;
  performed_by_name: string;
  role: UserRole;
  timestamp: string;
  attachment_url?: string;
  is_internal?: boolean;
}

export interface ComplaintComment {
  id: string;
  complaint_id: string;
  user_id: string;
  user_name: string;
  user_role: UserRole;
  content: string;
  created_at: string;
  is_internal: boolean;
}

export interface Complaint {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  location: GeoLocation;
  image_url?: string;
  images?: string[]; // Multiple photos support
  citizen_id: string;
  citizen_name: string;
  citizen_email?: string;
  assigned_staff_id?: string;
  assigned_staff_name?: string;
  assigned_department?: string;
  created_at: string;
  updated_at: string;
  resolution_evidence_url?: string;
  resolution_notes?: string;
  resolved_at?: string;
  rejection_reason?: string;
  rejected_at?: string;
  reopen_reason?: string;
  reopened_at?: string;
  target_resolution_date?: string; // Mandated deadline / SLA due date
  is_escalated?: boolean;
  escalated_at?: string;
  comments?: ComplaintComment[]; // Internal or public notes
  feedback_rating?: number; // 1 to 5 stars
  feedback_comment?: string;
  feedback_submitted_at?: string;
  upvotes: number;
  user_has_upvoted?: boolean;
  timeline?: TimelineEvent[];
}

export interface AuditLog {
  id: string;
  complaint_id?: string;
  ticket_number?: string;
  action: string;
  details: string;
  actor_id: string;
  actor_name: string;
  actor_role: UserRole;
  timestamp: string;
}

export interface CategoryConfig {
  id: string;
  name: ComplaintCategory;
  department: string;
  slaHours: number;
  responseSlaHours?: number;
  description: string;
  escalationPriority: ComplaintPriority;
  isActive: boolean;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  head_of_department: string;
  contact_email: string;
  contact_phone: string;
  description: string;
  categories: ComplaintCategory[];
  active_staff_count?: number;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  role: string;
  avatar_url: string;
  activeTicketsCount: number;
  resolvedTicketsCount: number;
  status: 'On Field Duty' | 'Available' | 'On Leave' | 'Suspended';
  account_status?: 'active' | 'suspended';
}

export interface StaffInvitation {
  id: string;
  email: string;
  full_name: string;
  department: string;
  role: 'staff' | 'admin';
  token_hash?: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  invited_by?: string;
  invited_by_name?: string;
  expires_at: string;
  created_at: string;
  accepted_at?: string;
  invitation_token?: string; // Only provided in dev/demo mode
}

export interface BulkAssignPayload {
  complaint_ids: string[];
  staff_id: string;
  department?: string;
  deadline_hours?: number;
  notes?: string;
}

export interface BulkStatusPayload {
  complaint_ids: string[];
  status: ComplaintStatus;
  reason?: string;
}

export interface BulkOperationResultItem {
  id: string;
  ticket_number?: string;
  status: 'success' | 'failed' | 'skipped';
  message?: string;
  error?: string;
}

export interface BulkOperationResponse {
  success: boolean;
  message: string;
  summary: {
    total: number;
    succeeded: number;
    failed: number;
    skipped: number;
  };
  results: BulkOperationResultItem[];
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  complaint_id?: string;
  ticket_number?: string;
  read: boolean;
  created_at: string;
  type: 'status_change' | 'assignment' | 'comment' | 'reopened' | 'system' | 'sla_warning' | 'instruction';
}

export interface CategoryStat {
  category: ComplaintCategory;
  count: number;
  resolvedCount: number;
  iconName: string;
  color: string;
}

export interface FilterParams {
  category?: ComplaintCategory | 'all';
  status?: ComplaintStatus | 'all';
  priority?: ComplaintPriority | 'all';
  search?: string;
  ward?: string;
  citizen_id?: string;
  assigned_staff_id?: string;
  assigned_department?: string;
  isOverdue?: boolean;
  sortBy?: 'newest' | 'oldest' | 'upvotes' | 'priority' | 'deadline';
  startDate?: string;
  endDate?: string;
}
