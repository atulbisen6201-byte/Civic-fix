import { Router } from 'express';
import { issuesStore, notificationsStore, staffMembers } from '../data/mockStore.js';
import { supabase, isSupabaseConfigured } from '../config/supabase.js';
import { requireAuth, requireRole, optionalAuth } from '../middleware/auth.js';
import { executeSlaEscalation } from '../services/sla.service.js';

const router = Router();

// Helper to sanitize internal operational notes from public or citizen viewers
const sanitizeIssueForUser = (issue, user) => {
  if (!issue) return issue;
  const isAuthorizedStaffOrAdmin = user && ['staff', 'admin'].includes(user.role);
  if (isAuthorizedStaffOrAdmin) {
    return issue;
  }

  // Clone and sanitize comments & timeline
  const sanitized = { ...issue };
  if (Array.isArray(sanitized.comments)) {
    sanitized.comments = sanitized.comments.filter(c => !c.is_internal);
  }
  if (Array.isArray(sanitized.timeline)) {
    sanitized.timeline = sanitized.timeline.filter(t => !t.is_internal && !t.title?.toLowerCase().includes('internal note'));
  }

  // Strip citizen personal contact info for unauthenticated public requests
  if (!user) {
    delete sanitized.citizen_email;
    delete sanitized.citizen_phone;
    if (sanitized.citizen_name) {
      sanitized.citizen_name = `${sanitized.citizen_name.split(' ')[0]} (Verified Resident)`;
    }
  }

  return sanitized;
};

// Helper to generate next ticket number
const generateTicketNumber = () => {
  const year = new Date().getFullYear();
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `CF-${year}-${randomNum}`;
};

// GET /api/issues - List issues with query filters
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { category, status, priority, ward, search, citizen_id, assigned_staff_id, sortBy } = req.query;

    if (isSupabaseConfigured && supabase) {
      try {
        let query = supabase.from('issues').select(`
          *,
          images:issue_images(image_url),
          timeline:issue_updates(*)
        `);

        if (category && category !== 'all') query = query.eq('category', category);
        if (status && status !== 'all') query = query.eq('status', status);
        if (priority && priority !== 'all') query = query.eq('priority', priority);
        if (ward) query = query.ilike('ward', `%${ward}%`);
        if (citizen_id) query = query.eq('citizen_id', citizen_id);
        if (assigned_staff_id) query = query.eq('assigned_staff_id', assigned_staff_id);
        if (!req.user) query = query.neq('status', 'rejected');

        if (sortBy === 'oldest') {
          query = query.order('created_at', { ascending: true });
        } else if (sortBy === 'upvotes') {
          query = query.order('upvotes', { ascending: false });
        } else {
          query = query.order('created_at', { ascending: false });
        }

        const { data, error } = await query;
        if (error) throw error;
        const sanitizedData = data.map(i => sanitizeIssueForUser(i, req.user));
        return res.json({ success: true, count: sanitizedData.length, data: sanitizedData });
      } catch (dbErr) {
        console.warn('[CivicFix Backend] Supabase query failed, falling back to mockStore:', dbErr.message);
      }
    }

    // In-Memory store filtering
    let results = [...issuesStore];
    if (!req.user) {
      results = results.filter(i => i.status !== 'rejected');
    }

    if (category && category !== 'all') {
      results = results.filter(i => i.category.toLowerCase() === category.toLowerCase());
    }
    if (status && status !== 'all') {
      results = results.filter(i => i.status.toLowerCase() === status.toLowerCase());
    }
    if (priority && priority !== 'all') {
      results = results.filter(i => i.priority.toLowerCase() === priority.toLowerCase());
    }
    if (ward) {
      results = results.filter(i => i.location?.ward?.toLowerCase().includes(ward.toLowerCase()));
    }
    if (citizen_id) {
      results = results.filter(i => i.citizen_id === citizen_id);
    }
    if (assigned_staff_id) {
      results = results.filter(i => i.assigned_staff_id === assigned_staff_id);
    }
    if (search) {
      const q = search.toLowerCase();
      results = results.filter(i =>
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.ticket_number.toLowerCase().includes(q)
      );
    }

    if (sortBy === 'oldest') {
      results.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    } else if (sortBy === 'upvotes') {
      results.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
    } else {
      results.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    const sanitizedResults = results.map(i => sanitizeIssueForUser(i, req.user));
    return res.json({ success: true, count: sanitizedResults.length, data: sanitizedResults });
  } catch (err) {
    next(err);
  }
});

// GET /api/issues/:id - Get single issue details
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('issues')
          .select(`*, images:issue_images(image_url), timeline:issue_updates(*)`)
          .or(`id.eq.${id},ticket_number.eq.${id}`)
          .single();

        if (error && error.code !== 'PGRST116') throw error;
        if (data) {
          return res.json({ success: true, data: sanitizeIssueForUser(data, req.user) });
        }
      } catch (dbErr) {
        console.warn('[CivicFix Backend] Supabase single issue query failed, falling back to mockStore:', dbErr.message);
      }
    }

    const issue = issuesStore.find(i => i.id === id || i.ticket_number.toLowerCase() === id.toLowerCase());
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    return res.json({ success: true, data: sanitizeIssueForUser(issue, req.user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/issues - Report a new issue
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      priority = 'medium',
      location,
      images = []
    } = req.body;

    const citizen_id = req.user.id;
    const citizen_name = req.user.name;
    const citizen_email = req.user.email;

    if (!title || !description || !category || !location) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: title, description, category, and location are mandatory'
      });
    }

    const ticketNumber = generateTicketNumber();
    const newIssue = {
      id: `issue-${Date.now()}`,
      ticket_number: ticketNumber,
      title,
      description,
      category,
      status: 'reported',
      priority,
      location: typeof location === 'string' ? { address: location, lat: 28.6139, lng: 77.2090 } : location,
      citizen_id,
      citizen_name,
      citizen_email,
      images: Array.isArray(images) ? images : [images],
      upvotes: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      timeline: [
        {
          id: `t-${Date.now()}`,
          complaint_id: `issue-${Date.now()}`,
          status: 'reported',
          title: 'Complaint Registered',
          description: 'Ticket created and placed in department review queue.',
          performed_by_name: citizen_name,
          role: 'citizen',
          timestamp: new Date().toISOString()
        }
      ],
      comments: []
    };

    issuesStore.unshift(newIssue);

    // Notify citizen in-memory
    notificationsStore.unshift({
      id: `notif-${Date.now()}`,
      user_id: citizen_id,
      title: 'Complaint Lodged Successfully',
      message: `Your grievance "${title}" has been registered with ticket ${ticketNumber}.`,
      complaint_id: newIssue.id,
      ticket_number: ticketNumber,
      read: false,
      created_at: new Date().toISOString(),
      type: 'status_change'
    });

    // Supabase sync if configured
    if (isSupabaseConfigured && supabase) {
      try {
        const { data: dbIssue, error: dbErr } = await supabase
          .from('issues')
          .insert([{
            ticket_number: ticketNumber,
            title,
            description,
            category,
            priority,
            status: 'reported',
            location: typeof location === 'string' ? { address: location, lat: 28.6139, lng: 77.2090 } : location,
            citizen_id,
            citizen_name,
            citizen_email
          }])
          .select()
          .single();

        if (!dbErr && dbIssue) {
          const imgList = Array.isArray(images) ? images : [images];
          if (imgList.length > 0) {
            await supabase.from('issue_images').insert(
              imgList.map(url => ({
                issue_id: dbIssue.id,
                storage_path: url,
                image_url: url,
                uploaded_by: citizen_id
              }))
            );
          }

          await supabase.from('issue_updates').insert([{
            issue_id: dbIssue.id,
            new_status: 'reported',
            title: 'Complaint Registered',
            description: `Grievance registered via municipal portal.`,
            performed_by: citizen_id,
            performed_by_name: citizen_name,
            role: 'citizen'
          }]);

          await supabase.from('notifications').insert([{
            user_id: citizen_id,
            issue_id: dbIssue.id,
            title: 'Complaint Lodged Successfully',
            message: `Your grievance "${title}" has been registered with ticket ${ticketNumber}.`,
            type: 'status_change'
          }]);
        }
      } catch (err) {
        console.warn('Backend Supabase sync error on create:', err.message);
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Complaint successfully registered',
      data: newIssue
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/issues/:id/status - Update issue status
router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, resolution_notes, resolution_evidence_url, rejection_reason, reopen_reason } = req.body;

    const issueIndex = issuesStore.findIndex(i => i.id === id || i.ticket_number === id);
    if (issueIndex === -1) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    const issue = issuesStore[issueIndex];

    // Authorization check based on requested status transition
    if (status === 'reopened') {
      if (issue.citizen_id !== req.user.id && !['staff', 'admin'].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: Only the reporting citizen can reopen their own resolved issue'
        });
      }
    } else if (status === 'rejected' || status === 'under_review') {
      // Rejection and Review/Triage are strictly Administrator operations
      if (req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: Only municipal administrators can review or reject complaints'
        });
      }
    } else if (['assigned', 'in_progress', 'resolved'].includes(status)) {
      if (!['staff', 'admin'].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: Only municipal staff or administrators can update complaint work status'
        });
      }

      // If staff, verify assignment or department scope
      if (req.user.role === 'staff') {
        const isAssignedOfficer =
          issue.assigned_staff_id === req.user.id ||
          issue.assigned_staff_name === req.user.name;
        const isDeptStaff =
          Boolean(req.user.department) &&
          issue.assigned_department === req.user.department;

        if (!isAssignedOfficer && !isDeptStaff) {
          return res.status(403).json({
            success: false,
            message: 'Forbidden: Staff officers can only manage issues assigned directly to them or within their designated department'
          });
        }
      }
    }

    issue.status = status || issue.status;
    issue.updated_at = new Date().toISOString();

    if (status === 'resolved') {
      issue.resolution_notes = resolution_notes;
      issue.resolution_evidence_url = resolution_evidence_url;
      issue.resolved_at = new Date().toISOString();
    } else if (status === 'rejected') {
      issue.rejection_reason = rejection_reason;
      issue.rejected_at = new Date().toISOString();
    } else if (status === 'reopened') {
      issue.reopen_reason = reopen_reason;
      issue.reopened_at = new Date().toISOString();
    }

    // Add authoritative timeline event from verified user
    issue.timeline.push({
      id: `t-${Date.now()}`,
      complaint_id: issue.id,
      status: issue.status,
      title: `Status changed to ${issue.status}`,
      description: resolution_notes || rejection_reason || reopen_reason || `Updated to ${issue.status}`,
      performed_by_name: req.user.name,
      role: req.user.role,
      timestamp: new Date().toISOString()
    });

    // In-memory notification dispatch
    const statusMessages = {
      assigned: `Your complaint ${issue.ticket_number} has been assigned to ${issue.assigned_staff_name || 'Department Officer'}.`,
      in_progress: `Work has commenced on site for complaint ${issue.ticket_number}.`,
      resolved: `Your complaint ${issue.ticket_number} has been marked as Resolved. Please verify and provide feedback.`,
      rejected: `Your complaint ${issue.ticket_number} was reviewed and rejected. Reason: ${rejection_reason || 'Outside municipal jurisdiction'}.`,
      reopened: `Complaint ${issue.ticket_number} has been reopened for physical reinspection.`
    };

    if (statusMessages[status]) {
      notificationsStore.unshift({
        id: `notif-${Date.now()}`,
        user_id: issue.citizen_id,
        title: `Status: ${status.replace('_', ' ').toUpperCase()}`,
        message: statusMessages[status],
        complaint_id: issue.id,
        ticket_number: issue.ticket_number,
        read: false,
        created_at: new Date().toISOString(),
        type: status === 'reopened' ? 'reopened' : 'status_change'
      });
    }

    // Sync with Supabase if configured
    if (isSupabaseConfigured && supabase) {
      try {
        const dbUpdates = {
          status: issue.status,
          updated_at: issue.updated_at
        };
        if (status === 'resolved') {
          dbUpdates.resolution_notes = resolution_notes;
          dbUpdates.resolution_evidence_url = resolution_evidence_url;
          dbUpdates.resolved_at = issue.resolved_at;
        } else if (status === 'rejected') {
          dbUpdates.rejection_reason = rejection_reason;
          dbUpdates.rejected_at = issue.rejected_at;
        } else if (status === 'reopened') {
          dbUpdates.reopen_reason = reopen_reason;
          dbUpdates.reopened_at = issue.reopened_at;
        }

        await supabase
          .from('issues')
          .update(dbUpdates)
          .or(`id.eq.${issue.id},ticket_number.eq.${issue.ticket_number}`);

        await supabase.from('issue_updates').insert([{
          issue_id: issue.id,
          old_status: issue.status,
          new_status: status,
          title: `Status changed to ${status}`,
          description: resolution_notes || rejection_reason || reopen_reason || `Updated to ${status}`,
          performed_by: req.user.id,
          performed_by_name: req.user.name,
          role: req.user.role,
          attachment_url: resolution_evidence_url
        }]);

        if (statusMessages[status]) {
          await supabase.from('notifications').insert([{
            user_id: issue.citizen_id,
            issue_id: issue.id,
            title: `Status: ${status.replace('_', ' ').toUpperCase()}`,
            message: statusMessages[status],
            type: status === 'reopened' ? 'reopened' : 'status_change'
          }]);
        }
      } catch (err) {
        console.warn('Backend Supabase sync error on status update:', err.message);
      }
    }

    return res.json({
      success: true,
      message: `Status updated to ${issue.status}`,
      data: issue
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/issues/:id/assign - Assign complaint to staff (Admin only)
router.post('/:id/assign', requireAuth, requireRole(['admin']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { staff_id, staff_name, department, deadline_hours = 24, notes } = req.body;

    const issue = issuesStore.find(i => i.id === id || i.ticket_number === id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (issue.status === 'resolved' || issue.status === 'rejected') {
      return res.status(400).json({
        success: false,
        message: `Complaint is already ${issue.status}. Closed tickets cannot be reassigned.`
      });
    }

    const officer = staffMembers.find(s => s.id === staff_id || s.name === staff_name);
    if (!officer) {
      return res.status(404).json({ success: false, message: 'Staff officer not found.' });
    }

    if (officer.account_status === 'suspended' || officer.status === 'Suspended' || officer.status === 'suspended') {
      return res.status(400).json({
        success: false,
        message: `Cannot assign tickets to suspended officer ${officer.name}.`
      });
    }

    const assignedStaffName = officer.name;
    const assignedDept = department || officer.department || 'Municipal Dept';
    const targetDate = new Date(Date.now() + Number(deadline_hours) * 3600 * 1000).toISOString();
    const nowIso = new Date().toISOString();

    issue.assigned_staff_id = officer.id;
    issue.assigned_staff_name = assignedStaffName;
    issue.assigned_department = assignedDept;
    issue.target_resolution_date = targetDate;
    issue.status = 'assigned';
    issue.updated_at = nowIso;

    if (!issue.timeline) issue.timeline = [];
    issue.timeline.push({
      id: `t-assign-${Date.now()}-${issue.id}`,
      complaint_id: issue.id,
      status: 'assigned',
      title: 'Field Officer Assigned',
      description: notes || `Dispatched to ${assignedStaffName} (${assignedDept}) with ${deadline_hours}h SLA`,
      performed_by_name: req.user.name,
      role: req.user.role,
      timestamp: nowIso
    });

    // Notify assigned staff
    notificationsStore.unshift({
      id: `notif-assign-${Date.now()}-${issue.id}-s`,
      user_id: officer.id,
      title: 'New Complaint Dispatched',
      message: `Ticket ${issue.ticket_number} (${issue.category}) was assigned to you with a ${deadline_hours}h SLA.`,
      complaint_id: issue.id,
      ticket_number: issue.ticket_number,
      read: false,
      created_at: nowIso,
      type: 'assignment'
    });

    // Notify reporting citizen
    if (issue.citizen_id) {
      notificationsStore.unshift({
        id: `notif-assign-${Date.now()}-${issue.id}-c`,
        user_id: issue.citizen_id,
        title: 'Field Officer Assigned',
        message: `Officer ${assignedStaffName} (${assignedDept}) was dispatched for ${issue.ticket_number}.`,
        complaint_id: issue.id,
        ticket_number: issue.ticket_number,
        read: false,
        created_at: nowIso,
        type: 'assignment'
      });
    }

    // Sync Supabase if configured
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('issues').update({
          assigned_staff_id: officer.id,
          assigned_staff_name: assignedStaffName,
          assigned_department: assignedDept,
          status: 'assigned',
          target_resolution_date: targetDate,
          updated_at: nowIso
        }).or(`id.eq.${issue.id},ticket_number.eq.${issue.ticket_number}`);

        await supabase.from('issue_updates').insert([{
          issue_id: issue.id,
          old_status: 'reported',
          new_status: 'assigned',
          title: `Assigned to ${assignedDept}`,
          description: notes || `Dispatched to ${assignedStaffName}`,
          performed_by: req.user.id,
          performed_by_name: req.user.name,
          role: req.user.role
        }]);

        await supabase.from('notifications').insert([{
          user_id: officer.id,
          title: 'New Complaint Dispatched',
          message: `Ticket ${issue.ticket_number} was assigned to you with a ${deadline_hours}h SLA.`,
          issue_id: issue.id,
          ticket_number: issue.ticket_number,
          read: false,
          type: 'assignment'
        }]);
      } catch (dbErr) {
        console.warn('Backend Supabase assign sync warning:', dbErr.message);
      }
    }

    return res.json({
      success: true,
      message: `Grievance #${issue.ticket_number} successfully assigned to ${assignedStaffName}.`,
      data: issue
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/issues/:id/upvote - Upvote an issue
router.post('/:id/upvote', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const issue = issuesStore.find(i => i.id === id || i.ticket_number === id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    issue.upvotes = (issue.upvotes || 0) + 1;
    return res.json({ success: true, upvotes: issue.upvotes });
  } catch (err) {
    next(err);
  }
});

// POST /api/issues/:id/comments - Add note or comment
router.post('/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content, is_internal = false } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Comment content is required' });
    }

    if (is_internal && !['staff', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only staff and administrators can create internal operational notes'
      });
    }

    const issue = issuesStore.find(i => i.id === id || i.ticket_number === id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    const comment = {
      id: `c-${Date.now()}`,
      complaint_id: issue.id,
      user_id: req.user.id,
      user_name: req.user.name,
      user_role: req.user.role,
      content: content.trim(),
      created_at: new Date().toISOString(),
      is_internal: Boolean(is_internal)
    };

    issue.comments.push(comment);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('issue_updates').insert([{
          issue_id: issue.id,
          title: is_internal ? 'Internal Staff Note' : 'Citizen Comment',
          description: content.trim(),
          performed_by: req.user.id,
          performed_by_name: req.user.name,
          role: req.user.role,
          is_internal: Boolean(is_internal)
        }]);
      } catch (err) {
        console.warn('Backend Supabase comment sync error:', err.message);
      }
    }

    return res.status(201).json({ success: true, data: comment });
  } catch (err) {
    next(err);
  }
});

// POST /api/issues/:id/feedback - Citizen review after resolution
router.post('/:id/feedback', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    const issue = issuesStore.find(i => i.id === id || i.ticket_number === id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    if (issue.citizen_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only the reporting citizen can provide feedback on this complaint'
      });
    }

    issue.feedback_rating = Number(rating) || 5;
    issue.feedback_comment = comment || '';
    issue.feedback_submitted_at = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('issue_feedback').insert([{
          issue_id: issue.id,
          citizen_id: req.user.id,
          rating: issue.feedback_rating,
          comment: issue.feedback_comment
        }]);
      } catch (err) {
        console.warn('Backend Supabase feedback sync error:', err.message);
      }
    }

    return res.json({ success: true, message: 'Feedback submitted successfully', data: issue });
  } catch (err) {
    next(err);
  }
});

// POST /api/issues/escalate-sla - Run SLA Escalation Scan (Admin only)
router.post('/escalate-sla', requireAuth, requireRole(['admin']), async (req, res, next) => {
  try {
    const result = await executeSlaEscalation({
      actorName: req.user.name,
      actorRole: req.user.role,
      actorId: req.user.id
    });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/issues/bulk-status - Bulk status update on multiple complaints (Admin only)
router.patch('/bulk-status', requireAuth, requireRole(['admin']), async (req, res, next) => {
  try {
    const { complaint_ids, status, reason } = req.body;

    if (!Array.isArray(complaint_ids) || complaint_ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'complaint_ids must be a non-empty array of complaint identifiers.'
      });
    }

    const permittedStatuses = ['reported', 'under_review', 'assigned', 'in_progress', 'resolved', 'rejected', 'reopened'];
    if (!status || !permittedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Permitted statuses: ${permittedStatuses.join(', ')}`
      });
    }

    if (status === 'rejected' && (!reason || !reason.trim())) {
      return res.status(400).json({
        success: false,
        message: 'A rejection reason is required when bulk rejecting complaints.'
      });
    }

    const uniqueIds = Array.from(new Set(complaint_ids));
    const results = [];
    let succeeded = 0;
    let failed = 0;
    let skipped = 0;
    const nowIso = new Date().toISOString();

    for (const id of uniqueIds) {
      const issue = issuesStore.find(i => i.id === id || i.ticket_number === id);
      if (!issue) {
        failed++;
        results.push({
          id,
          status: 'failed',
          error: 'Complaint not found.'
        });
        continue;
      }

      if (issue.status === status) {
        skipped++;
        results.push({
          id: issue.id,
          ticket_number: issue.ticket_number,
          status: 'skipped',
          message: `Complaint is already in "${status}" status.`
        });
        continue;
      }

      const oldStatus = issue.status;
      issue.status = status;
      issue.updated_at = nowIso;
      if (status === 'resolved') issue.resolved_at = nowIso;
      if (status === 'rejected') {
        issue.rejected_at = nowIso;
        issue.rejection_reason = reason.trim();
      }

      if (!issue.timeline) issue.timeline = [];
      issue.timeline.push({
        id: `t-bulk-status-${Date.now()}-${issue.id}`,
        complaint_id: issue.id,
        status,
        title: `Bulk Status Transition: ${status.replace('_', ' ').toUpperCase()}`,
        description: reason || `Status updated from ${oldStatus} to ${status} via administrative bulk action`,
        performed_by_name: req.user.name,
        role: req.user.role,
        timestamp: nowIso
      });

      // Citizen notification
      notificationsStore.unshift({
        id: `notif-bulk-status-${Date.now()}-${issue.id}`,
        user_id: issue.citizen_id,
        title: `Complaint Status Updated: ${status.replace('_', ' ').toUpperCase()}`,
        message: `Your grievance ${issue.ticket_number} status was updated to ${status}. ${reason ? `Note: ${reason}` : ''}`,
        complaint_id: issue.id,
        ticket_number: issue.ticket_number,
        read: false,
        created_at: nowIso,
        type: 'status_change'
      });

      // Sync Supabase if configured
      if (isSupabaseConfigured && supabase) {
        try {
          await supabase.from('issues').update({
            status,
            resolved_at: status === 'resolved' ? nowIso : issue.resolved_at,
            rejected_at: status === 'rejected' ? nowIso : issue.rejected_at,
            rejection_reason: status === 'rejected' ? reason.trim() : issue.rejection_reason,
            updated_at: nowIso
          }).or(`id.eq.${issue.id},ticket_number.eq.${issue.ticket_number}`);

          await supabase.from('issue_updates').insert([{
            issue_id: issue.id,
            old_status: oldStatus,
            new_status: status,
            title: `Bulk Status Updated to ${status}`,
            description: reason || `Updated via admin bulk triage`,
            performed_by: req.user.id,
            performed_by_name: req.user.name,
            role: req.user.role
          }]);
        } catch (dbErr) {
          console.warn('Backend Supabase bulk status sync warning:', dbErr.message);
        }
      }

      succeeded++;
      results.push({
        id: issue.id,
        ticket_number: issue.ticket_number,
        status: 'success',
        message: `Status updated to ${status}`
      });
    }

    res.json({
      success: true,
      message: `Bulk status update completed: ${succeeded} succeeded, ${failed} failed, ${skipped} skipped.`,
      summary: {
        total: uniqueIds.length,
        succeeded,
        failed,
        skipped
      },
      results
    });
  } catch (err) {
    next(err);
  }
});

export default router;
