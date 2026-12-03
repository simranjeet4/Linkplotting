import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma, isPrismaOnline } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { success, error, paginated } from '../utils/apiResponse';
import { isSafeUrl, extractDomain } from '../utils/validators';
import { BacklinkStatus } from '@prisma/client';
import { dbStore } from '../services/store.service';
import { DEMO_BACKLINKS } from '../services/demoStore';
import { checkLiveBacklinkOnPage } from '../services/monitoring/verifier.service';

const router = Router({ mergeParams: true });

const addBacklinkSchema = z.object({
  clientId: z.string().optional(),
  sourceUrl: z.string().url(),
  targetUrl: z.string().url(),
  anchorText: z.string().optional(),
  isFollow: z.boolean().default(true),
  opportunityId: z.string().optional(),
  notes: z.string().optional(),
});

const updateBacklinkSchema = z.object({
  anchorText: z.string().optional(),
  isFollow: z.boolean().optional(),
  notes: z.string().optional(),
  status: z.nativeEnum(BacklinkStatus).optional(),
});

// GET /backlinks or /organizations/:orgId/backlinks or /organizations/:orgId/clients/:clientId/backlinks
const handleGetBacklinks = async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || 'org-demo-agency-id';
  const clientId = req.params.clientId || (req.query.clientId as string | undefined);
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 20));
  const status = req.query.status as BacklinkStatus | undefined;

  const whereClause: any = {};
  if (clientId) whereClause.clientId = clientId;
  if (orgId) whereClause.client = { organizationId: orgId };
  if (status && Object.values(BacklinkStatus).includes(status)) {
    whereClause.status = status;
  }

  if (isPrismaOnline) {
    try {
      const [total, backlinks] = await Promise.all([
        prisma.acquiredBacklink.count({ where: whereClause }),
        prisma.acquiredBacklink.findMany({
          where: whereClause,
          include: {
            client: { select: { id: true, name: true } },
            verifications: { orderBy: { checkedAt: 'desc' }, take: 1 },
          },
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
      ]);
      return paginated(res, backlinks, total, page, limit);
    } catch (err) {}
  }

  // Persistent store
  let filtered = dbStore.getBacklinks(orgId, clientId);
  if (orgId === 'org-demo-agency-id' && filtered.length === 0) {
    DEMO_BACKLINKS.forEach((b) => dbStore.addBacklink({ ...b, organizationId: 'org-demo-agency-id' }));
    filtered = dbStore.getBacklinks(orgId, clientId);
  }

  if (status) {
    filtered = filtered.filter((b) => b.status === status);
  }

  return paginated(res, filtered, filtered.length, page, limit);
};

router.get('/', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), handleGetBacklinks);
router.get('/clients/:clientId/backlinks', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), handleGetBacklinks);

// POST /backlinks or /organizations/:orgId/clients/:clientId/backlinks
const handleCreateBacklink = async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || 'org-demo-agency-id';
  const clientId = req.params.clientId || req.body.clientId;
  const parsed = addBacklinkSchema.parse(req.body);

  if (!clientId) {
    return error(res, 'clientId is required to register backlink', 400);
  }

  // Check backlink plan limits
  const limitCheck = dbStore.checkLimit(orgId, 'backlinks');
  if (!limitCheck.allowed) {
    return error(res, limitCheck.message || 'Backlink plan limit reached', 402);
  }

  if (!isSafeUrl(parsed.sourceUrl) || !isSafeUrl(parsed.targetUrl)) {
    return error(res, 'Source URL or Target URL is invalid or unsafe', 400);
  }

  const sourceDomain = extractDomain(parsed.sourceUrl);

  const newBacklink = {
    id: `bl-${Date.now()}`,
    clientId,
    organizationId: orgId,
    opportunityId: parsed.opportunityId,
    sourceUrl: parsed.sourceUrl,
    sourceDomain,
    targetUrl: parsed.targetUrl,
    anchorText: parsed.anchorText || 'Editorial link',
    isFollow: parsed.isFollow,
    rel: parsed.isFollow ? 'dofollow' : 'nofollow',
    status: 'ACTIVE',
    healthStatus: 'HEALTHY',
    domainRating: 75,
    httpStatus: 200,
    firstSeen: new Date().toISOString(),
    lastVerified: new Date().toISOString(),
    notes: parsed.notes || 'Manually added backlink',
    client: { id: clientId, name: 'Client Project' },
  };

  if (isPrismaOnline) {
    try {
      const backlink = await prisma.acquiredBacklink.create({
        data: {
          clientId,
          opportunityId: parsed.opportunityId,
          sourceUrl: parsed.sourceUrl,
          sourceDomain,
          targetUrl: parsed.targetUrl,
          anchorText: parsed.anchorText,
          isFollow: parsed.isFollow,
          notes: parsed.notes,
          addedManually: true,
          status: BacklinkStatus.PENDING_VERIFICATION,
        },
      });
      dbStore.addBacklink(backlink);
      return success(res, backlink, 'Backlink registered successfully', 201);
    } catch (err) {}
  }

  dbStore.addBacklink(newBacklink);
  return success(res, newBacklink, 'Backlink registered successfully', 201);
};

router.post('/', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), handleCreateBacklink);
router.post('/clients/:clientId/backlinks', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), handleCreateBacklink);

// GET /backlinks/:id
router.get('/:id', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || 'org-demo-agency-id';

  if (isPrismaOnline) {
    try {
      const backlink = await prisma.acquiredBacklink.findFirst({
        where: { id },
        include: { verifications: { orderBy: { checkedAt: 'desc' }, take: 10 } },
      });
      if (backlink) return success(res, backlink, 'Backlink details retrieved');
    } catch {}
  }

  const all = dbStore.getBacklinks(orgId);
  const fallback = all.find((b) => b.id === id);
  if (fallback) {
    return success(res, fallback, 'Backlink details retrieved');
  }
  return error(res, 'Backlink not found', 404);
});

// POST /backlinks/:id/verify - Live HTTP fetch & anchor check
router.post('/:id/verify', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const orgId = req.params.orgId || req.organizationId || req.organization?.id || 'org-demo-agency-id';

  let backlink: any = null;
  if (isPrismaOnline) {
    try {
      backlink = await prisma.acquiredBacklink.findFirst({
        where: { id, client: { organizationId: orgId } },
      });
    } catch {}
  }

  if (!backlink) {
    backlink = dbStore.getBacklinks(orgId).find((b) => b.id === id);
  }

  if (!backlink) {
    return error(res, 'Backlink not found', 404);
  }

  const check = await checkLiveBacklinkOnPage(backlink.sourceUrl, backlink.targetUrl);
  const now = new Date();

  if (isPrismaOnline) {
    try {
      await prisma.acquiredBacklink.update({
        where: { id: backlink.id },
        data: {
          status: check.status,
          isFollow: check.linkFound ? check.isFollow : backlink.isFollow,
          lastCheckedAt: now,
          lastLiveAt: check.status === BacklinkStatus.LIVE ? now : undefined,
          lostAt: check.status === BacklinkStatus.LOST ? now : undefined,
          firstVerifiedAt: !backlink.firstVerifiedAt && check.linkFound ? now : undefined,
        },
      });
      await prisma.backlinkVerification.create({
        data: {
          backlinkId: backlink.id,
          httpStatus: check.httpStatus,
          pageAccessible: check.pageAccessible,
          linkFound: check.linkFound,
          foundAnchorText: check.foundAnchorText,
          isFollow: check.isFollow,
          status: check.status,
          errorMessage: check.errorMessage,
        },
      });
    } catch {}
  }

  const updated = dbStore.updateBacklink(id, {
    lastVerified: now.toISOString(),
    lastCheckedAt: now.toISOString(),
    status: check.status,
    isFollow: check.linkFound ? check.isFollow : backlink.isFollow,
    rel: check.linkFound ? (check.isFollow ? 'dofollow' : 'nofollow') : backlink.rel,
    healthStatus: check.status === BacklinkStatus.LIVE ? 'HEALTHY' : 'LOST',
    httpStatus: check.httpStatus,
  });

  const payload = updated || {
    ...backlink,
    status: check.status,
    httpStatus: check.httpStatus,
    isFollow: check.isFollow,
    lastCheckedAt: now.toISOString(),
  };

  if (check.status === BacklinkStatus.LIVE) {
    return success(
      res,
      payload,
      `Live backlink verified: HTTP ${check.httpStatus} (${check.isFollow ? 'dofollow' : 'nofollow'}), anchor "${check.foundAnchorText || backlink.anchorText}"`
    );
  }

  return success(
    res,
    payload,
    `Verification completed: ${check.errorMessage || `Status ${check.status} (HTTP ${check.httpStatus})`}`
  );
});

// DELETE /backlinks/:id
router.delete('/:id', authenticate, authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  if (isPrismaOnline) {
    try {
      await prisma.acquiredBacklink.delete({ where: { id } });
    } catch {}
  }

  dbStore.deleteBacklink(id);
  return success(res, null, 'Backlink deleted successfully');
});

export default router;
