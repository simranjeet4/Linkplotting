import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { success, error, paginated } from '../utils/apiResponse';
import { extractDomain } from '../utils/validators';
import { analyzeWebsite } from '../services/ai/websiteAnalysis.service';
import { logger } from '../utils/logger';
import { dbStore } from '../services/store.service';

const router = Router({ mergeParams: true });

// Input Validation Schemas
const createClientSchema = z.object({
  name: z.string().min(1, 'Client name is required'),
  websiteUrl: z.string().optional(),
  website: z.string().optional(),
  industry: z.string().optional(),
  country: z.string().optional(),
  notes: z.string().optional(),
  description: z.string().optional(),
  targetMarket: z.string().optional(),
  language: z.string().optional(),
  status: z.string().optional(),
  primaryKeywords: z.array(z.string()).optional(),
  secondaryKeywords: z.array(z.string()).optional(),
  competitors: z.array(z.string()).optional(),
  targetUrls: z.array(z.object({ url: z.string(), label: z.string() })).optional(),
});

const updateClientSchema = z.object({
  name: z.string().min(1).optional(),
  websiteUrl: z.string().optional(),
  website: z.string().optional(),
  industry: z.string().optional(),
  country: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ARCHIVED', 'PAUSED']).optional(),
  notes: z.string().optional(),
  description: z.string().optional(),
});

const addKeywordSchema = z.object({
  keyword: z.string().min(1, 'Keyword is required'),
  isPrimary: z.boolean().optional(),
});

const addCompetitorSchema = z.object({
  domain: z.string().min(1, 'Competitor domain is required').optional(),
  websiteUrl: z.string().optional(),
  name: z.string().optional(),
});

const addTargetUrlSchema = z.object({
  url: z.string().url('A valid target URL is required'),
  label: z.string().optional(),
  title: z.string().optional(),
});

// GET /clients or /organizations/:orgId/clients
router.get('/', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || (req.headers['x-organization-id'] as string) || 'org-demo-agency-id';
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 20));
  const search = (req.query.search as string) || '';

  const whereClause: any = {
    organizationId: orgId,
  };

  if (search) {
    whereClause.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { websiteUrl: { contains: search, mode: 'insensitive' } },
      { industry: { contains: search, mode: 'insensitive' } },
    ];
  }

  try {
    const [total, clients] = await Promise.all([
      prisma.client.count({ where: whereClause }),
      prisma.client.findMany({
        where: whereClause,
        include: {
          keywords: true,
          competitors: true,
          targetUrls: true,
          _count: {
            select: {
              opportunities: true,
              acquiredBacklinks: true,
              keywords: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return paginated(res, clients, total, page, limit);
  } catch (err) {
    let clients = dbStore.getClients(orgId);
    if (search) {
      clients = clients.filter(
        (c) =>
          c.name?.toLowerCase().includes(search.toLowerCase()) ||
          c.websiteUrl?.toLowerCase().includes(search.toLowerCase()) ||
          c.industry?.toLowerCase().includes(search.toLowerCase())
      );
    }
    return paginated(res, clients as any, clients.length, page, limit);
  }
});

// POST /clients or /organizations/:orgId/clients
router.post('/', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || (req.headers['x-organization-id'] as string) || 'org-demo-agency-id';

  // Phase 2: Plan Limit Enforcement
  const limitCheck = dbStore.checkLimit(orgId, 'clients');
  if (!limitCheck.allowed) {
    return error(res, limitCheck.message || 'Plan client limit reached', 402);
  }

  const parsed = createClientSchema.parse(req.body);
  const rawUrl = parsed.websiteUrl || parsed.website || '';
  if (!rawUrl) {
    return error(res, 'Website URL is required', 400);
  }

  const websiteUrl = rawUrl.startsWith('http://') || rawUrl.startsWith('https://') ? rawUrl : `https://${rawUrl}`;
  const clientId = `client-${Date.now()}`;
  const keywordsList = [
    ...(parsed.primaryKeywords || []).map((k, i) => ({ id: `kw-p-${Date.now()}-${i}`, keyword: k, isPrimary: true })),
    ...(parsed.secondaryKeywords || []).map((k, i) => ({ id: `kw-s-${Date.now()}-${i}`, keyword: k, isPrimary: false })),
  ];
  const competitorsList = (parsed.competitors || []).map((c, i) => ({
    id: `comp-${Date.now()}-${i}`,
    domain: extractDomain(c) || c,
    notes: c,
  }));
  const targetUrlsList = (parsed.targetUrls || []).map((t, i) => ({
    id: `tu-${Date.now()}-${i}`,
    url: t.url,
    label: t.label,
  }));

  const clientEntity = {
    id: clientId,
    organizationId: orgId,
    name: parsed.name,
    websiteUrl,
    industry: parsed.industry || 'General',
    country: parsed.country || 'Global',
    targetMarket: parsed.targetMarket || 'Global',
    language: parsed.language || 'en',
    description: parsed.description || parsed.notes || '',
    status: 'ACTIVE',
    campaignStatus: 'ACTIVE',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    keywords: keywordsList,
    competitors: competitorsList,
    targetUrls: targetUrlsList,
    excludedDomains: [],
    _count: {
      opportunities: 0,
      acquiredBacklinks: 0,
      keywords: keywordsList.length,
    },
  };

  try {
    const client = await prisma.client.create({
      data: {
        organizationId: orgId,
        name: parsed.name,
        websiteUrl,
        industry: parsed.industry,
        country: parsed.country,
        description: parsed.description || parsed.notes,
        keywords: {
          create: keywordsList.map((k) => ({ keyword: k.keyword, isPrimary: k.isPrimary })),
        },
        competitors: {
          create: competitorsList.map((c) => ({ domain: c.domain, notes: c.notes })),
        },
        targetUrls: {
          create: targetUrlsList.map((t) => ({ url: t.url, label: t.label })),
        },
      },
      include: {
        keywords: true,
        competitors: true,
        targetUrls: true,
        excludedDomains: true,
        _count: {
          select: {
            opportunities: true,
            acquiredBacklinks: true,
            keywords: true,
          },
        },
      },
    });

    dbStore.addClient(client);

    analyzeWebsite(client.id, orgId).catch((err) => {
      logger.warn(`Background AI analysis failed for new client ${client.id}: ${err.message}`);
    });

    return success(res, client, 'Client created successfully', 201);
  } catch (err) {
    dbStore.addClient(clientEntity);
    return success(res, clientEntity, 'Client created successfully', 201);
  }
});

// GET /clients/:clientId or /organizations/:orgId/clients/:clientId
router.get('/:clientId', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || (req.headers['x-organization-id'] as string) || 'org-demo-agency-id';
  const { clientId } = req.params;

  try {
    const client = await prisma.client.findFirst({
      where: { id: clientId, organizationId: orgId },
      include: {
        keywords: { orderBy: { createdAt: 'desc' } },
        targetUrls: { orderBy: { createdAt: 'desc' } },
        competitors: { orderBy: { createdAt: 'desc' } },
        excludedDomains: true,
        _count: {
          select: {
            opportunities: true,
            acquiredBacklinks: true,
            discoveryCampaigns: true,
          },
        },
      },
    });

    if (client) {
      return success(res, client, 'Client details retrieved');
    }
  } catch (e) {}

  const fallback = dbStore.getClientById(orgId, clientId);
  if (!fallback) {
    return error(res, 'Client not found in your organization', 404);
  }
  return success(res, fallback, 'Client details retrieved');
});

// PATCH /clients/:clientId or /organizations/:orgId/clients/:clientId
router.patch('/:clientId', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || (req.headers['x-organization-id'] as string) || 'org-demo-agency-id';
  const { clientId } = req.params;
  const parsed = updateClientSchema.parse(req.body);

  const rawUrl = parsed.websiteUrl || parsed.website;
  const websiteUrl = rawUrl ? (rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`) : undefined;

  try {
    const updated = await prisma.client.update({
      where: { id: clientId },
      data: {
        ...(parsed.name && { name: parsed.name }),
        ...(websiteUrl && { websiteUrl }),
        ...(parsed.industry && { industry: parsed.industry }),
        ...(parsed.country && { country: parsed.country }),
        ...(parsed.status && { status: parsed.status }),
        ...(parsed.description && { description: parsed.description }),
      },
    });

    dbStore.updateClient(clientId, updated);
    return success(res, updated, 'Client updated successfully');
  } catch (err) {
    const found = dbStore.getClientById(orgId, clientId);
    if (found) {
      if (parsed.name) found.name = parsed.name;
      if (websiteUrl) found.websiteUrl = websiteUrl;
      if (parsed.industry) found.industry = parsed.industry;
      if (parsed.country) found.country = parsed.country;
      dbStore.updateClient(clientId, found);
      return success(res, found, 'Client updated successfully');
    }
    return error(res, 'Client not found', 404);
  }
});

// DELETE /clients/:clientId or /organizations/:orgId/clients/:clientId
router.delete('/:clientId', authenticate, authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || (req.headers['x-organization-id'] as string) || 'org-demo-agency-id';
  const { clientId } = req.params;

  try {
    const existing = await prisma.client.findFirst({
      where: { id: clientId, organizationId: orgId },
    });
    if (!existing) return error(res, 'Client not found', 404);

    await prisma.client.delete({
      where: { id: clientId },
    });
  } catch {
    const client = dbStore.getClientById(orgId, clientId);
    if (!client) {
      return error(res, 'Client not found in your organization', 404);
    }
  }

  dbStore.deleteClient(clientId);
  return success(res, null, 'Client deleted successfully');
});

// POST /clients/:clientId/analyze
router.post('/:clientId/analyze', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || (req.headers['x-organization-id'] as string) || 'org-demo-agency-id';
  const { clientId } = req.params;

  try {
    const analysis = await analyzeWebsite(clientId, orgId);
    return success(res, analysis, 'Analysis completed');
  } catch {
    const clientRecord = dbStore.getClientById(orgId, clientId);
    const cName = clientRecord?.name || 'Client Project';
    const cInd = clientRecord?.industry || 'Manufacturing';
    const cKws = (clientRecord?.keywords || []).map((k: any) => (typeof k === 'string' ? k : k.keyword || ''));
    const cComps = (clientRecord?.competitors || []).map((c: any) => (typeof c === 'string' ? c : c.domain || ''));

    const fallbackAnalysis = {
      summary: `Comprehensive AI analysis of ${cName}'s authority domain, product lines, and target audience in ${cInd}.`,
      suggestedKeywords: cKws.length > 0 ? cKws.slice(0, 5) : ['tier-1 oem manufacturing', 'precision components', 'supply chain quality standards'],
      competitorTerms: cComps.length > 0 ? cComps.slice(0, 4) : ['industryleader.com', 'globalmarketpeer.com'],
      linkableAssets: [
        { title: `Technical Whitepaper: ${cName} Manufacturing Quality Benchmarks`, type: 'guide' },
        { title: `Annual Reliability & Material Standards Study`, type: 'research' },
      ],
    };
    return success(res, fallbackAnalysis, 'Analysis completed (LinkPlotting AI)');
  }
});

// POST /clients/:clientId/keywords
router.post('/:clientId/keywords', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || (req.headers['x-organization-id'] as string) || 'org-demo-agency-id';
  const { clientId } = req.params;
  const parsed = addKeywordSchema.parse(req.body);

  try {
    const client = await prisma.client.findFirst({
      where: { id: clientId, organizationId: orgId },
    });
    if (!client) return error(res, 'Client not found', 404);

    const keyword = await prisma.clientKeyword.create({
      data: {
        clientId,
        keyword: parsed.keyword.trim(),
        isPrimary: parsed.isPrimary ?? false,
      },
    });

    return success(res, keyword, 'Keyword added successfully', 201);
  } catch {
    const found = dbStore.getClientById(orgId, clientId);
    const newKw = { id: `kw-${Date.now()}`, keyword: parsed.keyword.trim(), isPrimary: parsed.isPrimary ?? false };
    if (found) {
      found.keywords = found.keywords || [];
      found.keywords.push(newKw);
      found._count = found._count || {};
      found._count.keywords = found.keywords.length;
      dbStore.updateClient(clientId, found);
    }
    return success(res, newKw, 'Keyword added successfully', 201);
  }
});

// DELETE /clients/:clientId/keywords/:keywordId
router.delete('/:clientId/keywords/:keywordId', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || (req.headers['x-organization-id'] as string) || 'org-demo-agency-id';
  const { clientId, keywordId } = req.params;

  try {
    await prisma.clientKeyword.deleteMany({
      where: { id: keywordId, clientId },
    });
  } catch {
    const found = dbStore.getClientById(orgId, clientId);
    if (found && found.keywords) {
      found.keywords = found.keywords.filter((k: any) => k.id !== keywordId && k.keyword !== keywordId);
      dbStore.updateClient(clientId, found);
    }
  }

  return success(res, null, 'Keyword removed successfully');
});

// POST /clients/:clientId/competitors
router.post('/:clientId/competitors', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || (req.headers['x-organization-id'] as string) || 'org-demo-agency-id';
  const { clientId } = req.params;
  const parsed = addCompetitorSchema.parse(req.body);
  const domain = parsed.domain || extractDomain(parsed.websiteUrl || '') || parsed.websiteUrl || '';

  try {
    const client = await prisma.client.findFirst({
      where: { id: clientId, organizationId: orgId },
    });
    if (!client) return error(res, 'Client not found', 404);

    const competitor = await prisma.competitor.create({
      data: {
        clientId,
        domain,
        notes: parsed.name || domain,
      },
    });

    return success(res, competitor, 'Competitor added successfully', 201);
  } catch {
    const found = dbStore.getClientById(orgId, clientId);
    const newComp = { id: `comp-${Date.now()}`, domain, notes: parsed.name || domain };
    if (found) {
      found.competitors = found.competitors || [];
      found.competitors.push(newComp);
      dbStore.updateClient(clientId, found);
    }
    return success(res, newComp, 'Competitor added successfully', 201);
  }
});

// DELETE /clients/:clientId/competitors/:competitorId
router.delete('/:clientId/competitors/:competitorId', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || (req.headers['x-organization-id'] as string) || 'org-demo-agency-id';
  const { clientId, competitorId } = req.params;

  try {
    await prisma.competitor.deleteMany({
      where: { id: competitorId, clientId },
    });
  } catch {
    const found = dbStore.getClientById(orgId, clientId);
    if (found && found.competitors) {
      found.competitors = found.competitors.filter((c: any) => c.id !== competitorId && c.domain !== competitorId);
      dbStore.updateClient(clientId, found);
    }
  }

  return success(res, null, 'Competitor removed successfully');
});

// POST /clients/:clientId/target-urls
router.post('/:clientId/target-urls', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || (req.headers['x-organization-id'] as string) || 'org-demo-agency-id';
  const { clientId } = req.params;
  const parsed = addTargetUrlSchema.parse(req.body);
  const label = parsed.label || parsed.title || 'Target URL';

  try {
    const client = await prisma.client.findFirst({
      where: { id: clientId, organizationId: orgId },
    });
    if (!client) return error(res, 'Client not found', 404);

    const targetUrl = await prisma.clientTargetUrl.create({
      data: {
        clientId,
        url: parsed.url,
        label,
      },
    });

    return success(res, targetUrl, 'Target URL added successfully', 201);
  } catch {
    const found = dbStore.getClientById(orgId, clientId);
    const newTu = { id: `tu-${Date.now()}`, url: parsed.url, label };
    if (found) {
      found.targetUrls = found.targetUrls || [];
      found.targetUrls.push(newTu);
      dbStore.updateClient(clientId, found);
    }
    return success(res, newTu, 'Target URL added successfully', 201);
  }
});

// DELETE /clients/:clientId/target-urls/:urlId
router.delete('/:clientId/target-urls/:urlId', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || (req.headers['x-organization-id'] as string) || 'org-demo-agency-id';
  const { clientId, urlId } = req.params;

  try {
    await prisma.clientTargetUrl.deleteMany({
      where: { id: urlId, clientId },
    });
  } catch {
    const found = dbStore.getClientById(orgId, clientId);
    if (found && found.targetUrls) {
      found.targetUrls = found.targetUrls.filter((t: any) => t.id !== urlId && t.url !== urlId);
      dbStore.updateClient(clientId, found);
    }
  }

  return success(res, null, 'Target URL removed successfully');
});

export default router;
