import { Router } from 'express';
import { isSupabaseConfigured } from '../config/supabase.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'CivicFix API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    database: isSupabaseConfigured ? 'supabase' : 'in-memory-demo'
  });
});

router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    uptimeSeconds: process.uptime(),
    memoryUsage: process.memoryUsage(),
    timestamp: new Date().toISOString()
  });
});

export default router;
