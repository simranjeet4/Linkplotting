import { Router } from 'express';
import authRoutes from './auth.routes';
import clientsRoutes from './clients.routes';
import discoveryRoutes from './discovery.routes';
import opportunitiesRoutes from './opportunities.routes';
import outreachRoutes from './outreach.routes';
import backlinksRoutes from './backlinks.routes';
import analyticsRoutes from './analytics.routes';
import integrationsRoutes from './integrations.routes';
import reportsRoutes from './reports.routes';
import teamRoutes from './team.routes';
import notificationsRoutes from './notifications.routes';
import billingRoutes from './billing.routes';
import autopostRoutes from './autopost.routes';

const router = Router();

// Health Check
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// Authentication
router.use('/auth', authRoutes);

// Billing & Subscription Tiers
router.use('/billing', billingRoutes);
router.use('/organizations/:orgId/billing', billingRoutes);

// AI Autonomous Backlink Auto-Poster
router.use('/autopost', autopostRoutes);
router.use('/organizations/:orgId/autopost', autopostRoutes);

// Organization Scoped Routes (supporting both top-level and prefixed paths)
router.use('/clients', clientsRoutes);
router.use('/organizations/:orgId/clients', clientsRoutes);

router.use('/opportunities', opportunitiesRoutes);
router.use('/organizations/:orgId/opportunities', opportunitiesRoutes);

router.use('/integrations', integrationsRoutes);
router.use('/organizations/:orgId/integrations', integrationsRoutes);

router.use('/members', teamRoutes);
router.use('/organizations/:orgId/members', teamRoutes);

router.use('/notifications', notificationsRoutes);
router.use('/organizations/:orgId/notifications', notificationsRoutes);

router.use('/discovery', discoveryRoutes);
router.use('/organizations/:orgId/discovery', discoveryRoutes);

router.use('/outreach', outreachRoutes);
router.use('/organizations/:orgId/outreach', outreachRoutes);

router.use('/backlinks', backlinksRoutes);
router.use('/organizations/:orgId/backlinks', backlinksRoutes);

router.use('/analytics', analyticsRoutes);
router.use('/organizations/:orgId/analytics', analyticsRoutes);

router.use('/reports', reportsRoutes);
router.use('/organizations/:orgId/reports', reportsRoutes);

// Fallback for sub-resources directly mounted on organization route
router.use('/organizations/:orgId', analyticsRoutes);
router.use('/organizations/:orgId', discoveryRoutes);
router.use('/organizations/:orgId', outreachRoutes);
router.use('/organizations/:orgId', backlinksRoutes);
router.use('/organizations/:orgId', reportsRoutes);

export default router;
