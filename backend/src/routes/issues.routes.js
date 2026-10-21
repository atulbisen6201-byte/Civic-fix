import { Router } from 'express';
import { issuesStore } from '../data/mockStore.js';
import { supabase, isSupabaseConfigured } from '../config/supabase.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// Helper to generate next ticket number
const generateTicketNumber = () => {
  const year = new Date().getFullYear();
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `CF-${year}-${randomNum}`;
};

// GET /api/issues - List issues with query filters
router.get('/', async (req, res, next) => {
  try {
    const { category, status, priority, ward, search, citizen_id, assigned_staff_id, sortBy } = req.query;

    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('issues').select(`
        *,
        images:issue_images(image_url),
        timeline:issue_updates(*),
        comments:issue_comments(*)
      `);

      if (category && category !== 'all') query = query.eq('category', category);
      if (status && status !== 'all') query = query.eq('status', status);
      if (priority && priority !== 'all') query = query.eq('priority', priority);
      if (ward) query = query.ilike('ward', `%${ward}%`);
      if (citizen_id) query = query.eq('citizen_id', citizen_id);
      if (assigned_staff_id) query = query.eq('assigned_staff_id', assigned_staff_id);

      if (sortBy === 'oldest') {
        query = query.order('created_at', { ascending: true });
      } else if (sortBy === 'upvotes') {
        query = query.order('upvotes', { ascending: false });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      const { data, error } = await query;
      if (error) throw error;
      return res.json({ success: true, count: data.length, data });
    }

    // In-Memory store filtering
    let results = [...issuesStore];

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

    return res.json({ success: true, count: results.length, data: results });
  } catch (err) {
    next(err);
  }
});

// GET /api/issues/:id - Get single issue details
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('issues')
        .select(`*, images:issue_images(image_url), timeline:issue_updates(*), comments:issue_comments(*)`)
        .or(`id.eq.${id},ticket_number.eq.${id}`)
        .single();

      if (error) return res.status(404).json({ success: false, message: 'Issue not found' });
      return res.json({ success: true, data });
    }

    const issue = issuesStore.find(i => i.id === id || i.ticket_number.toLowerCase() === id.toLowerCase());
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    return res.json({ success: true, data: issue });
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
          message: 'Forbidden: Only the reporting citizen, staff, or admin can reopen this issue'
        });
      }
    } else if (['assigned', 'in_progress', 'resolved', 'rejected', 'under_review'].includes(status)) {
      if (!['staff', 'admin'].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: Only municipal staff or administrators can update complaint status'
        });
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

    return res.json({
      success: true,
      message: `Status updated to ${issue.status}`,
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

    return res.json({ success: true, message: 'Feedback submitted successfully', data: issue });
  } catch (err) {
    next(err);
  }
});


export default router;
