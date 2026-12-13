import { 
  Complaint, 
  FilterParams, 
  TimelineEvent, 
  AuditLog, 
  CategoryConfig, 
  StaffMember, 
  StaffInvitation,
  BulkOperationResponse,
  BulkOperationResultItem,
  User, 
  ComplaintComment, 
  ComplaintCategory, 
  ComplaintStatus, 
  ComplaintPriority,
  UserRole,
  NotificationItem,
  Department
} from '../types';
import { 
  INITIAL_COMPLAINTS, 
  INITIAL_AUDIT_LOGS, 
  INITIAL_CATEGORIES_CONFIG, 
  INITIAL_STAFF_MEMBERS, 
  INITIAL_USERS_DIRECTORY,
  CATEGORY_STATS 
} from './mockData';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const LOCAL_STORAGE_KEY = 'civicfix_complaints_v2';
const AUDIT_LOGS_KEY = 'civicfix_audit_logs';
const CATEGORIES_KEY = 'civicfix_categories';
const STAFF_KEY = 'civicfix_staff';
const INVITATIONS_KEY = 'civicfix_invitations';
const USERS_KEY = 'civicfix_users';
const NOTIFICATIONS_KEY = 'civicfix_notifications';
const DEPARTMENTS_KEY = 'civicfix_departments';

export const INITIAL_DEPARTMENTS: Department[] = [
  {
    id: 'dept-pwd',
    name: 'Public Works Department (PWD)',
    code: 'PWD',
    head_of_department: 'Chief Engineer R. K. Mathur',
    contact_email: 'pwd-dispatch@civicfix.gov',
    contact_phone: '+91 11 2345 6701',
    description: 'Responsible for arterial roads, pothole repairs, bridges, flyovers, pedestrian walkways, and structural municipal civil works.',
    categories: ['Roads and Footpaths'],
  },
  {
    id: 'dept-swm',
    name: 'Solid Waste Management',
    code: 'SWM',
    head_of_department: 'Director Sunita Rao',
    contact_email: 'swm-ops@civicfix.gov',
    contact_phone: '+91 11 2345 6702',
    description: 'Management of secondary garbage collection points, waste dumpsters, street sweeping, debris removal, and sanitary landfill operations.',
    categories: ['Garbage and Cleanliness'],
  },
  {
    id: 'dept-water',
    name: 'Water Supply & Sewerage Board',
    code: 'WSSB',
    head_of_department: 'Superintending Engineer Karan Singh',
    contact_email: 'waterboard-hotline@civicfix.gov',
    contact_phone: '+91 11 2345 6703',
    description: 'Potable water supply distribution network, burst water main patching, sewerage pipes, and stormwater drainage maintenance.',
    categories: ['Water Supply', 'Drainage and Sewage'],
  },
  {
    id: 'dept-elec',
    name: 'Electricity & Street Lighting',
    code: 'ESL',
    head_of_department: 'Divisional Officer Arun Mehta',
    contact_email: 'lighting-control@civicfix.gov',
    contact_phone: '+91 11 2345 6704',
    description: 'Maintenance of city streetlights, high-mast illumination, transformer safety fencing, and public electricity outages.',
    categories: ['Streetlights and Public Electricity'],
  },
  {
    id: 'dept-parks',
    name: 'Parks & Horticulture',
    code: 'P&H',
    head_of_department: 'Chief Horticulturist Dr. Vandana Roy',
    contact_email: 'horticulture@civicfix.gov',
    contact_phone: '+91 11 2345 6705',
    description: 'Public parks, community green spaces, children playgrounds, civic gardens, and urban tree maintenance.',
    categories: ['Parks and Public Facilities'],
  },
  {
    id: 'dept-traffic',
    name: 'Traffic & Urban Mobility',
    code: 'TUM',
    head_of_department: 'Traffic Safety Director Vikram Adhikari',
    contact_email: 'traffic-safety@civicfix.gov',
    contact_phone: '+91 11 2345 6706',
    description: 'Traffic signals, pedestrian crossings, speed humps, road signage, and junction traffic hazard mitigation.',
    categories: ['Traffic and Public Safety'],
  },
  {
    id: 'dept-env',
    name: 'Environmental Protection Cell',
    code: 'EPC',
    head_of_department: 'Environmental Officer Shweta Nair',
    contact_email: 'eco-action@civicfix.gov',
    contact_phone: '+91 11 2345 6707',
    description: 'Fallen trees, dangerous branches, air & noise pollution hotspots, and storm emergency response.',
    categories: ['Environment and Fallen Trees', 'Other Civic Issues'],
  },
];

// UUID detection helper to bridge demo string IDs vs PostgreSQL UUIDs
const isValidUUID = (str?: string): boolean => {
  if (!str) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
};

// Seed fallback UUIDs for demo personas when querying Supabase without active auth session
const DEMO_CITIZEN_UUID = 'a0000000-0000-0000-0000-000000000001';
const DEMO_ADMIN_UUID = 'c0000000-0000-0000-0000-000000000001';
const DEMO_STAFF_UUID = 'b0000000-0000-0000-0000-000000000001';

/**
 * Maps a Supabase `issues` table row and relational tables into frontend Complaint model
 */
function mapDbIssueToComplaint(
  issue: any,
  images: any[] = [],
  updates: any[] = [],
  feedback?: any
): Complaint {
  const parsedLocation =
    typeof issue.location === 'string'
      ? JSON.parse(issue.location)
      : issue.location || { address: 'Unknown Location', lat: 28.6139, lng: 77.209 };

  const imageList = (images && images.length > 0)
    ? images.map((img: any) => img.image_url)
    : (issue.images || (issue.image_url ? [issue.image_url] : []));

  const timelineEvents: TimelineEvent[] = (updates && updates.length > 0)
    ? updates.map((u: any) => ({
        id: u.id,
        complaint_id: u.issue_id,
        status: (u.new_status || 'reported') as ComplaintStatus,
        title: u.title,
        description: u.description,
        performed_by_name: u.performed_by_name || 'System Operator',
        role: u.role || 'admin',
        timestamp: u.created_at,
        attachment_url: u.attachment_url,
      }))
    : [
        {
          id: `tl-init-${issue.id}`,
          complaint_id: issue.id,
          status: (issue.status || 'reported') as ComplaintStatus,
          title: 'Complaint Registered',
          description: `Grievance registered. Location: ${parsedLocation.address}`,
          performed_by_name: issue.citizen_name || 'Citizen',
          role: 'citizen',
          timestamp: issue.created_at,
        },
      ];

  return {
    id: issue.id,
    ticket_number: issue.ticket_number,
    title: issue.title,
    description: issue.description,
    category: issue.category as ComplaintCategory,
    status: issue.status as ComplaintStatus,
    priority: issue.priority as ComplaintPriority,
    location: parsedLocation,
    image_url: imageList[0] || issue.resolution_evidence_url || undefined,
    images: imageList,
    citizen_id: issue.citizen_id,
    citizen_name: issue.citizen_name,
    citizen_email: issue.citizen_email,
    assigned_staff_id: issue.assigned_staff_id,
    assigned_staff_name: issue.assigned_staff_name,
    assigned_department: issue.assigned_department,
    target_resolution_date: issue.target_resolution_date,
    resolution_evidence_url: issue.resolution_evidence_url,
    resolution_notes: issue.resolution_notes,
    resolved_at: issue.resolved_at,
    rejection_reason: issue.rejection_reason,
    rejected_at: issue.rejected_at,
    reopen_reason: issue.reopen_reason,
    reopened_at: issue.reopened_at,
    feedback_rating: feedback?.rating,
    feedback_comment: feedback?.comment,
    feedback_submitted_at: feedback?.created_at,
    upvotes: issue.upvotes || 0,
    created_at: issue.created_at,
    updated_at: issue.updated_at,
    timeline: timelineEvents,
  };
}

/**
 * Sanitizes a complaint for public / unauthenticated viewing.
 * Strips citizen email, phone, personal contact details, and internal notes.
 */
export function sanitizeComplaintForPublic(c: Complaint): Complaint {
  return {
    ...c,
    citizen_email: undefined,
    citizen_name: c.citizen_name ? `${c.citizen_name.split(' ')[0]} (Verified Resident)` : 'Verified Resident',
    comments: (c.comments || []).filter((item) => !item.is_internal),
    timeline: (c.timeline || []).filter(
      (item) => !item.is_internal && !item.title?.toLowerCase().includes('internal')
    ),
  };
}

export class IssueService {
  static sanitizeForPublic(complaint: Complaint): Complaint {
    return sanitizeComplaintForPublic(complaint);
  }
  private static getStoredComplaints(): Complaint[] {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!saved) {
      return [];
    }
    try {
      const parsed: Complaint[] = JSON.parse(saved);
      // Filter out legacy dummy mock complaint IDs so old sample records never appear
      const legacyMockIds = new Set([
        'comp-101', 'comp-102', 'comp-103', 'comp-104', 'comp-105',
        'comp-106', 'comp-107', 'comp-108', 'comp-109',
        'issue-1', 'issue-2', 'issue-3'
      ]);
      const sanitized = parsed.filter(c => !legacyMockIds.has(c.id) && !c.ticket_number?.startsWith('CF-2025-10'));
      if (sanitized.length !== parsed.length) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sanitized));
      }
      return sanitized;
    } catch {
      return [];
    }
  }

  private static saveComplaints(complaints: Complaint[]): void {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(complaints));
  }

  static async getComplaints(filters?: FilterParams): Promise<Complaint[]> {
    if (isSupabaseConfigured) {
      try {
        let query = supabase.from('issues').select(`
          *,
          issue_images (
            id,
            image_url,
            storage_path,
            created_at
          ),
          issue_updates (
            id,
            issue_id,
            old_status,
            new_status,
            title,
            description,
            performed_by_name,
            role,
            attachment_url,
            created_at
          )
        `).order('created_at', { ascending: false });

        if (filters?.citizen_id && isValidUUID(filters.citizen_id)) {
          query = query.eq('citizen_id', filters.citizen_id);
        }
        if (filters?.status && filters.status !== 'all') {
          query = query.eq('status', filters.status);
        }
        if (filters?.category && filters.category !== 'all') {
          query = query.eq('category', filters.category);
        }
        if (filters?.priority && filters.priority !== 'all') {
          query = query.eq('priority', filters.priority);
        }
        if (filters?.assigned_staff_id && isValidUUID(filters.assigned_staff_id)) {
          query = query.eq('assigned_staff_id', filters.assigned_staff_id);
        }
        if (filters?.assigned_department) {
          query = query.eq('assigned_department', filters.assigned_department);
        }

        const { data, error } = await query;
        if (error) throw error;
        if (data && data.length > 0) {
          let complaints = data.map((row: any) =>
            mapDbIssueToComplaint(row, row.issue_images || [], row.issue_updates || [])
          );

          if (filters?.search) {
            const q = filters.search.toLowerCase().trim();
            complaints = complaints.filter(
              (c) =>
                c.title.toLowerCase().includes(q) ||
                c.description.toLowerCase().includes(q) ||
                c.location.address.toLowerCase().includes(q) ||
                c.ticket_number.toLowerCase().includes(q) ||
                (c.citizen_name && c.citizen_name.toLowerCase().includes(q))
            );
          }

          if (filters?.isOverdue) {
            complaints = complaints.filter((c) => this.isComplaintOverdue(c));
          }

          return complaints;
        }
      } catch (err) {
        console.warn('Supabase fetch from "issues" failed, falling back to local dataset', err);
      }
    }

    // Local / Mock fallback implementation
    let list = this.getStoredComplaints();

    if (filters?.citizen_id) {
      list = list.filter((c) => c.citizen_id === filters.citizen_id);
    }
    if (filters?.category && filters.category !== 'all') {
      list = list.filter((c) => c.category === filters.category);
    }
    if (filters?.status && filters.status !== 'all') {
      list = list.filter((c) => c.status === filters.status);
    }
    if (filters?.priority && filters.priority !== 'all') {
      list = list.filter((c) => c.priority === filters.priority);
    }
    if (filters?.assigned_staff_id) {
      list = list.filter((c) => c.assigned_staff_id === filters.assigned_staff_id);
    }
    if (filters?.assigned_department) {
      list = list.filter((c) => c.assigned_department === filters.assigned_department);
    }
    if (filters?.ward && filters.ward !== 'all') {
      list = list.filter((c) => c.location.ward?.toLowerCase().includes(filters.ward!.toLowerCase()));
    }
    if (filters?.isOverdue) {
      list = list.filter((c) => this.isComplaintOverdue(c));
    }
    if (filters?.startDate) {
      const start = new Date(filters.startDate).getTime();
      list = list.filter((c) => new Date(c.created_at).getTime() >= start);
    }
    if (filters?.endDate) {
      const end = new Date(filters.endDate).getTime();
      list = list.filter((c) => new Date(c.created_at).getTime() <= end);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.location.address.toLowerCase().includes(q) ||
          c.ticket_number.toLowerCase().includes(q) ||
          (c.location.ward && c.location.ward.toLowerCase().includes(q)) ||
          (c.assigned_staff_name && c.assigned_staff_name.toLowerCase().includes(q)) ||
          (c.citizen_name && c.citizen_name.toLowerCase().includes(q))
      );
    }

    if (filters?.sortBy === 'upvotes') {
      list.sort((a, b) => b.upvotes - a.upvotes);
    } else if (filters?.sortBy === 'oldest') {
      list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    } else if (filters?.sortBy === 'priority') {
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
      list.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
    } else if (filters?.sortBy === 'deadline') {
      list.sort((a, b) => {
        const timeA = a.target_resolution_date ? new Date(a.target_resolution_date).getTime() : Infinity;
        const timeB = b.target_resolution_date ? new Date(b.target_resolution_date).getTime() : Infinity;
        return timeA - timeB;
      });
    } else {
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    return list;
  }

  static async getComplaintById(id: string, viewerRole?: UserRole): Promise<Complaint | null> {
    const sanitizeResult = (item: Complaint | null): Complaint | null => {
      if (!item) return null;
      if (viewerRole === 'staff' || viewerRole === 'admin') return item;
      return {
        ...item,
        comments: (item.comments || []).filter((c) => !c.is_internal),
        timeline: (item.timeline || []).filter(
          (t) => !t.is_internal && !t.title?.toLowerCase().includes('internal')
        ),
      };
    };

    if (isSupabaseConfigured) {
      try {
        let query = supabase.from('issues').select(`
          *,
          issue_images (
            id,
            image_url,
            storage_path,
            created_at
          ),
          issue_updates (
            id,
            issue_id,
            old_status,
            new_status,
            title,
            description,
            performed_by_name,
            role,
            attachment_url,
            created_at
          ),
          issue_feedback (
            rating,
            comment,
            resolved_satisfactorily,
            created_at
          )
        `);

        if (isValidUUID(id)) {
          query = query.eq('id', id);
        } else {
          query = query.eq('ticket_number', id);
        }

        const { data, error } = await query.single();
        if (error && error.code !== 'PGRST116') throw error;
        if (data) {
          const feedback = Array.isArray(data.issue_feedback) ? data.issue_feedback[0] : data.issue_feedback;
          const mapped = mapDbIssueToComplaint(data, data.issue_images || [], data.issue_updates || [], feedback);
          return sanitizeResult(mapped);
        }
      } catch (err) {
        console.warn('Supabase fetch single issue failed, checking local storage', err);
      }
    }
    const list = this.getStoredComplaints();
    const found = list.find((c) => c.id === id || c.ticket_number === id) || null;
    return sanitizeResult(found);
  }

  static async checkNearbyDuplicates(
    category: string,
    lat: number,
    lng: number,
    title: string
  ): Promise<Complaint[]> {
    const list = this.getStoredComplaints();
    return list.filter((c) => {
      if (c.status === 'resolved' || c.status === 'rejected') return false;
      const isSameCategory = c.category === category;
      const latDiff = Math.abs(c.location.lat - lat);
      const lngDiff = Math.abs(c.location.lng - lng);
      const isNearby = latDiff < 0.015 && lngDiff < 0.015;

      const titleWords = title.toLowerCase().split(/\s+/).filter(w => w.length > 3);
      const cTitle = c.title.toLowerCase();
      const hasWordOverlap = titleWords.some(w => cTitle.includes(w));

      return (isSameCategory && isNearby) || hasWordOverlap;
    });
  }

  static async createComplaint(
    complaintData: Omit<Complaint, 'id' | 'ticket_number' | 'created_at' | 'updated_at' | 'upvotes'>
  ): Promise<Complaint> {
    const timestamp = new Date().toISOString();
    const randomTicketSuffix = Math.floor(1000 + Math.random() * 9000);
    const ticketNumber = `CF-${new Date().getFullYear()}-${randomTicketSuffix}`;
    const newId = `comp-${Date.now()}`;

    const citizenUUID = isValidUUID(complaintData.citizen_id)
      ? complaintData.citizen_id
      : DEMO_CITIZEN_UUID;

    if (isSupabaseConfigured) {
      try {
        const issuePayload = {
          ticket_number: ticketNumber,
          title: complaintData.title,
          description: complaintData.description,
          category: complaintData.category,
          priority: complaintData.priority,
          status: 'reported',
          location: complaintData.location,
          citizen_id: citizenUUID,
          citizen_name: complaintData.citizen_name || 'Citizen Aarav',
          citizen_email: complaintData.citizen_email || 'citizen@civicfix.gov',
          created_at: timestamp,
          updated_at: timestamp,
        };

        const { data: createdIssue, error: issueError } = await supabase
          .from('issues')
          .insert([issuePayload])
          .select()
          .single();

        if (issueError) throw issueError;

        // Upload/Record image references
        const imagesToInsert = (complaintData.images || []).map((imgUrl) => ({
          issue_id: createdIssue.id,
          storage_path: imgUrl.startsWith('http') ? imgUrl : `evidence/${createdIssue.id}`,
          image_url: imgUrl,
          uploaded_by: citizenUUID,
          mime_type: 'image/jpeg',
        }));

        if (imagesToInsert.length > 0) {
          await supabase.from('issue_images').insert(imagesToInsert);
        }

        // Insert initial audit timeline entry in issue_updates
        await supabase.from('issue_updates').insert([
          {
            issue_id: createdIssue.id,
            new_status: 'reported',
            title: 'Complaint Registered',
            description: `Grievance submitted by ${complaintData.citizen_name}. GPS: ${complaintData.location.address}`,
            performed_by: citizenUUID,
            performed_by_name: complaintData.citizen_name,
            role: 'citizen',
            created_at: timestamp,
          },
        ]);

        // Create notification for citizen
        await supabase.from('notifications').insert([
          {
            user_id: citizenUUID,
            issue_id: createdIssue.id,
            title: 'Complaint Lodged Successfully',
            message: `Your grievance "${complaintData.title}" has been registered with ticket ${createdIssue.ticket_number}.`,
            type: 'status_change',
            action_url: `/citizen/complaints/${createdIssue.id}`,
          },
        ]);

        const mapped = mapDbIssueToComplaint(
          createdIssue,
          imagesToInsert,
          [
            {
              id: `tl-init-${createdIssue.id}`,
              issue_id: createdIssue.id,
              new_status: 'reported',
              title: 'Complaint Registered',
              description: `Grievance submitted by ${complaintData.citizen_name}. GPS: ${complaintData.location.address}`,
              performed_by_name: complaintData.citizen_name,
              role: 'citizen',
              created_at: timestamp,
            },
          ]
        );

        // Update local storage backup
        const current = this.getStoredComplaints();
        this.saveComplaints([mapped, ...current]);
        this.pushNotification({
          user_id: citizenUUID,
          title: 'Complaint Lodged Successfully',
          message: `Your grievance "${complaintData.title}" has been registered with ticket ${createdIssue.ticket_number}.`,
          complaint_id: createdIssue.id,
          ticket_number: createdIssue.ticket_number,
          type: 'status_change',
        });
        return mapped;
      } catch (err) {
        console.error('Failed to create in Supabase, saving to local store:', err);
      }
    }

    const initialTimeline: TimelineEvent[] = [
      {
        id: `tl-${Date.now()}-1`,
        complaint_id: newId,
        status: 'reported',
        title: 'Complaint Registered',
        description: `Grievance submitted by ${complaintData.citizen_name}. GPS: ${complaintData.location.address}`,
        performed_by_name: complaintData.citizen_name,
        role: 'citizen',
        timestamp,
      },
    ];

    const newComplaint: Complaint = {
      ...complaintData,
      id: newId,
      ticket_number: ticketNumber,
      status: 'reported',
      created_at: timestamp,
      updated_at: timestamp,
      upvotes: 0,
      images: complaintData.images || (complaintData.image_url ? [complaintData.image_url] : []),
      timeline: initialTimeline,
    };

    const current = this.getStoredComplaints();
    const updated = [newComplaint, ...current];
    this.saveComplaints(updated);

    this.pushNotification({
      user_id: complaintData.citizen_id || 'citizen-01',
      title: 'Complaint Lodged Successfully',
      message: `Your grievance "${complaintData.title}" has been registered with ticket ${ticketNumber}.`,
      complaint_id: newId,
      ticket_number: ticketNumber,
      type: 'status_change',
    });

    return newComplaint;
  }

  static async updateComplaint(
    id: string,
    updates: Partial<Complaint>,
    options?: { skipStaffNotification?: boolean }
  ): Promise<Complaint> {
    const timestamp = new Date().toISOString();
    const current = this.getStoredComplaints();
    const index = current.findIndex((c) => c.id === id);

    const existing = index !== -1 ? current[index] : null;
    const preUpdateSnapshot =
      existing || (isSupabaseConfigured ? await this.getComplaintById(id, 'admin') : null);

    let supabaseSynced = false;

    if (isSupabaseConfigured && isValidUUID(id)) {
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionUser = sessionData?.session?.user || null;

      if (!sessionUser) {
        if (!existing) {
          throw new Error(
            'Cloud database update requires an authenticated Supabase Admin session. Please sign in with a live Admin account.'
          );
        }
      } else {
        const dbUpdates: any = {
          updated_at: timestamp,
        };
        if (updates.status) dbUpdates.status = updates.status;
        if (updates.priority) dbUpdates.priority = updates.priority;
        if (updates.category) dbUpdates.category = updates.category;
        if (updates.assigned_staff_id) {
          if (!isValidUUID(updates.assigned_staff_id)) {
            throw new Error(
              `Cannot assign complaint in Cloud Mode: Officer "${updates.assigned_staff_name || updates.assigned_staff_id}" does not have a valid cloud user UUID.`
            );
          }
          dbUpdates.assigned_staff_id = updates.assigned_staff_id;
        }
        if (updates.assigned_staff_name !== undefined) dbUpdates.assigned_staff_name = updates.assigned_staff_name;
        if (updates.assigned_department !== undefined) dbUpdates.assigned_department = updates.assigned_department;
        if (updates.target_resolution_date) dbUpdates.target_resolution_date = updates.target_resolution_date;
        if (updates.resolution_notes !== undefined) dbUpdates.resolution_notes = updates.resolution_notes;
        if (updates.resolution_evidence_url !== undefined) dbUpdates.resolution_evidence_url = updates.resolution_evidence_url;
        if (updates.resolved_at) dbUpdates.resolved_at = updates.resolved_at;
        if (updates.rejection_reason !== undefined) dbUpdates.rejection_reason = updates.rejection_reason;
        if (updates.rejected_at) dbUpdates.rejected_at = updates.rejected_at;
        if (updates.reopen_reason !== undefined) dbUpdates.reopen_reason = updates.reopen_reason;
        if (updates.reopened_at) dbUpdates.reopened_at = updates.reopened_at;

        try {
          const { data: updatedRows, error } = await supabase
            .from('issues')
            .update(dbUpdates)
            .eq('id', id)
            .select('id');

          if (error) {
            throw Object.assign(
              new Error(`Supabase update failed (${error.code || 'DB'}): ${error.message}`),
              { isDbPolicyOrValidationError: true }
            );
          }

          if (!updatedRows || updatedRows.length === 0) {
            throw Object.assign(
              new Error(
                'Assignment could not be saved: database rejected the update (check Admin RLS permissions or complaint ID).'
              ),
              { isDbPolicyOrValidationError: true }
            );
          }

          supabaseSynced = true;
          const actorUUID = sessionUser.id;

          // Record status change in issue_updates audit table
          if (updates.status || updates.resolution_notes) {
            const statusTitle =
              updates.status === 'resolved'
                ? 'Work Completed & Verified'
                : updates.status === 'in_progress'
                ? 'On-Site Work Commenced'
                : updates.status === 'assigned'
                ? `Assigned to ${updates.assigned_department || 'Department'}`
                : updates.status === 'under_review'
                ? 'Under Municipal Review'
                : updates.status === 'rejected'
                ? 'Grievance Rejected'
                : updates.status === 'reopened'
                ? 'Reopening Requested by Citizen'
                : 'Status Update';

            const { error: updateLogErr } = await supabase.from('issue_updates').insert([
              {
                issue_id: id,
                old_status: preUpdateSnapshot?.status,
                new_status: updates.status || preUpdateSnapshot?.status,
                title: statusTitle,
                description:
                  updates.resolution_notes ||
                  updates.rejection_reason ||
                  updates.reopen_reason ||
                  `Status updated to ${updates.status}`,
                performed_by: actorUUID,
                performed_by_name: updates.assigned_staff_name || sessionUser.user_metadata?.name || 'Municipal Supervisor',
                role: updates.status === 'reopened' ? 'citizen' : 'admin',
                attachment_url: updates.resolution_evidence_url,
                created_at: timestamp,
              },
            ]);
            if (updateLogErr) {
              console.warn('Supabase issue_updates insert warning:', updateLogErr.message);
            }
          }

          // Record staff assignment if dispatched
          if (updates.assigned_staff_id && isValidUUID(updates.assigned_staff_id)) {
            await supabase
              .from('staff_assignments')
              .update({ status: 'reassigned' })
              .eq('issue_id', id)
              .eq('status', 'active');

            const { error: assignErr } = await supabase.from('staff_assignments').insert([
              {
                issue_id: id,
                staff_id: updates.assigned_staff_id,
                assigned_by: actorUUID,
                department: updates.assigned_department || 'Engineering',
                target_deadline: updates.target_resolution_date,
                status: 'active',
              },
            ]);
            if (assignErr) {
              console.warn('Supabase staff_assignments insert warning:', assignErr.message);
            }
          }
        } catch (err: any) {
          // Never swallow explicit RLS, permission, auth, or constraint errors
          if (err?.isDbPolicyOrValidationError || !existing) {
            throw err instanceof Error ? err : new Error('Failed to update complaint in Supabase.');
          }
          console.warn('Supabase network update failed, falling back to local dataset:', err);
        }
      }
    }

    const baseRecord = existing || preUpdateSnapshot;
    if (!baseRecord) {
      throw new Error(`Complaint with id ${id} not found.`);
    }

    const newTimeline = [...(baseRecord.timeline || [])];

    if (updates.status && updates.status !== baseRecord.status) {
      const statusTitles: Record<string, string> = {
        under_review: 'Under Municipal Review',
        assigned: `Assigned to ${updates.assigned_department || baseRecord.assigned_department || 'Department'}`,
        in_progress: 'Field Work In Progress',
        resolved: 'Resolution Completed & Verified',
        rejected: 'Report Closed / Rejected',
        reopened: 'Reopening Requested by Citizen',
      };

      newTimeline.push({
        id: `tl-${Date.now()}`,
        complaint_id: id,
        status: updates.status,
        title: statusTitles[updates.status] || `Status updated to ${updates.status}`,
        description:
          updates.status === 'reopened'
            ? updates.reopen_reason || 'Citizen indicated issue is still persistent on site.'
            : updates.status === 'rejected'
            ? updates.rejection_reason || 'Report reviewed and determined outside municipal purview or invalid.'
            : updates.resolution_notes || 'Status changed in municipal records.',
        performed_by_name:
          updates.status === 'reopened'
            ? baseRecord.citizen_name || 'Citizen'
            : updates.status === 'resolved' || updates.status === 'in_progress'
            ? updates.assigned_staff_name || baseRecord.assigned_staff_name || 'Field Officer'
            : 'Municipal Supervisor',
        role:
          updates.status === 'reopened'
            ? 'citizen'
            : updates.status === 'in_progress' || updates.status === 'resolved'
            ? 'staff'
            : 'admin',
        timestamp,
        attachment_url: updates.resolution_evidence_url,
      });

      // Dispatch in-app notification to the reporting citizen
      const notifTitles: Record<string, string> = {
        under_review: 'Complaint Under Review',
        assigned: 'Field Officer Assigned',
        in_progress: 'Work Commenced on Site',
        resolved: 'Resolution Completed 🎉',
        rejected: 'Grievance Rejected',
        reopened: 'Complaint Reopened ⚠️',
      };

      const notifMessages: Record<string, string> = {
        under_review: `Your complaint (${baseRecord.ticket_number}) is currently under review by municipal supervisors.`,
        assigned: `Officer ${updates.assigned_staff_name || 'Assigned'} (${updates.assigned_department || 'Municipal Dept'}) was dispatched for ${baseRecord.ticket_number}.`,
        in_progress: `Municipal field crew has commenced repair work on site for ${baseRecord.ticket_number}.`,
        resolved: `Resolution proof has been uploaded for ${baseRecord.ticket_number}. Please inspect and rate the quality of work.`,
        rejected: `Report ${baseRecord.ticket_number} was reviewed and rejected. Reason: ${updates.rejection_reason || 'Outside municipal purview'}.`,
        reopened: `Citizen reported persistence of defect on site for ${baseRecord.ticket_number}. Rationale: ${updates.reopen_reason || 'Issue still ongoing'}.`,
      };

      if (notifTitles[updates.status] && baseRecord.citizen_id) {
        await this.pushNotification({
          user_id: baseRecord.citizen_id,
          title: notifTitles[updates.status],
          message: notifMessages[updates.status],
          complaint_id: baseRecord.id,
          ticket_number: baseRecord.ticket_number,
          type: updates.status === 'reopened' ? 'reopened' : 'status_change',
        });
      }
    }

    // If assigned directly via updateComplaint (e.g., AdminComplaintDetailPage) and staff changed, notify new officer once
    if (
      !options?.skipStaffNotification &&
      updates.assigned_staff_id &&
      updates.assigned_staff_id !== baseRecord.assigned_staff_id
    ) {
      await this.pushNotification({
        user_id: updates.assigned_staff_id,
        title: 'New Complaint Dispatched',
        message: `Ticket ${baseRecord.ticket_number} (${updates.category || baseRecord.category}) was assigned to you.`,
        complaint_id: baseRecord.id,
        ticket_number: baseRecord.ticket_number,
        type: 'assignment',
      });
    }

    if (supabaseSynced && !existing) {
      const refreshed = await this.getComplaintById(id, 'admin');
      if (refreshed) return refreshed;
    }

    const updatedItem: Complaint = {
      ...baseRecord,
      ...updates,
      timeline: newTimeline,
      updated_at: timestamp,
    };

    if (index !== -1) {
      current[index] = updatedItem;
      this.saveComplaints(current);
    }
    return updatedItem;
  }

  static async reopenComplaint(id: string, reason: string, citizenName: string = 'Citizen'): Promise<Complaint> {
    const complaint = await this.getComplaintById(id);
    const updated = await this.updateComplaint(id, {
      status: 'reopened',
      reopen_reason: reason,
      reopened_at: new Date().toISOString(),
    });

    await this.logAuditEvent(
      'Complaint Reopened',
      `Citizen ${citizenName} reopened grievance #${updated.ticket_number}. Defect persistence rationale: "${reason}"`,
      { id: updated.citizen_id || 'user-citizen-01', name: citizenName, role: 'citizen' },
      { id: updated.id, ticket_number: updated.ticket_number }
    );

    return updated;
  }

  static async submitFeedback(id: string, rating: number, comment: string): Promise<Complaint> {
    if (isSupabaseConfigured && isValidUUID(id)) {
      try {
        await supabase.from('issue_feedback').insert([
          {
            issue_id: id,
            citizen_id: DEMO_CITIZEN_UUID,
            rating,
            comment,
            resolved_satisfactorily: rating >= 3,
          },
        ]);
      } catch (err) {
        console.warn('Supabase feedback insert error:', err);
      }
    }

    const updated = await this.updateComplaint(id, {
      feedback_rating: rating,
      feedback_comment: comment,
      feedback_submitted_at: new Date().toISOString(),
    });

    await this.logAuditEvent(
      'Citizen Feedback Submitted',
      `Citizen rated resolution ${rating} out of 5 stars with comment: "${comment || 'No comment provided'}"`,
      { id: updated.citizen_id || 'user-citizen-01', name: updated.citizen_name || 'Citizen', role: 'citizen' },
      { id: updated.id, ticket_number: updated.ticket_number }
    );

    return updated;
  }

  static async toggleUpvote(id: string): Promise<Complaint> {
    const current = this.getStoredComplaints();
    const index = current.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Complaint not found');

    const item = current[index];
    const isUpvoted = item.user_has_upvoted;
    item.upvotes = isUpvoted ? Math.max(0, item.upvotes - 1) : item.upvotes + 1;
    item.user_has_upvoted = !isUpvoted;

    current[index] = item;
    this.saveComplaints(current);

    if (isSupabaseConfigured && isValidUUID(id)) {
      supabase.from('issues').update({ upvotes: item.upvotes }).eq('id', id).then();
    }

    return item;
  }

  // --- NOTIFICATIONS MANAGEMENT ---
  static async pushNotification(notification: {
    user_id: string;
    title: string;
    message: string;
    complaint_id?: string;
    ticket_number?: string;
    type?: NotificationItem['type'];
  }): Promise<NotificationItem> {
    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      user_id: notification.user_id,
      title: notification.title,
      message: notification.message,
      complaint_id: notification.complaint_id,
      ticket_number: notification.ticket_number,
      read: false,
      created_at: new Date().toISOString(),
      type: notification.type || 'status_change',
    };

    // Push to Supabase if configured & user ID is valid UUID
    if (isSupabaseConfigured && isValidUUID(notification.user_id)) {
      try {
        const { error } = await supabase.from('notifications').insert([
          {
            user_id: notification.user_id,
            title: notification.title,
            message: notification.message,
            issue_id: notification.complaint_id && isValidUUID(notification.complaint_id) ? notification.complaint_id : null,
            ticket_number: notification.ticket_number,
            read: false,
            type: notification.type || 'status_change',
          },
        ]);
        if (error) {
          console.warn('Supabase notification insert warning:', error.message);
        }
      } catch (err) {
        console.warn('Supabase notification dispatch failed, stored in local cache:', err);
      }
    }

    // Always store in local cache for immediate UI responsiveness & demo persistence
    try {
      const existing = await this.getNotifications();
      const updated = [newNotif, ...existing.filter((n) => n.id !== newNotif.id)];
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('civicfix:notifications-updated', { detail: newNotif }));
    } catch (err) {
      console.warn('Local notification cache error:', err);
    }

    return newNotif;
  }

  static async getNotifications(userId?: string): Promise<NotificationItem[]> {
    if (isSupabaseConfigured && userId && isValidUUID(userId)) {
      try {
        const { data, error } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });
        if (error) throw error;
        if (data && data.length > 0) {
          return data.map((n: any) => ({
            id: n.id,
            user_id: n.user_id,
            title: n.title,
            message: n.message,
            complaint_id: n.issue_id,
            ticket_number: n.ticket_number || (n.issue_id ? n.issue_id.slice(0, 8) : undefined),
            read: Boolean(n.read ?? n.is_read ?? false),
            created_at: n.created_at,
            type: (n.type || 'status_change') as any,
          }));
        }
      } catch (err) {
        console.warn('Supabase notifications fetch error:', err);
      }
    }

    // Local storage fallback (Demo Mode)
    const saved = localStorage.getItem(NOTIFICATIONS_KEY);
    if (saved) {
      try {
        const parsed: NotificationItem[] = JSON.parse(saved);
        const legacyMockNotifIds = new Set(['notif-1', 'notif-2', 'notif-3']);
        const sanitized = parsed.filter(n => !legacyMockNotifIds.has(n.id));
        if (sanitized.length !== parsed.length) {
          localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(sanitized));
        }

        // If userId is provided, filter strictly by matching user ID or recognized persona alias
        if (userId) {
          return sanitized.filter((n) => {
            if (n.user_id === userId) return true;
            // Staff A aliases
            if (
              (userId === 'staff-01' || userId === 'user-staff-01') &&
              (n.user_id === 'staff-01' || n.user_id === 'user-staff-01')
            ) {
              return true;
            }
            // Staff B aliases
            if (
              (userId === 'staff-02' || userId === 'user-staff-02') &&
              (n.user_id === 'staff-02' || n.user_id === 'user-staff-02')
            ) {
              return true;
            }
            return false;
          });
        }

        return sanitized;
      } catch {}
    }
    return [];
  }

  static async markNotificationRead(id: string): Promise<void> {
    if (isSupabaseConfigured && isValidUUID(id)) {
      try {
        await supabase.from('notifications').update({ read: true }).eq('id', id);
      } catch (err) {
        console.warn('Supabase notification read update error:', err);
      }
    }

    // Track dynamic alert read status in persistent set
    try {
      const readSet = new Set<string>();
      const existingReads = localStorage.getItem('civicfix_read_notif_ids');
      if (existingReads) {
        JSON.parse(existingReads).forEach((item: string) => readSet.add(item));
      }
      readSet.add(id);
      localStorage.setItem('civicfix_read_notif_ids', JSON.stringify(Array.from(readSet)));
    } catch {}

    const notifs = await this.getNotifications();
    const updated = notifs.map(n => n.id === id ? { ...n, read: true } : n);
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('civicfix:notifications-updated'));
  }

  static async markAllNotificationsRead(userId?: string): Promise<void> {
    if (isSupabaseConfigured && userId && isValidUUID(userId)) {
      try {
        await supabase.from('notifications').update({ read: true }).eq('user_id', userId);
      } catch (err) {
        console.warn('Supabase mark all notifications error:', err);
      }
    }

    // Persist all read for the user
    try {
      const readSet = new Set<string>();
      const existingReads = localStorage.getItem('civicfix_read_notif_ids');
      if (existingReads) {
        JSON.parse(existingReads).forEach((item: string) => readSet.add(item));
      }
      const staffNotifs = userId ? await this.getStaffNotifications(userId) : [];
      staffNotifs.forEach((n) => readSet.add(n.id));
      localStorage.setItem('civicfix_read_notif_ids', JSON.stringify(Array.from(readSet)));
    } catch {}

    const notifs = await this.getNotifications();
    const updated = notifs.map(n => {
      const matchesUser =
        !userId ||
        n.user_id === userId ||
        ((userId === 'staff-01' || userId === 'user-staff-01') && (n.user_id === 'staff-01' || n.user_id === 'user-staff-01')) ||
        ((userId === 'staff-02' || userId === 'user-staff-02') && (n.user_id === 'staff-02' || n.user_id === 'user-staff-02'));
      return matchesUser ? { ...n, read: true } : n;
    });
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('civicfix:notifications-updated'));
  }

  // --- STAFF WORKFLOW ACTIONS ---
  static async startWork(
    id: string,
    staffUser: { id: string; name: string; department?: string }
  ): Promise<Complaint> {
    const updated = await this.updateComplaint(id, {
      status: 'in_progress',
      assigned_staff_id: staffUser.id,
      assigned_staff_name: staffUser.name,
      assigned_department: staffUser.department,
    });

    await this.logAuditEvent(
      'Field Work Commenced',
      `Officer ${staffUser.name} commenced active repair operations on-site.`,
      { id: staffUser.id, name: staffUser.name, role: 'staff' },
      { id: updated.id, ticket_number: updated.ticket_number }
    );

    return updated;
  }

  static async recordProgressUpdate(
    id: string,
    title: string,
    description: string,
    staffUser: { id: string; name: string; department?: string },
    attachmentUrl?: string
  ): Promise<Complaint> {
    const current = this.getStoredComplaints();
    const index = current.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Complaint not found');

    const existing = current[index];
    const timestamp = new Date().toISOString();

    const progressEvent: TimelineEvent = {
      id: `tl-progress-${Date.now()}`,
      complaint_id: id,
      status: existing.status,
      title: title.trim() || 'Work Progress Milestone',
      description: description.trim(),
      performed_by_name: staffUser.name,
      role: 'staff',
      timestamp,
      attachment_url: attachmentUrl,
    };

    const newTimeline = [...(existing.timeline || []), progressEvent];
    const updatedItem: Complaint = {
      ...existing,
      timeline: newTimeline,
      updated_at: timestamp,
    };

    current[index] = updatedItem;
    this.saveComplaints(current);

    if (existing.citizen_id) {
      this.pushNotification({
        user_id: existing.citizen_id,
        title: `Work Progress: ${existing.ticket_number}`,
        message: `${title}: ${description.slice(0, 100)}...`,
        complaint_id: existing.id,
        ticket_number: existing.ticket_number,
        type: 'status_change',
      });
    }

    await this.logAuditEvent(
      'Work Progress Recorded',
      `Field Officer ${staffUser.name}: ${title} - ${description.slice(0, 80)}`,
      { id: staffUser.id, name: staffUser.name, role: 'staff' },
      { id: updatedItem.id, ticket_number: updatedItem.ticket_number }
    );

    return updatedItem;
  }

  static async addInternalNote(
    id: string,
    content: string,
    staffUser: { id: string; name: string; department?: string }
  ): Promise<Complaint> {
    const current = this.getStoredComplaints();
    const index = current.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Complaint not found');

    const existing = current[index];
    const timestamp = new Date().toISOString();

    const internalComment = {
      id: `comm-int-${Date.now()}`,
      complaint_id: id,
      user_id: staffUser.id,
      user_name: staffUser.name,
      user_role: 'staff' as const,
      content: content.trim(),
      created_at: timestamp,
      is_internal: true,
    };

    const internalTimelineEvent: TimelineEvent = {
      id: `tl-internal-${Date.now()}`,
      complaint_id: id,
      status: existing.status,
      title: 'Internal Operational Note',
      description: content.trim(),
      performed_by_name: staffUser.name,
      role: 'staff',
      timestamp,
      is_internal: true,
    };

    const updatedItem: Complaint = {
      ...existing,
      comments: [...(existing.comments || []), internalComment],
      timeline: [...(existing.timeline || []), internalTimelineEvent],
      updated_at: timestamp,
    };

    current[index] = updatedItem;
    this.saveComplaints(current);

    await this.logAuditEvent(
      'Internal Operational Note Logged',
      `Field Officer ${staffUser.name} added internal operational note: ${content.slice(0, 60)}...`,
      { id: staffUser.id, name: staffUser.name, role: 'staff' },
      { id: updatedItem.id, ticket_number: updatedItem.ticket_number }
    );

    return updatedItem;
  }

  static async resolveComplaintWithProof(
    id: string,
    resolutionNotes: string,
    resolutionEvidenceUrl: string,
    staffUser: { id: string; name: string; department?: string },
    materialsUsed?: string
  ): Promise<Complaint> {
    const cleanNotes = resolutionNotes.trim();
    const cleanEvidence = resolutionEvidenceUrl.trim();

    if (!cleanNotes || cleanNotes.length < 15) {
      throw new Error('Resolution notes must be at least 15 characters long.');
    }
    if (!cleanEvidence) {
      throw new Error('A resolution proof photograph is mandatory before closing this ticket.');
    }

    const fullNotes = materialsUsed?.trim()
      ? `${cleanNotes} (Materials/Equipment: ${materialsUsed.trim()})`
      : cleanNotes;

    const resolved = await this.updateComplaint(id, {
      status: 'resolved',
      resolved_at: new Date().toISOString(),
      resolution_notes: fullNotes,
      resolution_evidence_url: cleanEvidence,
      assigned_staff_name: staffUser.name,
    });

    await this.logAuditEvent(
      'Resolution Submitted & Verified',
      `Field Officer ${staffUser.name} submitted completion proof and closed ticket ${resolved.ticket_number}. Notes: ${fullNotes.slice(0, 70)}...`,
      { id: staffUser.id, name: staffUser.name, role: 'staff' },
      { id: resolved.id, ticket_number: resolved.ticket_number }
    );

    return resolved;
  }

  static async getStaffNotifications(staffId?: string, department?: string): Promise<NotificationItem[]> {
    if (!staffId) return [];

    // 1. Fetch user-specific notifications for this staff member (e.g. assignments, status updates)
    const directNotifs = await this.getNotifications(staffId);

    // 2. Fetch complaints directly assigned to this staff member for SLA warnings
    const complaints = await this.getComplaints();
    const now = Date.now();
    const staffNotifications: NotificationItem[] = [];

    // Filter complaints strictly assigned to this officer
    const officerComplaints = complaints.filter(
      (c) =>
        (c.assigned_staff_id === staffId ||
          (staffId === 'staff-01' && c.assigned_staff_id === 'user-staff-01') ||
          (staffId === 'staff-02' && c.assigned_staff_id === 'user-staff-02')) &&
        c.status !== 'resolved' &&
        c.status !== 'rejected'
    );

    // Read stored set of acknowledged/read alert IDs
    const readIds = new Set<string>();
    try {
      const savedReads = localStorage.getItem('civicfix_read_notif_ids');
      if (savedReads) {
        JSON.parse(savedReads).forEach((item: string) => readIds.add(item));
      }
    } catch {}

    officerComplaints.forEach((c) => {
      const targetTime = c.target_resolution_date ? new Date(c.target_resolution_date).getTime() : 0;
      const hoursLeft = targetTime ? (targetTime - now) / (3600 * 1000) : 999;

      if (targetTime && targetTime < now) {
        const id = `staff-overdue-${c.id}`;
        staffNotifications.push({
          id,
          user_id: staffId,
          title: '🚨 SLA Overdue Alert',
          message: `Work order ${c.ticket_number} (${c.title}) has exceeded its mandated SLA resolution window. Immediate on-site closure required.`,
          complaint_id: c.id,
          ticket_number: c.ticket_number,
          read: readIds.has(id),
          created_at: c.target_resolution_date || new Date().toISOString(),
          type: 'sla_warning',
        });
      } else if (targetTime && hoursLeft <= 6 && hoursLeft > 0) {
        const id = `staff-approaching-${c.id}`;
        staffNotifications.push({
          id,
          user_id: staffId,
          title: '⏱️ SLA Deadline Approaching',
          message: `Ticket ${c.ticket_number} is due in ${Math.ceil(hoursLeft)} hours. Ensure completion proof is captured and submitted.`,
          complaint_id: c.id,
          ticket_number: c.ticket_number,
          read: readIds.has(id),
          created_at: new Date(Date.now() - 3600000).toISOString(),
          type: 'sla_warning',
        });
      }
    });

    const combined = [...directNotifs, ...staffNotifications];
    // De-duplicate by ID
    const seen = new Set<string>();
    return combined.filter((n) => {
      if (seen.has(n.id)) return false;
      seen.add(n.id);
      return true;
    });
  }

  // --- OVERDUE & SLA CALCULATION ---
  static isComplaintOverdue(c: Complaint): boolean {
    if (c.status === 'resolved' || c.status === 'rejected') return false;
    const now = Date.now();
    if (c.target_resolution_date) {
      return now > new Date(c.target_resolution_date).getTime();
    }
    const defaultSlaHours: Record<string, number> = {
      'Water Supply': 12,
      'Traffic and Public Safety': 12,
      'Garbage and Cleanliness': 24,
      'Drainage and Sewage': 24,
      'Streetlights and Public Electricity': 24,
      'Environment and Fallen Trees': 24,
      'Roads and Footpaths': 48,
      'Other Civic Issues': 48,
      'Parks and Public Facilities': 72,
    };
    const sla = (defaultSlaHours[c.category] || 48) * 3600 * 1000;
    return now - new Date(c.created_at).getTime() > sla;
  }

  // --- AUDIT LOGS ---
  private static getStoredAuditLogs(): AuditLog[] {
    const saved = localStorage.getItem(AUDIT_LOGS_KEY);
    if (!saved) {
      return [];
    }
    try {
      const parsed: AuditLog[] = JSON.parse(saved);
      const legacyMockLogIds = new Set(['log-01', 'log-02', 'log-03', 'log-04', 'log-05']);
      const sanitized = parsed.filter(l => !legacyMockLogIds.has(l.id));
      if (sanitized.length !== parsed.length) {
        localStorage.setItem(AUDIT_LOGS_KEY, JSON.stringify(sanitized));
      }
      return sanitized;
    } catch {
      return [];
    }
  }

  static async getAuditLogs(): Promise<AuditLog[]> {
    return this.getStoredAuditLogs();
  }

  static async logAuditEvent(
    action: string,
    details: string,
    actor: { id: string; name: string; role: UserRole },
    complaint?: { id?: string; ticket_number?: string }
  ): Promise<AuditLog> {
    const newLog: AuditLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      complaint_id: complaint?.id,
      ticket_number: complaint?.ticket_number,
      action,
      details,
      actor_id: actor.id,
      actor_name: actor.name,
      actor_role: actor.role,
      timestamp: new Date().toISOString(),
    };
    const current = this.getStoredAuditLogs();
    const updated = [newLog, ...current];
    localStorage.setItem(AUDIT_LOGS_KEY, JSON.stringify(updated));
    return newLog;
  }

  // --- STAFF WORKFORCE MANAGEMENT ---
  private static getStoredStaff(): StaffMember[] {
    const saved = localStorage.getItem(STAFF_KEY);
    if (!saved) {
      localStorage.setItem(STAFF_KEY, JSON.stringify(INITIAL_STAFF_MEMBERS));
      return INITIAL_STAFF_MEMBERS;
    }
    try {
      const parsed: StaffMember[] = JSON.parse(saved);
      // Normalize any legacy IDs from previous sessions
      const normalized = parsed.map(s => {
        let normId = s.id;
        if (normId === 'user-staff-01') normId = 'staff-01';
        if (normId === 'user-staff-02') normId = 'staff-02';
        return {
          ...s,
          id: normId,
          activeTicketsCount: 0,
          resolvedTicketsCount: 0,
        };
      });
      return normalized;
    } catch {
      return INITIAL_STAFF_MEMBERS;
    }
  }

  static async getStaffMembers(): Promise<StaffMember[]> {
    let baseStaff: StaffMember[] = [];

    // In Cloud Mode with Supabase configured, query registered staff profiles
    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', 'staff')
          .order('name');
        if (!error && data && data.length > 0) {
          baseStaff = data.map((p: any) => ({
            id: p.id,
            name: p.name || 'Field Officer',
            email: p.email || '',
            phone: p.phone || '',
            department: p.department || 'Public Works Department (PWD)',
            role: 'Field Officer',
            avatar_url: p.avatar_url || '',
            activeTicketsCount: 0,
            resolvedTicketsCount: 0,
            status: p.status === 'suspended' ? 'Suspended' : 'On Field Duty',
            account_status: p.status || 'active',
          }));
        }
      } catch (err) {
        console.warn('Supabase fetch staff profiles warning, falling back to local dataset:', err);
      }
    }

    if (baseStaff.length === 0) {
      baseStaff = this.getStoredStaff();
    }

    const complaints = await this.getComplaints();

    return baseStaff.map((staff) => {
      const activeCount = complaints.filter(
        (c) =>
          (c.assigned_staff_id === staff.id ||
            (staff.id === 'staff-01' && c.assigned_staff_id === 'user-staff-01') ||
            (staff.id === 'staff-02' && c.assigned_staff_id === 'user-staff-02') ||
            c.assigned_staff_name === staff.name) &&
          c.status !== 'resolved' &&
          c.status !== 'rejected'
      ).length;
      const resolvedCount = complaints.filter(
        (c) =>
          (c.assigned_staff_id === staff.id ||
            (staff.id === 'staff-01' && c.assigned_staff_id === 'user-staff-01') ||
            (staff.id === 'staff-02' && c.assigned_staff_id === 'user-staff-02') ||
            c.assigned_staff_name === staff.name) &&
          c.status === 'resolved'
      ).length;

      return {
        ...staff,
        activeTicketsCount: activeCount,
        resolvedTicketsCount: resolvedCount,
      };
    });
  }

  static async addStaffMember(data: Omit<StaffMember, 'activeTicketsCount' | 'resolvedTicketsCount'>): Promise<StaffMember> {
    const newStaff: StaffMember = {
      ...data,
      activeTicketsCount: 0,
      resolvedTicketsCount: 0,
      account_status: data.account_status || 'active',
    };
    const current = this.getStoredStaff();
    const updated = [...current, newStaff];
    localStorage.setItem(STAFF_KEY, JSON.stringify(updated));

    await this.logAuditEvent(
      'Staff Member Registered',
      `Registered field staff officer ${newStaff.name} in ${newStaff.department}`,
      { id: 'admin-01', name: 'Elena Rostova', role: 'admin' }
    );

    return newStaff;
  }

  // --- STAFF INVITATION & LIFECYCLE MANAGEMENT ---
  private static getStoredInvitations(): StaffInvitation[] {
    const saved = localStorage.getItem(INVITATIONS_KEY);
    if (!saved) return [];
    try {
      const parsed: StaffInvitation[] = JSON.parse(saved);
      const now = new Date().toISOString();
      return parsed.map(inv => {
        if (inv.status === 'pending' && inv.expires_at < now) {
          return { ...inv, status: 'expired' };
        }
        return inv;
      });
    } catch {
      return [];
    }
  }

  static async getStaffInvitations(): Promise<StaffInvitation[]> {
    return this.getStoredInvitations();
  }

  static async inviteStaffMember(
    data: { email: string; full_name: string; department: string; role?: 'staff' | 'admin' },
    adminName: string = 'Elena Rostova'
  ): Promise<StaffInvitation> {
    const normalizedEmail = data.email.trim().toLowerCase();
    const staffList = this.getStoredStaff();
    if (staffList.some(s => s.email.toLowerCase() === normalizedEmail)) {
      throw new Error(`A staff member with email ${normalizedEmail} is already registered.`);
    }

    const currentInvites = this.getStoredInvitations();
    const nowIso = new Date().toISOString();
    const activeInvite = currentInvites.find(
      inv => inv.email.toLowerCase() === normalizedEmail && inv.status === 'pending' && inv.expires_at > nowIso
    );
    if (activeInvite) {
      throw new Error(`An active pending invitation for ${normalizedEmail} already exists.`);
    }

    const randomHex = Array.from(crypto.getRandomValues(new Uint8Array(24)))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    const tokenHash = `sha256_${randomHex.substring(0, 32)}`;
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

    const newInvite: StaffInvitation = {
      id: `inv-${Date.now()}-${randomHex.substring(0, 6)}`,
      email: normalizedEmail,
      full_name: data.full_name.trim(),
      department: data.department.trim(),
      role: data.role || 'staff',
      token_hash: tokenHash,
      status: 'pending',
      invited_by: 'admin-01',
      invited_by_name: adminName,
      expires_at: expiresAt,
      created_at: nowIso,
      invitation_token: randomHex,
    };

    const updated = [newInvite, ...currentInvites];
    localStorage.setItem(INVITATIONS_KEY, JSON.stringify(updated));

    await this.logAuditEvent(
      'Staff Invitation Issued',
      `Sent invitation to ${newInvite.full_name} (${newInvite.email}) for role ${newInvite.role} in ${newInvite.department}`,
      { id: 'admin-01', name: adminName, role: 'admin' }
    );

    return newInvite;
  }

  static async resendStaffInvitation(id: string, adminName: string = 'Elena Rostova'): Promise<StaffInvitation> {
    const current = this.getStoredInvitations();
    const index = current.findIndex(i => i.id === id);
    if (index === -1) throw new Error('Invitation not found.');
    if (current[index].status === 'revoked') throw new Error('Cannot resend a revoked invitation.');

    const randomHex = Array.from(crypto.getRandomValues(new Uint8Array(24)))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

    current[index] = {
      ...current[index],
      token_hash: `sha256_${randomHex.substring(0, 32)}`,
      status: 'pending',
      expires_at: expiresAt,
      invitation_token: randomHex,
    };

    localStorage.setItem(INVITATIONS_KEY, JSON.stringify(current));

    await this.logAuditEvent(
      'Staff Invitation Resent',
      `Resent invitation to ${current[index].full_name} (${current[index].email}) with renewed 7-day expiration`,
      { id: 'admin-01', name: adminName, role: 'admin' }
    );

    return current[index];
  }

  static async revokeStaffInvitation(id: string, adminName: string = 'Elena Rostova'): Promise<StaffInvitation> {
    const current = this.getStoredInvitations();
    const index = current.findIndex(i => i.id === id);
    if (index === -1) throw new Error('Invitation not found.');

    current[index] = {
      ...current[index],
      status: 'revoked',
    };

    localStorage.setItem(INVITATIONS_KEY, JSON.stringify(current));

    await this.logAuditEvent(
      'Staff Invitation Revoked',
      `Revoked invitation for ${current[index].full_name} (${current[index].email})`,
      { id: 'admin-01', name: adminName, role: 'admin' }
    );

    return current[index];
  }

  static async updateStaffStatus(
    id: string,
    status: 'active' | 'suspended',
    adminName: string = 'Elena Rostova'
  ): Promise<StaffMember> {
    const current = this.getStoredStaff();
    const index = current.findIndex(s => s.id === id);
    if (index === -1) throw new Error('Staff member not found.');

    current[index] = {
      ...current[index],
      account_status: status,
      status: status === 'suspended' ? 'Suspended' : 'Available',
    };

    localStorage.setItem(STAFF_KEY, JSON.stringify(current));

    await this.logAuditEvent(
      status === 'suspended' ? 'Staff Member Suspended' : 'Staff Member Reinstated',
      `Officer ${current[index].name} marked as ${status}. ${status === 'suspended' ? 'Assignment privileges halted.' : 'Active assignment restored.'}`,
      { id: 'admin-01', name: adminName, role: 'admin' }
    );

    return current[index];
  }

  // --- CATEGORIES & SLA RULES ---
  private static getStoredCategories(): CategoryConfig[] {
    const saved = localStorage.getItem(CATEGORIES_KEY);
    if (!saved) {
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(INITIAL_CATEGORIES_CONFIG));
      return INITIAL_CATEGORIES_CONFIG;
    }
    try {
      return JSON.parse(saved);
    } catch {
      return INITIAL_CATEGORIES_CONFIG;
    }
  }

  static async getCategories(): Promise<CategoryConfig[]> {
    return this.getStoredCategories();
  }

  static async updateCategory(id: string, updates: Partial<CategoryConfig>): Promise<CategoryConfig> {
    const current = this.getStoredCategories();
    const index = current.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Category not found');
    current[index] = { ...current[index], ...updates };
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(current));

    await this.logAuditEvent(
      'Category Policy Updated',
      `Updated SLA to ${updates.slaHours ?? current[index].slaHours}h for ${current[index].name}`,
      { id: 'admin-01', name: 'Elena Rostova', role: 'admin' }
    );

    return current[index];
  }

  static async addCategory(cat: Omit<CategoryConfig, 'id'>): Promise<CategoryConfig> {
    const newCat: CategoryConfig = {
      ...cat,
      id: `cat-${Date.now()}`,
    };
    const current = this.getStoredCategories();
    const updated = [...current, newCat];
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(updated));

    await this.logAuditEvent(
      'Civic Category Added',
      `Added new civic service category "${newCat.name}" with ${newCat.slaHours}h SLA`,
      { id: 'admin-01', name: 'Elena Rostova', role: 'admin' }
    );

    return newCat;
  }

  // --- USERS DIRECTORY MANAGEMENT ---
  private static getStoredUsers(): User[] {
    const saved = localStorage.getItem(USERS_KEY);
    if (!saved) {
      localStorage.setItem(USERS_KEY, JSON.stringify(INITIAL_USERS_DIRECTORY));
      return INITIAL_USERS_DIRECTORY;
    }
    try {
      return JSON.parse(saved);
    } catch {
      return INITIAL_USERS_DIRECTORY;
    }
  }

  static async getUsers(): Promise<User[]> {
    return this.getStoredUsers();
  }

  static async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const current = this.getStoredUsers();
    const index = current.findIndex((u) => u.id === id);
    if (index === -1) throw new Error('User not found');
    current[index] = { ...current[index], ...updates };
    localStorage.setItem(USERS_KEY, JSON.stringify(current));

    await this.logAuditEvent(
      'User Profile Modified',
      `Updated details/role for ${current[index].name} (${current[index].role})`,
      { id: 'admin-01', name: 'Elena Rostova', role: 'admin' }
    );

    return current[index];
  }

  static async addUser(userData: Omit<User, 'id' | 'created_at'>): Promise<User> {
    const newUser: User = {
      ...userData,
      id: `user-${Date.now()}`,
      status: 'active',
      created_at: new Date().toISOString(),
    };
    const current = this.getStoredUsers();
    const updated = [newUser, ...current];
    localStorage.setItem(USERS_KEY, JSON.stringify(updated));

    await this.logAuditEvent(
      'Account Created',
      `Created ${newUser.role} account for ${newUser.name} (${newUser.email})`,
      { id: 'admin-01', name: 'Elena Rostova', role: 'admin' }
    );

    return newUser;
  }

  // --- DEPARTMENT MANAGEMENT ---
  private static getStoredDepartments(): Department[] {
    const saved = localStorage.getItem(DEPARTMENTS_KEY);
    if (!saved) {
      localStorage.setItem(DEPARTMENTS_KEY, JSON.stringify(INITIAL_DEPARTMENTS));
      return INITIAL_DEPARTMENTS;
    }
    try {
      return JSON.parse(saved);
    } catch {
      return INITIAL_DEPARTMENTS;
    }
  }

  static async getDepartments(): Promise<Department[]> {
    const baseDepts = this.getStoredDepartments();
    const staff = await this.getStaffMembers();

    return baseDepts.map((d) => {
      const activeStaff = staff.filter((s) => s.department === d.name).length;
      return {
        ...d,
        active_staff_count: activeStaff > 0 ? activeStaff : d.active_staff_count || 1,
      };
    });
  }

  static async addDepartment(deptData: Omit<Department, 'id'>): Promise<Department> {
    const newDept: Department = {
      ...deptData,
      id: `dept-${Date.now()}`,
    };
    const current = this.getStoredDepartments();
    const updated = [...current, newDept];
    localStorage.setItem(DEPARTMENTS_KEY, JSON.stringify(updated));

    await this.logAuditEvent(
      'Department Registered',
      `Registered new municipal department "${newDept.name}" (${newDept.code}) with lead ${newDept.head_of_department}`,
      { id: 'admin-01', name: 'Elena Rostova', role: 'admin' }
    );

    return newDept;
  }

  static async updateDepartment(id: string, updates: Partial<Department>): Promise<Department> {
    const current = this.getStoredDepartments();
    const index = current.findIndex((d) => d.id === id);
    if (index === -1) throw new Error('Department not found');

    const updatedDept = { ...current[index], ...updates };
    current[index] = updatedDept;
    localStorage.setItem(DEPARTMENTS_KEY, JSON.stringify(current));

    await this.logAuditEvent(
      'Department Configuration Modified',
      `Updated details for department "${updatedDept.name}"`,
      { id: 'admin-01', name: 'Elena Rostova', role: 'admin' }
    );

    return updatedDept;
  }

  static async recalculateCategoryDeadlines(
    categoryName: ComplaintCategory,
    newSlaHours: number,
    adminName: string = 'Elena Rostova'
  ): Promise<{ updatedCount: number }> {
    const complaints = this.getStoredComplaints();
    let updatedCount = 0;

    const modified = complaints.map((c) => {
      if (c.category === categoryName && c.status !== 'resolved' && c.status !== 'rejected') {
        const createdTime = new Date(c.created_at).getTime();
        const newDeadline = new Date(createdTime + newSlaHours * 3600 * 1000).toISOString();
        updatedCount++;
        return {
          ...c,
          target_resolution_date: newDeadline,
          updated_at: new Date().toISOString(),
        };
      }
      return c;
    });

    if (updatedCount > 0) {
      this.saveComplaints(modified);
      await this.logAuditEvent(
        'SLA Deadlines Recalculated',
        `Recalculated active deadlines for ${updatedCount} open ticket(s) in category "${categoryName}" to ${newSlaHours}h window`,
        { id: 'admin-01', name: adminName, role: 'admin' }
      );
    }

    return { updatedCount };
  }

  // --- ADMINISTRATIVE ACTIONS & COMMENTS ---
  static async addComment(
    complaintId: string,
    commentData: Omit<ComplaintComment, 'id' | 'complaint_id' | 'created_at'>
  ): Promise<ComplaintComment> {
    const complaint = await this.getComplaintById(complaintId);
    if (!complaint) throw new Error('Complaint not found');

    const newComment: ComplaintComment = {
      ...commentData,
      id: `comment-${Date.now()}`,
      complaint_id: complaintId,
      created_at: new Date().toISOString(),
    };

    const currentComments = complaint.comments || [];
    const updatedComments = [...currentComments, newComment];

    await this.updateComplaint(complaintId, { comments: updatedComments });

    await this.logAuditEvent(
      commentData.is_internal ? 'Internal Note Added' : 'Public Response Posted',
      `${commentData.user_name} (${commentData.user_role}): "${commentData.content.slice(0, 60)}..."`,
      { id: commentData.user_id, name: commentData.user_name, role: commentData.user_role },
      { id: complaint.id, ticket_number: complaint.ticket_number }
    );

    return newComment;
  }

  static async assignStaff(
    complaintId: string,
    staffId: string,
    staffName: string,
    department: string,
    deadlineHours: number = 24,
    notes?: string,
    adminName: string = 'Elena Rostova',
    targetDeadlineIso?: string
  ): Promise<Complaint> {
    if (!complaintId) {
      throw new Error('Please select a valid complaint before assigning.');
    }
    if (!staffId && !staffName) {
      throw new Error('Please select a field staff officer before assigning.');
    }

    const allStaff = await this.getStaffMembers();
    const officer = allStaff.find(
      (s) =>
        s.id === staffId ||
        (staffId === 'staff-01' && s.id === 'user-staff-01') ||
        (staffId === 'staff-02' && s.id === 'user-staff-02') ||
        (staffName && s.name === staffName)
    );
    if (!officer) {
      throw new Error('Selected staff officer was not found in the workforce registry.');
    }
    if (officer.account_status === 'suspended' || officer.status === 'Suspended' || (officer.status as string) === 'suspended') {
      throw new Error(`Cannot assign tickets to suspended officer ${officer.name}.`);
    }

    const existingComplaint =
      this.getStoredComplaints().find((c) => c.id === complaintId || c.ticket_number === complaintId) ||
      (await this.getComplaintById(complaintId, 'admin'));

    if (!existingComplaint) {
      throw new Error('Selected complaint could not be found.');
    }
    if (existingComplaint.status === 'resolved' || existingComplaint.status === 'rejected') {
      throw new Error(`Cannot assign grievance #${existingComplaint.ticket_number} because it is already ${existingComplaint.status}.`);
    }

    const resolvedStaffId = officer.id;
    const resolvedStaffName = officer.name || staffName;
    const resolvedDept = department || officer.department || 'Public Works Department (PWD)';
    const parsedTarget = targetDeadlineIso ? new Date(targetDeadlineIso) : null;
    const targetDeadline =
      parsedTarget && !Number.isNaN(parsedTarget.getTime())
        ? parsedTarget.toISOString()
        : new Date(Date.now() + Math.max(1, deadlineHours) * 3600 * 1000).toISOString();

    const updated = await this.updateComplaint(
      existingComplaint.id,
      {
        status: 'assigned',
        assigned_staff_id: resolvedStaffId,
        assigned_staff_name: resolvedStaffName,
        assigned_department: resolvedDept,
        target_resolution_date: targetDeadline,
      },
      { skipStaffNotification: true }
    );

    const isSameOfficerAlreadyAssigned =
      existingComplaint.assigned_staff_id === resolvedStaffId &&
      existingComplaint.status === 'assigned';

    await this.logAuditEvent(
      existingComplaint.assigned_staff_name ? 'Task Reassigned & SLA Set' : 'Task Dispatched & SLA Set',
      `Assigned to ${resolvedStaffName} (${resolvedDept}) with ${deadlineHours}h resolution deadline.${notes ? ` Note: ${notes}` : ''}`,
      { id: 'admin-01', name: adminName, role: 'admin' },
      { id: updated.id, ticket_number: updated.ticket_number }
    );

    if (resolvedStaffId && !isSameOfficerAlreadyAssigned) {
      const existingNotifs = await this.getNotifications(resolvedStaffId);
      const alreadyHasUnreadAssignment = existingNotifs.some(
        (n) =>
          !n.read &&
          n.type === 'assignment' &&
          (n.complaint_id === updated.id || n.ticket_number === updated.ticket_number)
      );

      if (!alreadyHasUnreadAssignment) {
        await this.pushNotification({
          user_id: resolvedStaffId,
          title: 'New Complaint Dispatched',
          message: `Ticket ${updated.ticket_number} (${updated.category}) was assigned to you with a ${deadlineHours}h SLA.`,
          complaint_id: updated.id,
          ticket_number: updated.ticket_number,
          type: 'assignment',
        });
      }
    }

    return updated;
  }

  static async rejectComplaint(
    complaintId: string,
    reason: string,
    adminName: string = 'Elena Rostova'
  ): Promise<Complaint> {
    const updated = await this.updateComplaint(complaintId, {
      status: 'rejected',
      rejection_reason: reason,
      rejected_at: new Date().toISOString(),
    });

    await this.logAuditEvent(
      'Grievance Rejected',
      `Rejected with stated rationale: "${reason}"`,
      { id: 'admin-01', name: adminName, role: 'admin' },
      { id: updated.id, ticket_number: updated.ticket_number }
    );

    return updated;
  }

  static async correctCategory(
    complaintId: string,
    newCategory: ComplaintCategory,
    reason: string,
    adminName: string = 'Elena Rostova'
  ): Promise<Complaint> {
    const existing = await this.getComplaintById(complaintId);
    const oldCategory = existing?.category;

    const updated = await this.updateComplaint(complaintId, {
      category: newCategory,
    });

    await this.logAuditEvent(
      'Category Reclassified',
      `Reclassified from "${oldCategory}" to "${newCategory}". Reason: ${reason}`,
      { id: 'admin-01', name: adminName, role: 'admin' },
      { id: updated.id, ticket_number: updated.ticket_number }
    );

    return updated;
  }

  static async updateDeadline(
    complaintId: string,
    deadlineDate: string,
    adminName: string = 'Elena Rostova'
  ): Promise<Complaint> {
    const updated = await this.updateComplaint(complaintId, {
      target_resolution_date: deadlineDate,
    });

    await this.logAuditEvent(
      'Resolution SLA Adjusted',
      `Target deadline modified to ${new Date(deadlineDate).toLocaleString()}`,
      { id: 'admin-01', name: adminName, role: 'admin' },
      { id: updated.id, ticket_number: updated.ticket_number }
    );

    return updated;
  }

  // --- AUTOMATED SLA ESCALATION WORKER ---
  static async checkAndEscalateOverdueComplaints(adminName: string = 'Elena Rostova'): Promise<{
    count: number;
    escalated_issues: Complaint[];
    message: string;
  }> {
    const complaints = await this.getComplaints();
    const now = new Date();
    const nowIso = now.toISOString();
    const activeUnresolved: ComplaintStatus[] = ['reported', 'under_review', 'assigned', 'in_progress', 'reopened'];

    const newlyEscalated: Complaint[] = [];
    const updatedComplaints = complaints.map((c) => {
      const isOverdue = this.isComplaintOverdue(c);
      if (activeUnresolved.includes(c.status) && isOverdue && !c.is_escalated) {
        const hasEscalatedTimeline = c.timeline?.some(
          (t) => t.title && (t.title.includes('SLA Escalated') || t.title.includes('SLA Breach'))
        );

        const newTimeline = [...(c.timeline || [])];
        if (!hasEscalatedTimeline) {
          newTimeline.push({
            id: `t-esc-${Date.now()}-${c.id}`,
            complaint_id: c.id,
            status: c.status,
            title: '🚨 SLA Escalated to Urgent',
            description: `Mandated resolution deadline (${c.target_resolution_date ? new Date(c.target_resolution_date).toLocaleString() : 'elapsed'}) expired without closure. Priority elevated to Urgent.`,
            performed_by_name: adminName,
            role: 'admin',
            timestamp: nowIso,
          });
        }

        const updatedItem: Complaint = {
          ...c,
          is_escalated: true,
          escalated_at: nowIso,
          priority: 'urgent',
          updated_at: nowIso,
          timeline: newTimeline,
        };
        newlyEscalated.push(updatedItem);
        return updatedItem;
      }
      return c;
    });

    if (newlyEscalated.length > 0) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedComplaints));

      for (const item of newlyEscalated) {
        await this.logAuditEvent(
          'SLA Auto-Escalation',
          `Ticket #${item.ticket_number} elevated to Urgent priority due to SLA deadline breach`,
          { id: 'admin-01', name: adminName, role: 'admin' },
          { id: item.id, ticket_number: item.ticket_number }
        );

        const targetUser = item.assigned_staff_id || item.citizen_id;
        if (targetUser) {
          await this.pushNotification({
            user_id: targetUser,
            title: '🚨 SLA Deadline Breached - Escalated to Urgent',
            message: `Ticket ${item.ticket_number} has breached its mandated resolution deadline and has been elevated to Urgent priority.`,
            complaint_id: item.id,
            ticket_number: item.ticket_number,
            type: 'sla_warning',
          });
        }
      }
    }

    return {
      count: newlyEscalated.length,
      escalated_issues: newlyEscalated,
      message:
        newlyEscalated.length > 0
          ? `Successfully escalated ${newlyEscalated.length} overdue complaint(s) to Urgent priority.`
          : 'SLA Scan complete: No overdue complaints requiring escalation.',
    };
  }

  // --- BULK TRIAGE & WORKFORCE ALLOCATION ---
  static async bulkAssignStaff(
    complaintIds: string[],
    staffId: string,
    department?: string,
    deadlineHours: number = 24,
    notes?: string,
    adminName: string = 'Elena Rostova'
  ): Promise<BulkOperationResponse> {
    if (!complaintIds || complaintIds.length === 0) {
      throw new Error('complaintIds must be a non-empty array.');
    }

    const allStaff = await this.getStaffMembers();
    const officer = allStaff.find((s) => s.id === staffId);
    if (!officer) {
      throw new Error('Selected staff officer was not found.');
    }

    if (officer.account_status === 'suspended' || officer.status === 'Suspended' || (officer.status as string) === 'suspended') {
      throw new Error(`Cannot assign complaints to suspended officer ${officer.name}.`);
    }

    const assignedStaffName = officer.name;
    const assignedDept = department || officer.department || 'Municipal Dept';
    const targetDate = new Date(Date.now() + Number(deadlineHours) * 3600 * 1000).toISOString();
    const nowIso = new Date().toISOString();

    const uniqueIds = Array.from(new Set(complaintIds));
    const complaints = await this.getComplaints();
    const results: BulkOperationResultItem[] = [];
    let succeeded = 0;
    let failed = 0;

    const updatedComplaints = complaints.map((c) => {
      if (!uniqueIds.includes(c.id) && !uniqueIds.includes(c.ticket_number)) {
        return c;
      }

      if (c.status === 'resolved' || c.status === 'rejected') {
        failed++;
        results.push({
          id: c.id,
          ticket_number: c.ticket_number,
          status: 'failed',
          error: `Complaint is already ${c.status}. Closed tickets cannot be reassigned.`,
        });
        return c;
      }

      succeeded++;
      results.push({
        id: c.id,
        ticket_number: c.ticket_number,
        status: 'success',
        message: `Assigned to ${assignedStaffName}`,
      });

      const newTimeline: TimelineEvent[] = [
        ...(c.timeline || []),
        {
          id: `t-bulk-${Date.now()}-${c.id}`,
          complaint_id: c.id,
          status: 'assigned',
          title: 'Bulk Assignment to Staff',
          description: notes || `Bulk dispatched to ${assignedStaffName} (${assignedDept}) with ${deadlineHours}h SLA`,
          performed_by_name: adminName,
          role: 'admin',
          timestamp: nowIso,
        },
      ];

      return {
        ...c,
        assigned_staff_id: officer.id,
        assigned_staff_name: assignedStaffName,
        assigned_department: assignedDept,
        target_resolution_date: targetDate,
        status: 'assigned' as ComplaintStatus,
        updated_at: nowIso,
        timeline: newTimeline,
      };
    });

    // Check for IDs not present in dataset
    for (const id of uniqueIds) {
      if (!complaints.some((c) => c.id === id || c.ticket_number === id)) {
        failed++;
        results.push({
          id,
          status: 'failed',
          error: 'Complaint not found in registry.',
        });
      }
    }

    if (succeeded > 0) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedComplaints));

      if (isSupabaseConfigured) {
        try {
          for (const item of results.filter((r) => r.status === 'success')) {
            if (isValidUUID(item.id)) {
              await supabase
                .from('issues')
                .update({
                  assigned_staff_id: isValidUUID(officer.id) ? officer.id : null,
                  assigned_staff_name: assignedStaffName,
                  assigned_department: assignedDept,
                  target_resolution_date: targetDate,
                  status: 'assigned',
                  updated_at: nowIso,
                })
                .eq('id', item.id);

              await supabase.from('issue_updates').insert([
                {
                  issue_id: item.id,
                  old_status: 'reported',
                  new_status: 'assigned',
                  title: `Assigned to ${assignedDept}`,
                  description: notes || `Bulk assigned to ${assignedStaffName} with ${deadlineHours}h SLA`,
                  performed_by: DEMO_ADMIN_UUID,
                  performed_by_name: adminName,
                  role: 'admin',
                },
              ]);

              if (isValidUUID(officer.id)) {
                await supabase.from('staff_assignments').insert([
                  {
                    issue_id: item.id,
                    staff_id: officer.id,
                    assigned_by: DEMO_ADMIN_UUID,
                    department: assignedDept,
                    target_deadline: targetDate,
                    status: 'active',
                  },
                ]);
              }
            }
          }
        } catch (dbErr) {
          console.warn('Supabase bulk assign sync warning:', dbErr);
        }
      }

      await this.logAuditEvent(
        'Bulk Grievance Dispatch',
        `Bulk assigned ${succeeded} complaints to ${assignedStaffName} (${assignedDept}) with ${deadlineHours}h SLA`,
        { id: 'admin-01', name: adminName, role: 'admin' }
      );

      // Notify assigned staff
      await this.pushNotification({
        user_id: officer.id,
        title: 'Batch Complaints Dispatched',
        message: `You have been allocated ${succeeded} complaints in bulk dispatch.`,
        type: 'assignment',
      });
    }

    return {
      success: true,
      message: `Bulk assignment completed: ${succeeded} succeeded, ${failed} failed.`,
      summary: {
        total: uniqueIds.length,
        succeeded,
        failed,
        skipped: 0,
      },
      results,
    };
  }

  static async bulkUpdateStatus(
    complaintIds: string[],
    newStatus: ComplaintStatus,
    reason?: string,
    adminName: string = 'Elena Rostova'
  ): Promise<BulkOperationResponse> {
    if (!complaintIds || complaintIds.length === 0) {
      throw new Error('complaintIds must be a non-empty array.');
    }

    if (newStatus === 'rejected' && (!reason || !reason.trim())) {
      throw new Error('Rejection reason is mandatory when bulk rejecting complaints.');
    }

    const uniqueIds = Array.from(new Set(complaintIds));
    const complaints = await this.getComplaints();
    const results: BulkOperationResultItem[] = [];
    let succeeded = 0;
    let failed = 0;
    let skipped = 0;
    const nowIso = new Date().toISOString();

    const updatedComplaints = complaints.map((c) => {
      if (!uniqueIds.includes(c.id) && !uniqueIds.includes(c.ticket_number)) {
        return c;
      }

      if (c.status === newStatus) {
        skipped++;
        results.push({
          id: c.id,
          ticket_number: c.ticket_number,
          status: 'skipped',
          message: `Already in status "${newStatus}".`,
        });
        return c;
      }

      succeeded++;
      results.push({
        id: c.id,
        ticket_number: c.ticket_number,
        status: 'success',
        message: `Status updated to ${newStatus}`,
      });

      const oldStatus = c.status;
      const newTimeline: TimelineEvent[] = [
        ...(c.timeline || []),
        {
          id: `t-bulk-status-${Date.now()}-${c.id}`,
          complaint_id: c.id,
          status: newStatus,
          title: `Bulk Status Transition: ${newStatus.replace('_', ' ').toUpperCase()}`,
          description: reason || `Status updated from ${oldStatus} to ${newStatus} via administrative bulk action`,
          performed_by_name: adminName,
          role: 'admin',
          timestamp: nowIso,
        },
      ];

      return {
        ...c,
        status: newStatus,
        resolved_at: newStatus === 'resolved' ? nowIso : c.resolved_at,
        rejected_at: newStatus === 'rejected' ? nowIso : c.rejected_at,
        rejection_reason: newStatus === 'rejected' ? reason?.trim() : c.rejection_reason,
        updated_at: nowIso,
        timeline: newTimeline,
      };
    });

    for (const id of uniqueIds) {
      if (!complaints.some((c) => c.id === id || c.ticket_number === id)) {
        failed++;
        results.push({
          id,
          status: 'failed',
          error: 'Complaint not found in registry.',
        });
      }
    }

    if (succeeded > 0) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedComplaints));

      if (isSupabaseConfigured) {
        try {
          for (const item of results.filter((r) => r.status === 'success')) {
            if (isValidUUID(item.id)) {
              await supabase
                .from('issues')
                .update({
                  status: newStatus,
                  updated_at: nowIso,
                })
                .eq('id', item.id);

              await supabase.from('issue_updates').insert([
                {
                  issue_id: item.id,
                  old_status: 'reported',
                  new_status: newStatus,
                  title: `Bulk Status Transition: ${newStatus.replace('_', ' ').toUpperCase()}`,
                  description: reason || `Status updated via administrative bulk action`,
                  performed_by: DEMO_ADMIN_UUID,
                  performed_by_name: adminName,
                  role: 'admin',
                },
              ]);
            }
          }
        } catch (dbErr) {
          console.warn('Supabase bulk status sync warning:', dbErr);
        }
      }

      await this.logAuditEvent(
        'Bulk Status Transition',
        `Bulk updated ${succeeded} complaints to status "${newStatus}"`,
        { id: 'admin-01', name: adminName, role: 'admin' }
      );
    }

    return {
      success: true,
      message: `Bulk status update completed: ${succeeded} succeeded, ${failed} failed, ${skipped} skipped.`,
      summary: {
        total: uniqueIds.length,
        succeeded,
        failed,
        skipped,
      },
      results,
    };
  }

  // --- EXECUTIVE ADMIN METRICS & REPORTING ---
  static async getAdminMetrics() {
    const complaints = await this.getComplaints();
    const auditLogs = await this.getAuditLogs();

    const total = complaints.length;
    const awaitingReview = complaints.filter(
      (c) => c.status === 'reported' || c.status === 'under_review' || c.status === 'pending'
    ).length;
    const inProgress = complaints.filter(
      (c) => c.status === 'in_progress' || c.status === 'assigned'
    ).length;
    const resolved = complaints.filter((c) => c.status === 'resolved').length;
    const overdue = complaints.filter((c) => this.isComplaintOverdue(c)).length;

    // Ward statistics
    const wardMap: Record<string, { reported: number; resolved: number }> = {};
    complaints.forEach((c) => {
      const ward = c.location.ward || 'Ward Central';
      if (!wardMap[ward]) wardMap[ward] = { reported: 0, resolved: 0 };
      wardMap[ward].reported += 1;
      if (c.status === 'resolved') wardMap[ward].resolved += 1;
    });

    const wardStats = Object.entries(wardMap).map(([ward, counts]) => ({
      ward: ward.length > 15 ? ward.slice(0, 15) : ward,
      reported: counts.reported,
      resolved: counts.resolved,
    }));

    // Dynamic Intake Trends per weekday
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weekdayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const dayStats: Record<string, { intake: number; resolved: number; overdueCount: number }> = {
      Mon: { intake: 0, resolved: 0, overdueCount: 0 },
      Tue: { intake: 0, resolved: 0, overdueCount: 0 },
      Wed: { intake: 0, resolved: 0, overdueCount: 0 },
      Thu: { intake: 0, resolved: 0, overdueCount: 0 },
      Fri: { intake: 0, resolved: 0, overdueCount: 0 },
      Sat: { intake: 0, resolved: 0, overdueCount: 0 },
      Sun: { intake: 0, resolved: 0, overdueCount: 0 },
    };
    complaints.forEach((c) => {
      const day = days[new Date(c.created_at).getDay()];
      if (dayStats[day]) {
        dayStats[day].intake += 1;
        if (this.isComplaintOverdue(c)) {
          dayStats[day].overdueCount += 1;
        }
      }
      if (c.status === 'resolved' && (c.resolved_at || c.updated_at)) {
        const resDay = days[new Date(c.resolved_at || c.updated_at).getDay()];
        if (dayStats[resDay]) {
          dayStats[resDay].resolved += 1;
        }
      }
    });

    const trends = weekdayOrder.map((day) => ({
      date: day,
      intake: dayStats[day].intake,
      resolved: dayStats[day].resolved,
      overdueCount: dayStats[day].overdueCount,
    }));

    // Dynamic category stats derived directly from complaints
    const categoryConfigMap: Record<string, { iconName: string; color: string }> = {
      'Roads and Footpaths': { iconName: 'Construction', color: '#16a34a' },
      'Garbage and Cleanliness': { iconName: 'Trash2', color: '#0d9488' },
      'Water Supply': { iconName: 'Droplets', color: '#0284c7' },
      'Drainage and Sewage': { iconName: 'Waves', color: '#6366f1' },
      'Streetlights and Public Electricity': { iconName: 'Lightbulb', color: '#eab308' },
      'Parks and Public Facilities': { iconName: 'Trees', color: '#22c55e' },
      'Traffic and Public Safety': { iconName: 'ShieldAlert', color: '#f97316' },
      'Environment and Fallen Trees': { iconName: 'Leaf', color: '#10b981' },
      'Other Civic Issues': { iconName: 'AlertCircle', color: '#64748b' },
    };

    const dynamicCategoryStats = Object.keys(categoryConfigMap).map((cat) => {
      const matching = complaints.filter((c) => c.category === cat);
      return {
        category: cat as ComplaintCategory,
        count: matching.length,
        resolvedCount: matching.filter((c) => c.status === 'resolved').length,
        iconName: categoryConfigMap[cat].iconName,
        color: categoryConfigMap[cat].color,
      };
    });

    return {
      total,
      awaitingReview,
      inProgress,
      resolved,
      overdue,
      categoryStats: dynamicCategoryStats,
      wardStats,
      trends,
      recentActivity: auditLogs.slice(0, 8),
    };
  }
}
