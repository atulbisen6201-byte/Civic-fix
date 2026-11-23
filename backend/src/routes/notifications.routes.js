import { Router } from 'express';
import { notificationsStore } from '../data/mockStore.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// GET /api/notifications - Get notifications for the authenticated user (or query by user_id for admin)
router.get('/', requireAuth, (req, res) => {
  let targetUserId = req.user.id;
  if (req.user.role === 'admin' && req.query.user_id) {
    targetUserId = req.query.user_id;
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
router.patch('/:id/read', requireAuth, (req, res) => {
  const { id } = req.params;
  const notif = notificationsStore.find(n => n.id === id);

  if (!notif) {
    return res.status(404).json({ success: false, message: 'Notification not found' });
  }

  if (notif.user_id !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Forbidden: Cannot modify another user notifications' });
  }

  notif.read = true;
  res.json({ success: true, data: notif });
});

// PATCH /api/notifications/read-all - Mark all user notifications as read
router.patch('/read-all', requireAuth, (req, res) => {
  const user_id = req.user.id;
  notificationsStore.forEach(n => {
    if (n.user_id === user_id) {
      n.read = true;
    }
  });

  res.json({ success: true, message: 'All notifications marked as read' });
});

export default router;

