import { Router } from 'express';
import { notificationsStore } from '../data/mockStore.js';
import { requireAuth } from '../middleware/auth.js';
import { supabase, isSupabaseConfigured } from '../config/supabase.js';

const router = Router();

// GET /api/notifications - Get notifications for the authenticated user (or query by user_id for admin)
router.get('/', requireAuth, async (req, res) => {
  let targetUserId = req.user.id;
  if (req.user.role === 'admin' && req.query.user_id) {
    targetUserId = req.query.user_id;
  }

  if (isSupabaseConfigured && supabase) {
    try {
      let query = supabase.from('notifications').select('*').order('created_at', { ascending: false });
      if (!(req.user.role === 'admin' && req.query.all === 'true')) {
        query = query.eq('user_id', targetUserId);
      }
      const { data, error } = await query;
      if (!error && data) {
        return res.json({
          success: true,
          count: data.length,
          unreadCount: data.filter(n => !n.read).length,
          data
        });
      }
    } catch (err) {
      console.warn('Backend Supabase notifications fetch warning:', err.message);
    }
  }

  const results = (req.user.role === 'admin' && req.query.all === 'true')
    ? notificationsStore
    : notificationsStore.filter(n => n.user_id === targetUserId);

  res.json({
    success: true,
    count: results.length,
    unreadCount: results.filter(n => !n.read).length,
    data: results
  });
});

// PATCH /api/notifications/:id/read - Mark notification as read
router.patch('/:id/read', requireAuth, async (req, res) => {
  const { id } = req.params;
  const notif = notificationsStore.find(n => n.id === id);

  if (!notif) {
    return res.status(404).json({ success: false, message: 'Notification not found' });
  }

  if (notif.user_id !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Forbidden: Cannot modify another user notifications' });
  }

  notif.read = true;

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from('notifications').update({ read: true }).eq('id', id);
    } catch (err) {
      console.warn('Backend Supabase notification mark-read warning:', err.message);
    }
  }

  res.json({ success: true, data: notif });
});

// PATCH /api/notifications/read-all - Mark all user notifications as read
router.patch('/read-all', requireAuth, async (req, res) => {
  const user_id = req.user.id;
  notificationsStore.forEach(n => {
    if (n.user_id === user_id) {
      n.read = true;
    }
  });

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from('notifications').update({ read: true }).eq('user_id', user_id);
    } catch (err) {
      console.warn('Backend Supabase notification mark-all-read warning:', err.message);
    }
  }

  res.json({ success: true, message: 'All notifications marked as read' });
});

export default router;

