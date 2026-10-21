import { Router } from 'express';
import { issuesStore } from '../data/mockStore.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/dashboard', requireAuth, requireRole(['staff', 'admin']), (req, res) => {
  const total = issuesStore.length;
  const resolved = issuesStore.filter(i => i.status === 'resolved').length;
  const inProgress = issuesStore.filter(i => i.status === 'in_progress').length;
  const assigned = issuesStore.filter(i => i.status === 'assigned').length;
  const reported = issuesStore.filter(i => i.status === 'reported').length;
  const rejected = issuesStore.filter(i => i.status === 'rejected').length;

  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  res.json({
    success: true,
    data: {
      total,
      resolved,
      inProgress,
      assigned,
      reported,
      rejected,
      pending: total - resolved - rejected,
      resolutionRate: `${resolutionRate}%`,
      avgResolutionHours: 28.5
    }
  });
});

router.get('/categories', (req, res) => {
  const categoryCounts = {};

  issuesStore.forEach(issue => {
    const cat = issue.category;
    if (!categoryCounts[cat]) {
      categoryCounts[cat] = { category: cat, count: 0, resolved: 0 };
    }
    categoryCounts[cat].count += 1;
    if (issue.status === 'resolved') {
      categoryCounts[cat].resolved += 1;
    }
  });

  res.json({
    success: true,
    data: Object.values(categoryCounts)
  });
});

export default router;
