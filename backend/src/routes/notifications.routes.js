import { Router } from 'express';
import { notificationsStore } from '../data/mockStore.js';

const router = Router();

// GET /api/notifications
router.get('/', (req, res) => {
  const { user_id } = req.query;
  let results = [...notificationsStore];

  if (user_id) {
    results = results.filter(n => n.user_id === user_id);
  }

  res.json({
    success: true,
    count: results.length,
    unreadCount: results.filter(n => !n.read).length,
    data: results
  });
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', (req, res) => {
  const { id } = req.params;
  const notif = notificationsStore.find(n => n.id === id);

  if (!notif) {
    return res.status(404).json({ success: false, message: 'Notification not found' });
  }

  notif.read = true;
  res.json({ success: true, data: notif });
});

// PATCH /api/notifications/read-all
router.patch('/read-all', (req, res) => {
  const { user_id } = req.body;
  notificationsStore.forEach(n => {
    if (!user_id || n.user_id === user_id) {
      n.read = true;
    }
  });

  res.json({ success: true, message: 'All notifications marked as read' });
});

export default router;
