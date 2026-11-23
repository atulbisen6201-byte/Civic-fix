import { Router } from 'express';
import { staffMembers, issuesStore, notificationsStore } from '../data/mockStore.js';
import { supabase, isSupabaseConfigured } from '../config/supabase.js';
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

    const issue = issuesStore.find(i => i.id === complaint_id || i.ticket_number === complaint_id);
    const staff = staffMembers.find(s => s.id === staff_id);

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

export default router;

