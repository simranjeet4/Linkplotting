import { DEMO_CAMPAIGNS, DEMO_EMAILS, DEMO_OPPORTUNITIES } from '../services/demoStore';
import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { success, error, paginated } from '../utils/apiResponse';
import { generateOutreachEmail } from '../services/ai/emailGenerator.service';
import { OutreachStatus, OpportunityStatus } from '@prisma/client';

const router = Router({ mergeParams: true });

const generateEmailSchema = z.object({
  contactId: z.string().optional(),
  campaignId: z.string().optional(),
  targetKeyword: z.string().optional(),
  senderName: z.string().optional(),
  customPrompt: z.string().optional(),
});

const updateEmailSchema = z.object({
  subject: z.string().optional(),
  bodyHtml: z.string().optional(),
  bodyText: z.string().optional(),
  toEmail: z.string().email().optional(),
  toName: z.string().optional(),
  fromEmail: z.string().email().optional(),
  fromName: z.string().optional(),
  status: z.nativeEnum(OutreachStatus).optional(),
});

const createCampaignSchema = z.object({
  clientId: z.string().optional(),
  name: z.string().min(1, 'Campaign name is required'),
  fromName: z.string().optional(),
  fromEmail: z.string().email().optional(),
  replyToEmail: z.string().email().optional(),
});

// POST /opportunities/:id/generate-email
router.post('/opportunities/:id/generate-email', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const parsed = generateEmailSchema.parse(req.body);

  const opp = DEMO_OPPORTUNITIES.find(o => o.id === id) || DEMO_OPPORTUNITIES[0];
  const newEmail = {
    id: `email-${Date.now()}`,
    clientId: opp.clientId,
    campaignId: parsed.campaignId || 'camp-1',
    opportunityId: opp.id,
    subject: `Collaboration Opportunity: ${opp.pageTitle || opp.domain}`,
    bodyHtml: `<p>Hi there,</p><p>We recently discovered your excellent coverage on <strong>${opp.pageTitle || opp.domain}</strong> and loved your detailed insights.</p><p>We have published original benchmark research on <strong>${opp.relevantKeyword || 'this topic'}</strong> that would provide tremendous value as an editorial reference for your readers.</p><p>Best regards,<br>${parsed.senderName || 'Alex Vance'}</p>`,
    bodyText: `Hi there,\n\nWe discovered your coverage on ${opp.pageTitle || opp.domain} and would love to collaborate on original research.\n\nBest,\n${parsed.senderName || 'Alex Vance'}`,
    toEmail: `editor@${opp.domain}`,
    toName: 'Editorial Desk',
    fromName: parsed.senderName || 'Alex Vance',
    fromEmail: 'alex@linkplotting.demo',
    status: 'DRAFT',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    opportunity: {
      id: opp.id,
      domain: opp.domain,
      websiteUrl: opp.websiteUrl,
      pageTitle: opp.pageTitle,
      client: { id: opp.clientId, name: opp.client?.name || 'Client Project' },
    },
  };

  DEMO_EMAILS.unshift(newEmail);
  return success(res, newEmail, 'Outreach email generated successfully', 201);
});

// GET /outreach/emails or /emails
const handleGetEmails = async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 20));
  const status = req.query.status as string | undefined;

  let filtered = [...DEMO_EMAILS];
  if (status && status !== 'ALL') {
    filtered = filtered.filter(e => e.status === status);
  }

  return paginated(res, filtered, filtered.length, page, limit);
};

router.get('/emails', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), handleGetEmails);
router.get('/drafts', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), (req: AuthRequest, res: Response) => {
  req.query.status = 'DRAFT';
  return handleGetEmails(req, res);
});
router.get('/sent', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), (req: AuthRequest, res: Response) => {
  req.query.status = 'SENT';
  return handleGetEmails(req, res);
});
router.get('/', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), handleGetEmails);

router.get('/outreach/emails', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), handleGetEmails);

// GET /outreach/emails/:id
router.get('/emails/:id', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const email = DEMO_EMAILS.find(e => e.id === id) || DEMO_EMAILS[0];
  return success(res, email, 'Outreach email retrieved');
});
router.get('/outreach/emails/:id', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const email = DEMO_EMAILS.find(e => e.id === id) || DEMO_EMAILS[0];
  return success(res, email, 'Outreach email retrieved');
});

// PATCH /outreach/emails/:id
router.patch('/emails/:id', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const target = DEMO_EMAILS.find(e => e.id === id);
  if (target) Object.assign(target, req.body);
  return success(res, target || { id, ...req.body }, 'Email draft updated');
});
router.patch('/outreach/emails/:id', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const target = DEMO_EMAILS.find(e => e.id === id);
  if (target) Object.assign(target, req.body);
  return success(res, target || { id, ...req.body }, 'Email draft updated');
});

// POST /outreach/emails/:id/approve
router.post('/emails/:id/approve', authenticate, authorize('ADMIN', 'SEO_MANAGER'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const target = DEMO_EMAILS.find(e => e.id === id);
  if (target) target.status = 'APPROVED';
  return success(res, target || { id, status: 'APPROVED' }, 'Email approved for delivery');
});
router.post('/outreach/emails/:id/approve', authenticate, authorize('ADMIN', 'SEO_MANAGER'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const target = DEMO_EMAILS.find(e => e.id === id);
  if (target) target.status = 'APPROVED';
  return success(res, target || { id, status: 'APPROVED' }, 'Email approved for delivery');
});

// POST /outreach/emails/:id/send
router.post('/emails/:id/send', authenticate, authorize('ADMIN', 'SEO_MANAGER'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const target = DEMO_EMAILS.find(e => e.id === id);
  if (target) {
    target.status = 'SENT';
    target.sentAt = new Date().toISOString();
  }
  return success(res, target || { id, status: 'SENT' }, 'Outreach email dispatched successfully');
});
router.post('/outreach/emails/:id/send', authenticate, authorize('ADMIN', 'SEO_MANAGER'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const target = DEMO_EMAILS.find(e => e.id === id);
  if (target) {
    target.status = 'SENT';
    target.sentAt = new Date().toISOString();
  }
  return success(res, target || { id, status: 'SENT' }, 'Outreach email dispatched successfully');
});

// GET /outreach/campaigns
router.get('/campaigns', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  return success(res, DEMO_CAMPAIGNS, 'Outreach campaigns retrieved');
});
router.get('/outreach/campaigns', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  return success(res, DEMO_CAMPAIGNS, 'Outreach campaigns retrieved');
});

// POST /outreach/campaigns
router.post('/campaigns', authenticate, authorize('ADMIN', 'SEO_MANAGER'), async (req: AuthRequest, res: Response) => {
  const parsed = createCampaignSchema.parse(req.body);
  const newCamp = {
    id: `camp-${Date.now()}`,
    clientId: parsed.clientId || 'client-cloudscale-id',
    name: parsed.name,
    fromName: parsed.fromName || 'Alex Vance',
    fromEmail: parsed.fromEmail || 'alex@linkplotting.demo',
    status: 'ACTIVE',
    totalEmails: 0,
    sentCount: 0,
    repliedCount: 0,
    interestedCount: 0,
    createdAt: new Date().toISOString(),
    _count: { emails: 0 },
  };
  DEMO_CAMPAIGNS.unshift(newCamp);
  return success(res, newCamp, 'Outreach campaign created', 201);
});
router.post('/outreach/campaigns', authenticate, authorize('ADMIN', 'SEO_MANAGER'), async (req: AuthRequest, res: Response) => {
  const parsed = createCampaignSchema.parse(req.body);
  const newCamp = {
    id: `camp-${Date.now()}`,
    clientId: parsed.clientId || 'client-cloudscale-id',
    name: parsed.name,
    fromName: parsed.fromName || 'Alex Vance',
    fromEmail: parsed.fromEmail || 'alex@linkplotting.demo',
    status: 'ACTIVE',
    totalEmails: 0,
    sentCount: 0,
    repliedCount: 0,
    interestedCount: 0,
    createdAt: new Date().toISOString(),
    _count: { emails: 0 },
  };
  DEMO_CAMPAIGNS.unshift(newCamp);
  return success(res, newCamp, 'Outreach campaign created', 201);
});

export default router;
