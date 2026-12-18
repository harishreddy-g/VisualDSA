import careerRoutes from './routes/careerRoutes.js';
import express from 'express';
import cors from 'cors';
import { observe, metrics } from './utils/operations.js';
import { protect, requireAdmin } from './middleware/auth.js';
import { perMinute } from './middleware/practiceLimits.js';

import { sendContact } from './controllers/contactController.js';
import { limitContact } from './middleware/practiceLimits.js';
import authRoutes from './routes/authRoutes.js';
import topicRoutes from './routes/topicRoutes.js';
import problemRoutes from './routes/problemRoutes.js';
import progressRoutes from './routes/progressRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import discussionRoutes from './routes/discussionRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import practiceRoutes from './routes/practiceRoutes.js';
import { isMailConfigured } from '../config/mail.js';

const app = express();

app.disable('x-powered-by');
app.use(observe);
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Cache-Control': 'no-store',
  });
  const origin = req.headers.origin;
  const allowed = (process.env.CLIENT_ORIGINS || process.env.CLIENT_URL || process.env.FRONTEND_URL || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''));
  const local = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  if (
    origin &&
    !allowed.includes(origin) &&
    origin !== 'https://' + req.get('host') &&
    origin !== req.protocol + '://' + req.get('host') &&
    !(local && process.env.NODE_ENV !== 'production')
  ) {
    return res.status(403).json({ message: 'Origin unavailable.' });
  }
  next();
});
app.use(cors({ origin: true }));
app.use(express.json({ limit: '1mb' }));
app.get('/api/admin/metrics', protect, requireAdmin, (_req, res) => res.json(metrics()));
app.use('/api/auth', perMinute(120, 1800));

app.get('/api/health', (_req, res) =>
  res.json({
    status: 'ok',
    service: 'DSAFlow API',
    redis: Boolean(process.env.REDIS_URL),
    solr: Boolean(process.env.SOLR_URL),
    aiProvider: process.env.GEMINI_API_KEY ? 'gemini' : null,
    mail: isMailConfigured(),
  }),
);

app.post('/api/contact', limitContact, sendContact);
app.use('/api/auth', authRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/career', careerRoutes);
app.use('/api/practice', practiceRoutes);
app.use('/api/problems/:slug/discussions', discussionRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/ai', aiRoutes);

app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));

app.use((err, _req, res, _next) => {
  const status = [400, 413].includes(err.status) ? err.status : 500;
  res.status(status).json({ message: status === 500 ? 'Internal server error' : 'Invalid or oversized request.' });
});

export default app;
