import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { success, error } from '../utils/apiResponse';
import { dbStore, PLAN_LIMITS, SubscriptionPlan } from '../services/store.service';

const router = Router();

const upgradePlanSchema = z.object({
  plan: z.enum(['starter', 'agency', 'enterprise']),
  billingCycle: z.enum(['monthly', 'yearly']).optional(),
});

// GET /billing/plans - List all pricing plans
router.get('/plans', (_req, res: Response) => {
  const plans = Object.entries(PLAN_LIMITS).map(([key, value]) => ({
    id: key,
    name: value.label,
    priceMonthly: value.priceMonthly,
    priceYearly: Math.round(value.priceMonthly * 12 * 0.8), // 20% discount on yearly
    maxClients: value.maxClients,
    maxBacklinks: value.maxBacklinks,
    maxDiscoveryQueries: value.maxDiscoveryQueries,
    features: [
      `Up to ${value.maxClients === 9999 ? 'Unlimited' : value.maxClients} Active Clients`,
      `Up to ${value.maxBacklinks === 99999 ? 'Unlimited' : value.maxBacklinks} Monitored Backlinks`,
      `Up to ${value.maxDiscoveryQueries === 99999 ? 'Unlimited' : value.maxDiscoveryQueries} AI Discovery Scans/mo`,
      'Autonomous AI SEO Search Engine (Zero API Required)',
      'Automated Directory & Citation Auto-Poster',
      'White-Label Client Progress Reports',
      'Continuous 24/7 Backlink Uptime & Anchor Verification',
    ],
  }));

  return success(res, plans, 'Plans retrieved successfully');
});

// GET /billing/subscription - Get current organization's subscription & usage
router.get('/subscription', authenticate, (req: AuthRequest, res: Response) => {
  const orgId = req.organizationId || req.organization?.id || 'org-demo-agency-id';
  const org = dbStore.findOrgById(orgId);
  const currentPlan: SubscriptionPlan = org?.plan || 'starter';
  const planInfo = PLAN_LIMITS[currentPlan] || PLAN_LIMITS.starter;

  const currentClients = dbStore.getClients(orgId).length;
  const currentBacklinks = dbStore.getBacklinks(orgId).length;

  const subscription = {
    organizationId: orgId,
    organizationName: org?.name || 'My Agency',
    plan: currentPlan,
    planName: planInfo.label,
    priceMonthly: planInfo.priceMonthly,
    status: 'ACTIVE',
    billingCycle: 'monthly',
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    usage: {
      clients: {
        current: currentClients,
        max: planInfo.maxClients,
        percentage: Math.min(100, Math.round((currentClients / planInfo.maxClients) * 100)),
      },
      backlinks: {
        current: currentBacklinks,
        max: planInfo.maxBacklinks,
        percentage: Math.min(100, Math.round((currentBacklinks / planInfo.maxBacklinks) * 100)),
      },
      discoveryQueries: {
        current: 12,
        max: planInfo.maxDiscoveryQueries,
        percentage: Math.min(100, Math.round((12 / planInfo.maxDiscoveryQueries) * 100)),
      },
    },
  };

  return success(res, subscription, 'Subscription retrieved successfully');
});

// POST /billing/upgrade - Upgrade or downgrade organization plan tier
router.post('/upgrade', authenticate, authorize('ADMIN'), (req: AuthRequest, res: Response) => {
  const orgId = req.organizationId || req.organization?.id || 'org-demo-agency-id';
  const parsed = upgradePlanSchema.parse(req.body);

  const updatedOrg = dbStore.updateOrgPlan(orgId, parsed.plan);
  if (!updatedOrg) {
    return error(res, 'Organization not found', 404);
  }

  const newPlanInfo = PLAN_LIMITS[parsed.plan];

  return success(
    res,
    {
      plan: parsed.plan,
      planName: newPlanInfo.label,
      maxClients: newPlanInfo.maxClients,
      maxBacklinks: newPlanInfo.maxBacklinks,
    },
    `Successfully upgraded to ${newPlanInfo.label}! Your client capacity is now ${newPlanInfo.maxClients}.`
  );
});

// POST /billing/checkout - Generate checkout session
router.post('/checkout', authenticate, authorize('ADMIN'), (req: AuthRequest, res: Response) => {
  const orgId = req.organizationId || req.organization?.id || 'org-demo-agency-id';
  const parsed = upgradePlanSchema.parse(req.body);
  const planInfo = PLAN_LIMITS[parsed.plan];

  const checkoutSession = {
    sessionId: `cs_test_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    url: `/billing?session_id=cs_test_mock&plan=${parsed.plan}`,
    organizationId: orgId,
    plan: parsed.plan,
    amount: planInfo.priceMonthly * 100,
    currency: 'usd',
    successUrl: `${req.headers.origin || 'http://localhost:5173'}/billing?success=true`,
    cancelUrl: `${req.headers.origin || 'http://localhost:5173'}/billing?canceled=true`,
  };

  return success(res, checkoutSession, 'Checkout session created');
});

export default router;
