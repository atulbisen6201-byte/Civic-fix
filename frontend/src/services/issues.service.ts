import { 
  Complaint, 
  FilterParams, 
  TimelineEvent, 
  AuditLog, 
  CategoryConfig, 
  StaffMember, 
  User, 
  ComplaintComment, 
  ComplaintCategory, 
  ComplaintStatus, 
  ComplaintPriority,
  UserRole,
  NotificationItem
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
const USERS_KEY = 'civicfix_users';
const NOTIFICATIONS_KEY = 'civicfix_notifications';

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

export class IssueService {
  private static getStoredComplaints(): Complaint[] {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!saved) {
      // Enrich initial complaints with default timeline if missing
      const enriched = INITIAL_COMPLAINTS.map((c) => ({
        ...c,
        images: c.images || (c.image_url ? [c.image_url] : []),
        timeline: c.timeline || [
          {
            id: `tl-1-${c.id}`,
            complaint_id: c.id,
            status: 'reported',
            title: 'Complaint Registered',
            description: `Grievance submitted by citizen with GPS location ${c.location.address}`,
            performed_by_name: c.citizen_name,
            role: 'citizen' as const,
            timestamp: c.created_at,
          },
          ...(c.status !== 'reported' && c.status !== 'pending'
            ? [
                {
                  id: `tl-2-${c.id}`,
                  complaint_id: c.id,
                  status: 'under_review' as const,
                  title: 'Under Municipal Review',
                  description: 'Triaged by central municipal operations and validated for safety hazard.',
                  performed_by_name: 'Elena Rostova',
                  role: 'admin' as const,
                  timestamp: new Date(new Date(c.created_at).getTime() + 3600000).toISOString(),
                },
                {
                  id: `tl-3-${c.id}`,
                  complaint_id: c.id,
                  status: 'assigned' as const,
                  title: `Assigned to ${c.assigned_department || 'PWD'}`,
                  description: `Assigned to field officer ${c.assigned_staff_name || 'Field Inspector'}`,
                  performed_by_name: 'Elena Rostova',
                  role: 'admin' as const,
                  timestamp: new Date(new Date(c.created_at).getTime() + 7200000).toISOString(),
                },
              ]
            : []),
          ...(c.status === 'in_progress'
            ? [
                {
                  id: `tl-4-${c.id}`,
                  complaint_id: c.id,
                  status: 'in_progress' as const,
                  title: 'On-Site Work Commenced',
                  description: 'Field workforce arrived with equipment and materials to commence repairs.',
                  performed_by_name: c.assigned_staff_name || 'Vikram Patel',
                  role: 'staff' as const,
                  timestamp: c.updated_at,
                },
              ]
            : []),
          ...(c.status === 'resolved'
            ? [
                {
                  id: `tl-5-${c.id}`,
                  complaint_id: c.id,
                  status: 'resolved' as const,
                  title: 'Work Completed & Verified',
                  description: c.resolution_notes || 'Physical inspection passed and photographic evidence verified.',
                  performed_by_name: c.assigned_staff_name || 'Vikram Patel',
                  role: 'staff' as const,
                  timestamp: c.resolved_at || c.updated_at,
                  attachment_url: c.resolution_evidence_url,
                },
              ]
            : []),
        ],
      }));
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(enriched));
      return enriched;
    }
    try {
      return JSON.parse(saved);
    } catch {
      return INITIAL_COMPLAINTS;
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

  static async getComplaintById(id: string): Promise<Complaint | null> {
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
          return mapDbIssueToComplaint(data, data.issue_images || [], data.issue_updates || [], feedback);
        }
      } catch (err) {
        console.warn('Supabase fetch single issue failed, checking local storage', err);
      }
    }
    const list = this.getStoredComplaints();
    return list.find((c) => c.id === id || c.ticket_number === id) || null;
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
    return newComplaint;
  }

  static async updateComplaint(id: string, updates: Partial<Complaint>): Promise<Complaint> {
    const timestamp = new Date().toISOString();
    const current = this.getStoredComplaints();
    const index = current.findIndex((c) => c.id === id);

    const existing = index !== -1 ? current[index] : null;

    if (isSupabaseConfigured && isValidUUID(id)) {
      try {
        const dbUpdates: any = {
          updated_at: timestamp,
        };
        if (updates.status) dbUpdates.status = updates.status;
        if (updates.priority) dbUpdates.priority = updates.priority;
        if (updates.category) dbUpdates.category = updates.category;
        if (updates.assigned_staff_id && isValidUUID(updates.assigned_staff_id)) {
          dbUpdates.assigned_staff_id = updates.assigned_staff_id;
        }
        if (updates.assigned_staff_name) dbUpdates.assigned_staff_name = updates.assigned_staff_name;
        if (updates.assigned_department) dbUpdates.assigned_department = updates.assigned_department;
        if (updates.target_resolution_date) dbUpdates.target_resolution_date = updates.target_resolution_date;
        if (updates.resolution_notes) dbUpdates.resolution_notes = updates.resolution_notes;
        if (updates.resolution_evidence_url) dbUpdates.resolution_evidence_url = updates.resolution_evidence_url;
        if (updates.resolved_at) dbUpdates.resolved_at = updates.resolved_at;
        if (updates.rejection_reason) dbUpdates.rejection_reason = updates.rejection_reason;
        if (updates.rejected_at) dbUpdates.rejected_at = updates.rejected_at;
        if (updates.reopen_reason) dbUpdates.reopen_reason = updates.reopen_reason;
        if (updates.reopened_at) dbUpdates.reopened_at = updates.reopened_at;

        const { error } = await supabase
          .from('issues')
          .update(dbUpdates)
          .eq('id', id);

        if (error) throw error;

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

          await supabase.from('issue_updates').insert([
            {
              issue_id: id,
              old_status: existing?.status,
              new_status: updates.status || existing?.status,
              title: statusTitle,
              description:
                updates.resolution_notes ||
                updates.rejection_reason ||
                updates.reopen_reason ||
                `Status updated to ${updates.status}`,
              performed_by: DEMO_ADMIN_UUID,
              performed_by_name: updates.assigned_staff_name || 'Municipal Supervisor',
              role: updates.status === 'reopened' ? 'citizen' : 'admin',
              attachment_url: updates.resolution_evidence_url,
              created_at: timestamp,
            },
          ]);
        }

        // Record staff assignment if dispatched
        if (updates.assigned_staff_id && isValidUUID(updates.assigned_staff_id)) {
          await supabase.from('staff_assignments').insert([
            {
              issue_id: id,
              staff_id: updates.assigned_staff_id,
              assigned_by: DEMO_ADMIN_UUID,
              department: updates.assigned_department || 'Engineering',
              target_deadline: updates.target_resolution_date,
              status: 'active',
            },
          ]);
        }
      } catch (err) {
        console.warn('Supabase update failed, continuing with local dataset:', err);
      }
    }

    if (!existing) {
      // If issue was queried from Supabase and not in local storage yet
      const refreshed = await this.getComplaintById(id);
      if (refreshed) return refreshed;
      throw new Error(`Complaint with id ${id} not found.`);
    }

    const newTimeline = [...(existing.timeline || [])];

    if (updates.status && updates.status !== existing.status) {
      const statusTitles: Record<string, string> = {
        under_review: 'Under Municipal Review',
        assigned: `Assigned to ${updates.assigned_department || existing.assigned_department || 'Department'}`,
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
        performed_by_name: updates.assigned_staff_name || 'Municipal Supervisor',
        role: updates.status === 'reopened' ? 'citizen' : 'admin',
        timestamp,
        attachment_url: updates.resolution_evidence_url,
      });
    }

    const updatedItem: Complaint = {
      ...existing,
      ...updates,
      timeline: newTimeline,
      updated_at: timestamp,
    };

    current[index] = updatedItem;
    this.saveComplaints(current);
    return updatedItem;
  }

  static async reopenComplaint(id: string, reason: string, citizenName: string): Promise<Complaint> {
    return this.updateComplaint(id, {
      status: 'reopened',
      reopen_reason: reason,
      reopened_at: new Date().toISOString(),
    });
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

    return this.updateComplaint(id, {
      feedback_rating: rating,
      feedback_comment: comment,
      feedback_submitted_at: new Date().toISOString(),
    });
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
            ticket_number: n.issue_id?.slice(0, 8),
            read: n.is_read,
            created_at: n.created_at,
            type: (n.type || 'status_change') as any,
          }));
        }
      } catch (err) {
        console.warn('Supabase notifications fetch error:', err);
      }
    }

    // Local storage fallback
    const saved = localStorage.getItem(NOTIFICATIONS_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    const defaultNotifs: NotificationItem[] = [
      {
        id: 'notif-1',
        user_id: userId || 'citizen-01',
        title: 'Complaint Resolved',
        message: 'Your report regarding broken main pipeline (CF-2025-103) has been resolved by Water Supply & Sewerage Board.',
        complaint_id: 'comp-103',
        ticket_number: 'CF-2025-103',
        read: false,
        created_at: new Date(Date.now() - 7200000).toISOString(),
        type: 'status_change',
      },
      {
        id: 'notif-2',
        user_id: userId || 'citizen-01',
        title: 'Engineer Assigned',
        message: 'Field Officer Vikram Patel (PWD) was assigned to inspect the pothole cluster near Metro Pillar 42.',
        complaint_id: 'comp-101',
        ticket_number: 'CF-2025-101',
        read: false,
        created_at: new Date(Date.now() - 86400000).toISOString(),
        type: 'assignment',
      },
      {
        id: 'notif-3',
        user_id: userId || 'citizen-01',
        title: 'Complaint Received',
        message: 'Your streetlight outage complaint (CF-2025-105) has been received and routed to Electricity Dept.',
        complaint_id: 'comp-105',
        ticket_number: 'CF-2025-105',
        read: true,
        created_at: new Date(Date.now() - 259200000).toISOString(),
        type: 'status_change',
      },
    ];
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(defaultNotifs));
    return defaultNotifs;
  }

  static async markNotificationRead(id: string): Promise<void> {
    if (isSupabaseConfigured && isValidUUID(id)) {
      try {
        await supabase.from('notifications').update({ is_read: true }).eq('id', id);
      } catch (err) {
        console.warn('Supabase notification read update error:', err);
      }
    }
    const notifs = await this.getNotifications();
    const updated = notifs.map(n => n.id === id ? { ...n, read: true } : n);
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
  }

  static async markAllNotificationsRead(userId?: string): Promise<void> {
    if (isSupabaseConfigured && userId && isValidUUID(userId)) {
      try {
        await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
      } catch (err) {
        console.warn('Supabase mark all notifications error:', err);
      }
    }
    const notifs = await this.getNotifications();
    const updated = notifs.map(n => ({ ...n, read: true }));
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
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
      localStorage.setItem(AUDIT_LOGS_KEY, JSON.stringify(INITIAL_AUDIT_LOGS));
      return INITIAL_AUDIT_LOGS;
    }
    try {
      return JSON.parse(saved);
    } catch {
      return INITIAL_AUDIT_LOGS;
    }
  }

  static async getAuditLogs(): Promise<AuditLog[]> {
    return this.getStoredAuditLogs();
  }

  static async logAuditEvent(
    action: string,
    details: string,
    actor: { id: string; name: string; role: UserRole },
    complaint?: { id: string; ticket_number: string }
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
      return JSON.parse(saved);
    } catch {
      return INITIAL_STAFF_MEMBERS;
    }
  }

  static async getStaffMembers(): Promise<StaffMember[]> {
    const baseStaff = this.getStoredStaff();
    const complaints = await this.getComplaints();

    return baseStaff.map((staff) => {
      const activeCount = complaints.filter(
        (c) =>
          (c.assigned_staff_id === staff.id || c.assigned_staff_name === staff.name) &&
          c.status !== 'resolved' &&
          c.status !== 'rejected'
      ).length;
      const resolvedCount = complaints.filter(
        (c) =>
          (c.assigned_staff_id === staff.id || c.assigned_staff_name === staff.name) &&
          c.status === 'resolved'
      ).length;

      return {
        ...staff,
        activeTicketsCount: activeCount > 0 ? activeCount : staff.activeTicketsCount,
        resolvedTicketsCount: resolvedCount > 0 ? resolvedCount : staff.resolvedTicketsCount,
      };
    });
  }

  static async addStaffMember(data: Omit<StaffMember, 'activeTicketsCount' | 'resolvedTicketsCount'>): Promise<StaffMember> {
    const newStaff: StaffMember = {
      ...data,
      activeTicketsCount: 0,
      resolvedTicketsCount: 0,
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
    adminName: string = 'Elena Rostova'
  ): Promise<Complaint> {
    const targetDeadline = new Date(Date.now() + deadlineHours * 3600 * 1000).toISOString();
    const updated = await this.updateComplaint(complaintId, {
      status: 'assigned',
      assigned_staff_id: staffId,
      assigned_staff_name: staffName,
      assigned_department: department,
      target_resolution_date: targetDeadline,
    });

    await this.logAuditEvent(
      'Task Dispatched & SLA Set',
      `Assigned to ${staffName} (${department}) with ${deadlineHours}h resolution deadline. ${notes ? `Note: ${notes}` : ''}`,
      { id: 'admin-01', name: adminName, role: 'admin' },
      { id: updated.id, ticket_number: updated.ticket_number }
    );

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

    // Dynamic Intake Trends
    const trends = [
      { date: 'Mon', intake: Math.max(2, Math.round(total * 0.15)), resolved: Math.max(1, Math.round(resolved * 0.14)), overdueCount: 1 },
      { date: 'Tue', intake: Math.max(3, Math.round(total * 0.18)), resolved: Math.max(2, Math.round(resolved * 0.18)), overdueCount: 2 },
      { date: 'Wed', intake: Math.max(4, Math.round(total * 0.22)), resolved: Math.max(2, Math.round(resolved * 0.20)), overdueCount: 0 },
      { date: 'Thu', intake: Math.max(2, Math.round(total * 0.16)), resolved: Math.max(3, Math.round(resolved * 0.22)), overdueCount: 1 },
      { date: 'Fri', intake: Math.max(5, Math.round(total * 0.24)), resolved: Math.max(3, Math.round(resolved * 0.25)), overdueCount: overdue },
      { date: 'Sat', intake: Math.max(1, Math.round(total * 0.08)), resolved: Math.max(1, Math.round(resolved * 0.12)), overdueCount: 0 },
      { date: 'Sun', intake: Math.max(1, Math.round(total * 0.06)), resolved: Math.max(1, Math.round(resolved * 0.08)), overdueCount: 0 },
    ];

    return {
      total,
      awaitingReview,
      inProgress,
      resolved,
      overdue,
      categoryStats: CATEGORY_STATS,
      wardStats,
      trends,
      recentActivity: auditLogs.slice(0, 8),
    };
  }
}
