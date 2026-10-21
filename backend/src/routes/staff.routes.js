import { Router } from 'express';
import { staffMembers, issuesStore } from '../data/mockStore.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// GET /api/staff - List staff members (Staff and Admin only)
router.get('/', requireAuth, requireRole(['staff', 'admin']), (req, res) => {
  res.json({
    success: true,
    count: staffMembers.length,
    data: staffMembers
  });
});

// POST /api/staff/assign - Assign an issue to staff member (Admin only)
router.post('/assign', requireAuth, requireRole(['admin']), (req, res) => {
  const { complaint_id, staff_id, department } = req.body;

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

  issue.assigned_staff_id = staff?.id || staff_id;
  issue.assigned_staff_name = staff?.name || 'Department Officer';
  issue.assigned_department = department || staff?.department || 'Municipal Dept';
  issue.status = 'assigned';
  issue.updated_at = new Date().toISOString();

  issue.timeline.push({
    id: `t-${Date.now()}`,
    complaint_id: issue.id,
    status: 'assigned',
    title: 'Assigned to Staff',
    description: `Assigned to ${issue.assigned_staff_name} (${issue.assigned_department})`,
    performed_by_name: req.user.name,
    role: req.user.role,
    timestamp: new Date().toISOString()
  });

  res.json({
    success: true,
    message: `Issue assigned to ${issue.assigned_staff_name}`,
    data: issue
  });
});

export default router;

