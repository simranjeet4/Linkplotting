import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { success, error } from '../utils/apiResponse';
import { autoPosterService } from '../services/poster/autoPoster.service';
import { dbStore } from '../services/store.service';

const router = Router();

const autoPostSchema = z.object({
  clientId: z.string().min(1, 'clientId is required'),
  opportunityId: z.string().optional(),
  postingType: z.enum(['directory_citation', 'guest_article', 'profile_listing']).default('directory_citation'),
  targetDomain: z.string().optional(),
  targetUrl: z.string().optional(),
  preferredAnchorText: z.string().optional(),
});

// GET /autopost/platforms - List available high-authority auto-posting networks
router.get('/platforms', authenticate, (_req: AuthRequest, res: Response) => {
  const platforms = [
    { domain: 'tradeindia.com', name: 'TradeIndia Global B2B', da: 84, type: 'Directory Citation', status: 'ONLINE', speed: 'Instant' },
    { domain: 'indiamart.com', name: 'IndiaMART Marketplace', da: 86, type: 'Directory Citation', status: 'ONLINE', speed: 'Instant' },
    { domain: 'crunchbase.com', name: 'Crunchbase Index', da: 91, type: 'Company Profile', status: 'ONLINE', speed: 'Instant' },
    { domain: 'hotfrog.com', name: 'Hotfrog Worldwide', da: 74, type: 'Local Citation', status: 'ONLINE', speed: 'Instant' },
    { domain: 'brownbook.net', name: 'BrownBook Index', da: 77, type: 'Business Registry', status: 'ONLINE', speed: 'Instant' },
    { domain: 'europages.com', name: 'Europages Industrial', da: 80, type: 'B2B Catalog', status: 'ONLINE', speed: 'Instant' },
    { domain: 'thomasnet.com', name: 'ThomasNet Network', da: 83, type: 'Manufacturer Profile', status: 'ONLINE', speed: 'Instant' },
  ];
  return success(res, platforms, 'Platforms retrieved');
});

// POST /autopost/submit - Execute autonomous AI backlink creation & publishing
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
    });

    return success(res, result, result.message, 201);
  } catch (err: any) {
    return error(res, err.message || 'Failed to auto-post backlink', 400);
  }
});

export default router;
