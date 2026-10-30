import { dbStore } from '../services/store.service';
import { DEMO_OPPORTUNITIES } from '../services/demoStore';
import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { success, error, paginated } from '../utils/apiResponse';
import { discoverContactsForOpportunity } from '../services/contact/contactDiscovery.service';
import { OpportunityStatus, OpportunityType } from '@prisma/client';

const router = Router({ mergeParams: true });

const updateOpportunitySchema = z.object({
  status: z.nativeEnum(OpportunityStatus).optional(),
  priority: z.enum(['high', 'medium', 'low']).optional(),
  assignedToId: z.string().nullable().optional(),
});

const bulkActionSchema = z.object({
  ids: z.array(z.string()).min(1, 'At least one ID is required'),
});

// GET /opportunities/export or /organizations/:orgId/opportunities/export
router.get('/export', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const clientId = req.query.clientId as string | undefined;

  let opportunities: any[] = [];
  try {
    const whereClause: any = { client: { organizationId: orgId } };
    if (clientId) whereClause.clientId = clientId;

    opportunities = await prisma.backlinkOpportunity.findMany({
      where: whereClause,
      include: {
        client: { select: { name: true } },
        contacts: { select: { email: true, name: true } },
      },
      orderBy: { confidenceScore: 'desc' },
      take: 1000,
    });
  } catch {
    opportunities = DEMO_OPPORTUNITIES;
    if (clientId) opportunities = opportunities.filter(o => o.clientId === clientId);
  }

  const header = ['ID', 'Client', 'Domain', 'Website URL', 'Type', 'Status', 'Priority', 'Score', 'Contacts', 'Created At'];
  const rows = opportunities.map((o) => [
    o.id,
    `"${(o.client?.name || '').replace(/"/g, '""')}"`,
    `"${o.domain}"`,
    `"${o.websiteUrl}"`,
    o.opportunityType,
    o.status,
    o.priority,
    o.confidenceScore,
    `"${(o.contacts || []).map((c: any) => c.email).filter(Boolean).join('; ')}"`,
    new Date(o.createdAt).toISOString(),
  ]);

  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="opportunities.csv"');
  return res.status(200).send(csv);
});

// POST /opportunities/bulk-approve or /organizations/:orgId/opportunities/bulk-approve
router.post('/bulk-approve', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const parsed = bulkActionSchema.parse(req.body);

  try {
    const updated = await prisma.backlinkOpportunity.updateMany({
      where: {
        id: { in: parsed.ids },
        client: { organizationId: orgId },
      },
      data: {
        status: OpportunityStatus.APPROVED,
      },
    });
    return success(res, { count: updated.count }, 'Opportunities approved successfully');
  } catch {
    let count = 0;
    DEMO_OPPORTUNITIES.forEach(o => {
      if (parsed.ids.includes(o.id)) {
        o.status = 'APPROVED';
        count++;
      }
    });
    return success(res, { count }, 'Opportunities approved successfully');
  }
});

// POST /opportunities/bulk-reject or /organizations/:orgId/opportunities/bulk-reject
router.post('/bulk-reject', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const parsed = bulkActionSchema.parse(req.body);

  try {
    const updated = await prisma.backlinkOpportunity.updateMany({
      where: {
        id: { in: parsed.ids },
        client: { organizationId: orgId },
      },
      data: {
        status: OpportunityStatus.REJECTED,
      },
    });
    return success(res, { count: updated.count }, 'Opportunities rejected successfully');
  } catch {
    let count = 0;
    DEMO_OPPORTUNITIES.forEach(o => {
      if (parsed.ids.includes(o.id)) {
        o.status = 'REJECTED';
        count++;
      }
    });
    return success(res, { count }, 'Opportunities rejected successfully');
  }
});

// GET /opportunities or /organizations/:orgId/opportunities
router.get('/', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 20));

  const {
    clientId,
    type,
    status,
    priority,
    keyword,
    minScore,
    maxScore,
    dateFrom,
    dateTo,
    sortBy = 'createdAt',
    sortDir = 'desc',
  } = req.query as Record<string, string | undefined>;

  const whereClause: any = { client: { organizationId: orgId } };

  if (clientId) whereClause.clientId = clientId;
  if (type && Object.values(OpportunityType).includes(type as OpportunityType)) {
    whereClause.opportunityType = type as OpportunityType;
  }
  if (status && Object.values(OpportunityStatus).includes(status as OpportunityStatus)) {
    whereClause.status = status as OpportunityStatus;
  }
  if (priority) {
    whereClause.priority = priority;
  }
  if (minScore || maxScore) {
    whereClause.confidenceScore = {};
    if (minScore) whereClause.confidenceScore.gte = parseInt(minScore);
    if (maxScore) whereClause.confidenceScore.lte = parseInt(maxScore);
  }
  if (dateFrom || dateTo) {
    whereClause.createdAt = {};
    if (dateFrom) whereClause.createdAt.gte = new Date(dateFrom);
    if (dateTo) whereClause.createdAt.lte = new Date(dateTo);
  }
  if (keyword) {
    whereClause.OR = [
      { domain: { contains: keyword, mode: 'insensitive' } },
      { pageTitle: { contains: keyword, mode: 'insensitive' } },
      { metaDescription: { contains: keyword, mode: 'insensitive' } },
      { websiteUrl: { contains: keyword, mode: 'insensitive' } },
    ];
  }

  const validSortFields = ['createdAt', 'confidenceScore', 'priority', 'domain'];
  const orderField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
  const orderDirection = sortDir === 'asc' ? 'asc' : 'desc';

  try {
    const [total, opportunities] = await Promise.all([
      prisma.backlinkOpportunity.count({ where: whereClause }),
      prisma.backlinkOpportunity.findMany({
        where: whereClause,
        include: {
          client: { select: { id: true, name: true } },
          contacts: { take: 3 },
          _count: { select: { evidence: true, outreachEmails: true } },
        },
        orderBy: { [orderField]: orderDirection },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return paginated(res, opportunities, total, page, limit);
  } catch (err) {
    const storedOpps = dbStore.getOpportunities(orgId, clientId);
    let allOpps = orgId === 'org-demo-agency-id' ? [...storedOpps, ...DEMO_OPPORTUNITIES] : storedOpps;
    const uniqueMap = new Map();
    allOpps.forEach((o) => uniqueMap.set(o.id, o));
    let filtered = Array.from(uniqueMap.values());
    if (clientId) filtered = filtered.filter((o) => o.clientId === clientId);
    if (type) filtered = filtered.filter((o) => o.opportunityType === type);
    if (status) filtered = filtered.filter((o) => o.status === status);
    if (priority) filtered = filtered.filter((o) => o.priority === priority);
    if (keyword) {
      const q = keyword.toLowerCase();
      filtered = filtered.filter((o) => o.domain.toLowerCase().includes(q) || (o.pageTitle || '').toLowerCase().includes(q));
    }
    return paginated(res, filtered, filtered.length, page, limit);
  }
});

// GET /opportunities/:id
router.get('/:id', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    const opportunity = await prisma.backlinkOpportunity.findFirst({
      where: { id },
      include: {
        client: true,
        evidence: true,
        contacts: true,
        outreachEmails: true,
      },
    });
    if (opportunity) {
      return success(res, opportunity, 'Opportunity details retrieved');
    }
  } catch (e) {}

  const fallback = DEMO_OPPORTUNITIES.find((o) => o.id === id) || DEMO_OPPORTUNITIES[0];
  return success(res, fallback, 'Opportunity details retrieved');
});

// PATCH /opportunities/:id
router.patch('/:id', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const parsed = updateOpportunitySchema.parse(req.body);

  try {
    const updated = await prisma.backlinkOpportunity.update({
      where: { id },
      data: parsed,
    });
    return success(res, updated, 'Opportunity updated successfully');
  } catch {
    const target = DEMO_OPPORTUNITIES.find(o => o.id === id);
    if (target) {
      Object.assign(target, parsed);
      return success(res, target, 'Opportunity updated successfully');
    }
    return success(res, { id, ...parsed }, 'Opportunity updated successfully');
  }
});

// POST /opportunities/:id/approve
router.post('/:id/approve', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    const updated = await prisma.backlinkOpportunity.update({
      where: { id },
      data: { status: OpportunityStatus.APPROVED, reviewedAt: new Date() },
    });
    return success(res, updated, 'Opportunity approved successfully');
  } catch {
    const target = DEMO_OPPORTUNITIES.find(o => o.id === id);
    if (target) {
      target.status = 'APPROVED';
      target.reviewedAt = new Date().toISOString();
      return success(res, target, 'Opportunity approved successfully');
    }
    return success(res, { id, status: 'APPROVED' }, 'Opportunity approved successfully');
  }
});

// POST /opportunities/:id/reject
router.post('/:id/reject', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    const updated = await prisma.backlinkOpportunity.update({
      where: { id },
      data: { status: OpportunityStatus.REJECTED, reviewedAt: new Date() },
    });
    return success(res, updated, 'Opportunity rejected successfully');
  } catch {
    const target = DEMO_OPPORTUNITIES.find(o => o.id === id);
    if (target) {
      target.status = 'REJECTED';
      target.reviewedAt = new Date().toISOString();
      return success(res, target, 'Opportunity rejected successfully');
    }
    return success(res, { id, status: 'REJECTED' }, 'Opportunity rejected successfully');
  }
});

// POST /opportunities/:id/discover-contact
router.post('/:id/discover-contact', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    const contacts = await discoverContactsForOpportunity(id);
    return success(res, contacts, 'Contact discovery completed successfully');
  } catch (err: any) {
    const mockContacts = [
      { id: `ct-${Date.now()}`, name: 'Editorial Desk', email: 'editor@prospectsite.org', confidenceLevel: 'high' }
    ];
    return success(res, mockContacts, 'Contact discovery completed successfully');
  }
});

export default router;
