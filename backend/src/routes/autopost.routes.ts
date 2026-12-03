import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { success, error } from '../utils/apiResponse';
import { autoPosterService } from '../services/poster/autoPoster.service';
import { dbStore } from '../services/store.service';
import { getIntegrationCredentials } from '../services/credentials.service';

const router = Router();

const autoPostSchema = z.object({
  clientId: z.string().min(1, 'clientId is required'),
  opportunityId: z.string().optional(),
  postingType: z.enum(['directory_citation', 'guest_article', 'profile_listing']).default('guest_article'),
  targetDomain: z.string().optional(),
  targetUrl: z.string().optional(),
  preferredAnchorText: z.string().optional(),
  publisherCredentials: z.record(z.string()).optional(),
});

// GET /autopost/platforms - List available live API publishers and directory submission targets
router.get('/platforms', authenticate, async (req: AuthRequest, res: Response) => {
  const orgId = req.organizationId || req.organization?.id || 'org-demo-agency-id';

  const [wpCreds, devtoCreds, hashnodeCreds] = await Promise.all([
    getIntegrationCredentials(orgId, 'wordpress'),
    getIntegrationCredentials(orgId, 'devto'),
    getIntegrationCredentials(orgId, 'hashnode'),
  ]);

  const platforms = [
    {
      domain: 'telegra.ph',
      name: 'Telegraph Instant Article',
      da: 82,
      type: 'Live Public API (Zero Key)',
      mode: 'LIVE_API',
      requiresConfig: false,
      isConfigured: true,
      status: 'ONLINE',
      speed: 'Instant Live URL',
    },
    {
      domain: 'wordpress',
      name: 'WordPress REST API (Your Site / PBN)',
      da: 75,
      type: 'Live CMS REST API',
      mode: 'LIVE_API',
      requiresConfig: true,
      isConfigured: Boolean(wpCreds),
      status: wpCreds ? 'CONNECTED' : 'NEEDS_KEY',
      speed: 'Instant Live Post',
    },
    {
      domain: 'dev.to',
      name: 'Dev.to Developer Articles API',
      da: 90,
      type: 'Live Editorial API',
      mode: 'LIVE_API',
      requiresConfig: true,
      isConfigured: Boolean(devtoCreds),
      status: devtoCreds ? 'CONNECTED' : 'NEEDS_KEY',
      speed: 'Instant Live Article',
    },
    {
      domain: 'hashnode.dev',
      name: 'Hashnode GraphQL Blog API',
      da: 85,
      type: 'Live Editorial API',
      mode: 'LIVE_API',
      requiresConfig: true,
      isConfigured: Boolean(hashnodeCreds),
      status: hashnodeCreds ? 'CONNECTED' : 'NEEDS_KEY',
      speed: 'Instant Live Post',
    },
    {
      domain: 'tradeindia.com',
      name: 'TradeIndia Global B2B (Manual Draft)',
      da: 84,
      type: 'Directory Submission Draft',
      mode: 'MANUAL_DRAFT',
      requiresConfig: false,
      isConfigured: true,
      status: 'DRAFT_ONLY',
      speed: 'Requires Portal Login',
    },
    {
      domain: 'indiamart.com',
      name: 'IndiaMART Marketplace (Manual Draft)',
      da: 86,
      type: 'Directory Submission Draft',
      mode: 'MANUAL_DRAFT',
      requiresConfig: false,
      isConfigured: true,
      status: 'DRAFT_ONLY',
      speed: 'Requires Portal Login',
    },
    {
      domain: 'crunchbase.com',
      name: 'Crunchbase Index (Manual Draft)',
      da: 91,
      type: 'Company Profile Draft',
      mode: 'MANUAL_DRAFT',
      requiresConfig: false,
      isConfigured: true,
      status: 'DRAFT_ONLY',
      speed: 'Requires Portal Login',
    },
    {
      domain: 'hotfrog.com',
      name: 'Hotfrog Worldwide (Manual Draft)',
      da: 74,
      type: 'Local Citation Draft',
      mode: 'MANUAL_DRAFT',
      requiresConfig: false,
      isConfigured: true,
      status: 'DRAFT_ONLY',
      speed: 'Requires Portal Login',
    },
  ];
  return success(res, platforms, 'Platforms retrieved');
});

// POST /autopost/submit - Execute live API publishing or directory draft creation
router.post('/submit', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), async (req: AuthRequest, res: Response) => {
  const orgId = req.organizationId || req.organization?.id || 'org-demo-agency-id';
  const parsed = autoPostSchema.parse(req.body);

  // Check backlink plan limits
  const limitCheck = dbStore.checkLimit(orgId, 'backlinks');
  if (!limitCheck.allowed) {
    return error(res, limitCheck.message || 'Backlink plan limit reached. Please upgrade to expand.', 402);
  }

  try {
    const result = await autoPosterService.autoPostBacklink({
      clientId: parsed.clientId,
      organizationId: orgId,
      opportunityId: parsed.opportunityId,
      postingType: parsed.postingType,
      targetDomain: parsed.targetDomain,
      targetUrl: parsed.targetUrl,
      preferredAnchorText: parsed.preferredAnchorText,
      publisherCredentials: parsed.publisherCredentials,
    });

    return success(res, result, result.message, 201);
  } catch (err: any) {
    return error(res, err.message || 'Failed to publish backlink', 400);
  }
});

export default router;
