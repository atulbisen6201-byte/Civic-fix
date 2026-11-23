import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';

import healthRoutes from './routes/health.routes.js';
import issuesRoutes from './routes/issues.routes.js';
import statsRoutes from './routes/stats.routes.js';
import staffRoutes from './routes/staff.routes.js';
import notificationsRoutes from './routes/notifications.routes.js';
import { executeSlaEscalation } from './services/sla.service.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Middleware
app.use(cors({
  origin: [FRONTEND_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// API Routes
app.use('/api', healthRoutes);
app.use('/api/issues', issuesRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/notifications', notificationsRoutes);

// Catch 404 and Error Handler
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server & Background SLA Escalation Worker
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`🚀 CivicFix Backend API running on port ${PORT}`);
    console.log(`🌐 Base URL:   http://localhost:${PORT}/api`);
    console.log(`🩺 Health:     http://localhost:${PORT}/api/health`);
    console.log(`📋 Issues:     http://localhost:${PORT}/api/issues`);
    console.log(`📊 Stats:      http://localhost:${PORT}/api/stats/dashboard`);
    console.log(`👥 Staff:      http://localhost:${PORT}/api/staff`);
    console.log(`🔔 Notifs:     http://localhost:${PORT}/api/notifications`);
    console.log(`===============================================`);
  });

  // Background SLA Escalation Monitor (runs every 15 minutes)
  const SLA_SCAN_INTERVAL_MS = 15 * 60 * 1000;
  setInterval(async () => {
    try {
      await executeSlaEscalation();
    } catch (err) {
      console.warn('[SLA Background Worker] Periodic scan error:', err.message);
    }
  }, SLA_SCAN_INTERVAL_MS);

  // Initial startup scan after server settles
  setTimeout(async () => {
    try {
      await executeSlaEscalation();
    } catch (err) {
      console.warn('[SLA Background Worker] Initial boot scan error:', err.message);
    }
  }, 5000);
}

export default app;
