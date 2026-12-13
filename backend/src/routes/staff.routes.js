import { Router } from 'express';
import crypto from 'crypto';
import { staffMembers, issuesStore, notificationsStore, staffInvitationsStore } from '../data/mockStore.js';
import { supabase, supabaseAdmin, isSupabaseConfigured } from '../config/supabase.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// GET /api/staff - List staff members (Staff and Admin only)
router.get('/', requireAuth, requireRole(['staff', 'admin']), (req, res) => {
  const staffWithCounts = staffMembers.map(staff => {
    const active = issuesStore.filter(i => (i.assigned_staff_id === staff.id || i.assigned_staff_name === staff.name) && i.status !== 'resolved' && i.status !== 'rejected').length;
    const resolved = issuesStore.filter(i => (i.assigned_staff_id === staff.id || i.assigned_staff_name === staff.name) && i.status === 'resolved').length;
    return {
      ...staff,
      activeTicketsCount: active,
      resolvedTicketsCount: resolved,
    };
  });
  res.json({
    success: true,
    count: staffWithCounts.length,
    data: staffWithCounts
  });
});

// GET /api/staff/invitations - List all invitations (Admin only)
router.get('/invitations', requireAuth, requireRole(['admin']), async (req, res, next) => {
  try {
    const now = new Date().toISOString();
    // Update expired statuses in-memory
    staffInvitationsStore.forEach(inv => {
      if (inv.status === 'pending' && inv.expires_at < now) {
        inv.status = 'expired';
      }
    });

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('staff_invitations')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        return res.json({
          success: true,
          count: data.length,
          data
        });
      }
    }

    res.json({
      success: true,
      count: staffInvitationsStore.length,
      data: staffInvitationsStore
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/staff/invite - Invite a new staff or admin member (Admin only)
router.post('/invite', requireAuth, requireRole(['admin']), async (req, res, next) => {
  try {
    const { email, full_name, department, role = 'staff' } = req.body;

    if (!email || !full_name || !department) {
      return res.status(400).json({
        success: false,
        message: 'Email, full name, and department are required fields.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email address format.'
      });
    }

    // 1. Check duplicate against existing staff & profiles
    const existingStaff = staffMembers.find(s => s.email.toLowerCase() === normalizedEmail);
    if (existingStaff) {
      return res.status(409).json({
        success: false,
        message: `A staff member with email ${normalizedEmail} is already registered.`
      });
    }

    if (isSupabaseConfigured && supabase) {
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('id, email')
        .eq('email', normalizedEmail)
        .maybeSingle();

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: `A user with email ${normalizedEmail} is already registered.`
        });
      }
    }

    // 2. Check duplicate pending invitation
    const nowIso = new Date().toISOString();
    const existingPending = staffInvitationsStore.find(
      inv => inv.email.toLowerCase() === normalizedEmail && inv.status === 'pending' && inv.expires_at > nowIso
    );
    if (existingPending) {
      return res.status(409).json({
        success: false,
        message: `An active pending invitation for ${normalizedEmail} already exists. You can resend or revoke it.`
      });
    }

    // 3. Generate cryptographic raw token & SHA-256 hash
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(); // 7 days

    const newInvitation = {
      id: `inv-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
      email: normalizedEmail,
      full_name: full_name.trim(),
      department: department.trim(),
      role: role === 'admin' ? 'admin' : 'staff',
      token_hash: tokenHash,
      status: 'pending',
      invited_by: req.user.id,
      invited_by_name: req.user.name,
      expires_at: expiresAt,
      created_at: nowIso
    };

    staffInvitationsStore.unshift(newInvitation);

    // Save to Supabase if available
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('staff_invitations').insert([{
          id: newInvitation.id,
          email: newInvitation.email,
          full_name: newInvitation.full_name,
          department: newInvitation.department,
          role: newInvitation.role,
          token_hash: newInvitation.token_hash,
          status: newInvitation.status,
          invited_by: req.user.id,
          expires_at: newInvitation.expires_at,
          created_at: newInvitation.created_at
        }]);

        // If backend admin API client is configured, send official invite email
        if (supabaseAdmin) {
          await supabaseAdmin.auth.admin.inviteUserByEmail(normalizedEmail, {
            data: {
              name: full_name.trim(),
              role: newInvitation.role,
              department: department.trim()
            }
          });
        }
      } catch (dbErr) {
        console.warn('Backend Supabase invitation sync warning:', dbErr.message);
      }
    }

    const responseData = { ...newInvitation };
    // Only return the raw token in development or test environments
    if (process.env.NODE_ENV !== 'production') {
      responseData.invitation_token = rawToken;
      responseData.invitation_url = `/register?token=${rawToken}&email=${encodeURIComponent(normalizedEmail)}`;
    }

    res.status(201).json({
      success: true,
      message: `Invitation successfully created for ${newInvitation.full_name}`,
      data: responseData
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/staff/invitations/:id/resend - Resend an existing invitation (Admin only)
router.post('/invitations/:id/resend', requireAuth, requireRole(['admin']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const invitation = staffInvitationsStore.find(inv => inv.id === id);

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: 'Invitation not found.'
      });
    }

    if (invitation.status === 'revoked') {
      return res.status(400).json({
        success: false,
        message: 'Cannot resend a revoked invitation. Please create a new invitation.'
      });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

    invitation.token_hash = tokenHash;
    invitation.status = 'pending';
    invitation.expires_at = expiresAt;

    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('staff_invitations')
        .update({
          token_hash: tokenHash,
          status: 'pending',
          expires_at: expiresAt
        })
        .eq('id', id);
    }

    const responseData = { ...invitation };
    if (process.env.NODE_ENV !== 'production') {
      responseData.invitation_token = rawToken;
    }

    res.json({
      success: true,
      message: `Invitation resent successfully to ${invitation.email}`,
      data: responseData
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/staff/invitations/:id/revoke - Revoke a pending invitation (Admin only)
router.patch('/invitations/:id/revoke', requireAuth, requireRole(['admin']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const invitation = staffInvitationsStore.find(inv => inv.id === id);

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: 'Invitation not found.'
      });
    }

    invitation.status = 'revoked';

    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('staff_invitations')
        .update({ status: 'revoked' })
        .eq('id', id);
    }

    res.json({
      success: true,
      message: `Invitation for ${invitation.email} has been revoked.`,
      data: invitation
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/staff/:id/status - Update staff status (Active vs Suspended) (Admin only)
router.patch('/:id/status', requireAuth, requireRole(['admin']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Permitted values are "active" or "suspended".'
      });
    }

    const staff = staffMembers.find(s => s.id === id);
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found.'
      });
    }

    staff.account_status = status;
    staff.status = status === 'suspended' ? 'Suspended' : 'Available';

    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('profiles')
        .update({ status })
        .eq('id', id);
    }

    res.json({
      success: true,
      message: `Staff member ${staff.name} is now ${status}.`,
      data: staff
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/staff/assign - Assign an issue to staff member (Admin only)
router.post('/assign', requireAuth, requireRole(['admin']), async (req, res, next) => {
  try {
    const { complaint_id, staff_id, department, deadline_hours = 24, notes } = req.body;

    if (!complaint_id || !staff_id) {
      return res.status(400).json({
        success: false,
        message: 'Missing complaint_id or staff_id'
      });
    }

    const staff = staffMembers.find(s => s.id === staff_id);
    if (!staff) {
      return res.status(404).json({ success: false, message: 'Staff member not found' });
    }

    // Safeguard: Suspended staff cannot receive new ticket assignments
    if (staff.account_status === 'suspended' || staff.status === 'Suspended') {
      return res.status(400).json({
        success: false,
        message: `Cannot assign tickets to suspended officer ${staff.name}.`
      });
    }

    const issue = issuesStore.find(i => i.id === complaint_id || i.ticket_number === complaint_id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    const assignedStaffName = staff?.name || 'Department Officer';
    const assignedDept = department || staff?.department || 'Municipal Dept';
    const targetDate = new Date(Date.now() + Number(deadline_hours) * 3600 * 1000).toISOString();

    issue.assigned_staff_id = staff?.id || staff_id;
    issue.assigned_staff_name = assignedStaffName;
    issue.assigned_department = assignedDept;
    issue.target_resolution_date = targetDate;
    issue.status = 'assigned';
    issue.updated_at = new Date().toISOString();

    if (!issue.timeline) issue.timeline = [];
    issue.timeline.push({
      id: `t-${Date.now()}`,
      complaint_id: issue.id,
      status: 'assigned',
      title: 'Assigned to Staff',
      description: notes || `Assigned to ${assignedStaffName} (${assignedDept}) with ${deadline_hours}h SLA`,
      performed_by_name: req.user.name,
      role: req.user.role,
      timestamp: new Date().toISOString()
    });

    // Notify reporting citizen
    notificationsStore.unshift({
      id: `notif-${Date.now()}-c`,
      user_id: issue.citizen_id,
      title: 'Field Officer Assigned',
      message: `Your complaint ${issue.ticket_number} was assigned to ${assignedStaffName} (${assignedDept}).`,
      complaint_id: issue.id,
      ticket_number: issue.ticket_number,
      read: false,
      created_at: new Date().toISOString(),
      type: 'assignment'
    });

    // Notify assigned staff
    notificationsStore.unshift({
      id: `notif-${Date.now()}-s`,
      user_id: issue.assigned_staff_id,
      title: 'New Complaint Dispatched',
      message: `You have been assigned to inspect ${issue.ticket_number}: "${issue.title}".`,
      complaint_id: issue.id,
      ticket_number: issue.ticket_number,
      read: false,
      created_at: new Date().toISOString(),
      type: 'assignment'
    });

    // Sync with Supabase if configured
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase
          .from('issues')
          .update({
            assigned_staff_id: issue.assigned_staff_id,
            assigned_staff_name: assignedStaffName,
            assigned_department: assignedDept,
            status: 'assigned',
            target_resolution_date: targetDate,
            updated_at: issue.updated_at
          })
          .or(`id.eq.${issue.id},ticket_number.eq.${issue.ticket_number}`);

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

        await supabase.from('notifications').insert([
          {
            user_id: issue.citizen_id,
            issue_id: issue.id,
            title: 'Field Officer Assigned',
            message: `Your complaint ${issue.ticket_number} was assigned to ${assignedStaffName} (${assignedDept}).`,
            type: 'assignment'
          }
        ]);
      } catch (dbErr) {
        console.warn('Backend Supabase assignment sync warning:', dbErr.message);
      }
    }

    res.json({
      success: true,
      message: `Issue assigned to ${assignedStaffName}`,
      data: issue
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/staff/bulk-assign - Bulk assign multiple complaints to a staff member (Admin only)
router.post('/bulk-assign', requireAuth, requireRole(['admin']), async (req, res, next) => {
  try {
    const { complaint_ids, staff_id, department, deadline_hours = 24, notes } = req.body;

    if (!Array.isArray(complaint_ids) || complaint_ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'complaint_ids must be a non-empty array of complaint identifiers.'
      });
    }

    if (!staff_id) {
      return res.status(400).json({
        success: false,
        message: 'staff_id is required.'
      });
    }

    const staff = staffMembers.find(s => s.id === staff_id);
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found.'
      });
    }

    // Suspension check: cannot assign complaints to suspended staff
    if (staff.account_status === 'suspended' || staff.status === 'Suspended' || staff.status === 'suspended') {
      return res.status(400).json({
        success: false,
        message: `Cannot assign tickets to suspended officer ${staff.name}.`
      });
    }

    const assignedStaffName = staff.name;
    const assignedDept = department || staff.department || 'Municipal Dept';
    const targetDate = new Date(Date.now() + Number(deadline_hours) * 3600 * 1000).toISOString();
    const nowIso = new Date().toISOString();

    // Deduplicate IDs
    const uniqueIds = Array.from(new Set(complaint_ids));
    const results = [];
    let succeeded = 0;
    let failed = 0;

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

      if (issue.status === 'resolved' || issue.status === 'rejected') {
        failed++;
        results.push({
          id,
          ticket_number: issue.ticket_number,
          status: 'failed',
          error: `Complaint is already ${issue.status}. Cannot assign closed grievance.`
        });
        continue;
      }

      // Execute assignment
      issue.assigned_staff_id = staff.id;
      issue.assigned_staff_name = assignedStaffName;
      issue.assigned_department = assignedDept;
      issue.target_resolution_date = targetDate;
      issue.status = 'assigned';
      issue.updated_at = nowIso;

      if (!issue.timeline) issue.timeline = [];
      issue.timeline.push({
        id: `t-bulk-${Date.now()}-${issue.id}`,
        complaint_id: issue.id,
        status: 'assigned',
        title: 'Bulk Assignment to Staff',
        description: notes || `Bulk assigned to ${assignedStaffName} (${assignedDept}) with ${deadline_hours}h SLA`,
        performed_by_name: req.user.name,
        role: req.user.role,
        timestamp: nowIso
      });

      // Citizen notification
      notificationsStore.unshift({
        id: `notif-bulk-${Date.now()}-${issue.id}-c`,
        user_id: issue.citizen_id,
        title: 'Field Officer Assigned',
        message: `Your complaint ${issue.ticket_number} was assigned to ${assignedStaffName} (${assignedDept}).`,
        complaint_id: issue.id,
        ticket_number: issue.ticket_number,
        read: false,
        created_at: nowIso,
        type: 'assignment'
      });

      // Sync Supabase if configured
      if (isSupabaseConfigured && supabase) {
        try {
          await supabase.from('issues').update({
            assigned_staff_id: staff.id,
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
            description: notes || `Bulk assigned to ${assignedStaffName}`,
            performed_by: req.user.id,
            performed_by_name: req.user.name,
            role: req.user.role
          }]);
        } catch (dbErr) {
          console.warn('Backend Supabase bulk assignment sync warning:', dbErr.message);
        }
      }

      succeeded++;
      results.push({
        id: issue.id,
        ticket_number: issue.ticket_number,
        status: 'success',
        message: `Assigned to ${assignedStaffName}`
      });
    }

    // Consolidated notification to assigned staff
    if (succeeded > 0) {
      notificationsStore.unshift({
        id: `notif-bulk-${Date.now()}-staff`,
        user_id: staff.id,
        title: 'Batch Complaints Dispatched',
        message: `You have been assigned ${succeeded} complaints in batch allocation.`,
        read: false,
        created_at: nowIso,
        type: 'assignment'
      });
    }

    res.json({
      success: true,
      message: `Bulk assignment completed: ${succeeded} succeeded, ${failed} failed.`,
      summary: {
        total: uniqueIds.length,
        succeeded,
        failed,
        skipped: 0
      },
      results
    });
  } catch (err) {
    next(err);
  }
});

export default router;
