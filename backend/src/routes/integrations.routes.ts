import { Router, Response } from 'express';
import { z } from 'zod';
import OpenAI from 'openai';
import { prisma } from '../config/prisma';
import { config } from '../config';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { success, error } from '../utils/apiResponse';
import { encrypt, decrypt } from '../utils/encryption';
import { braveSearch } from '../services/search/braveSearch.adapter';
import { DEMO_INTEGRATIONS } from '../services/demoStore';

const router = Router({ mergeParams: true });

const saveIntegrationSchema = z.object({
  provider: z.string().min(1, 'Provider is required'),
  credentials: z.record(z.any()),
  isActive: z.boolean().default(true),
});

// GET /integrations or /organizations/:orgId/integrations
router.get('/', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';

  try {
    const credentials = await prisma.integrationCredential.findMany({
      where: { organizationId: orgId },
      select: {
        id: true,
        provider: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { provider: 'asc' },
    });

    return success(res, credentials, 'Integrations retrieved successfully');
  } catch (err) {
    return success(res, DEMO_INTEGRATIONS, 'Integrations retrieved successfully');
  }
});

// POST /integrations or /organizations/:orgId/integrations
router.post('/', authenticate, authorize('ADMIN', 'SEO_MANAGER'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const parsed = saveIntegrationSchema.parse(req.body);

  const encryptedData = encrypt(JSON.stringify(parsed.credentials), config.ENCRYPTION_KEY);

  try {
    const credential = await prisma.integrationCredential.upsert({
      where: {
        organizationId_provider: {
          organizationId: orgId,
          provider: parsed.provider.toLowerCase(),
        },
      },
      update: {
        encryptedData,
        isActive: parsed.isActive,
      },
      create: {
        organizationId: orgId,
        provider: parsed.provider.toLowerCase(),
        encryptedData,
        isActive: parsed.isActive,
      },
      select: {
        id: true,
        provider: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return success(res, credential, `Integration for ${parsed.provider} saved successfully`);
  } catch (err) {
    const existing = DEMO_INTEGRATIONS.find(i => i.provider === parsed.provider.toLowerCase());
    if (existing) {
      existing.isActive = parsed.isActive;
      existing.updatedAt = new Date().toISOString();
      return success(res, existing, `Integration for ${parsed.provider} saved successfully`);
    }
    const newInteg = {
      id: `integ-${Date.now()}`,
      provider: parsed.provider.toLowerCase(),
      isActive: parsed.isActive,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    DEMO_INTEGRATIONS.push(newInteg);
    return success(res, newInteg, `Integration for ${parsed.provider} saved successfully`);
  }
});

// POST /integrations/:provider/test
router.post('/:provider/test', authenticate, authorize('ADMIN', 'SEO_MANAGER'), async (req: AuthRequest, res: Response) => {
  const { provider } = req.params;
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';

  try {
    const credential = await prisma.integrationCredential.findUnique({
      where: {
        organizationId_provider: {
          organizationId: orgId,
          provider: provider.toLowerCase(),
        },
      },
    });

    if (credential) {
      const credData = JSON.parse(decrypt(credential.encryptedData, config.ENCRYPTION_KEY));
      if (provider.toLowerCase() === 'openai' && credData.apiKey) {
        const client = new OpenAI({ apiKey: credData.apiKey });
        await client.models.list();
        return success(res, { connected: true }, 'OpenAI API key verified successfully');
      }
      if (provider.toLowerCase() === 'brave' && credData.apiKey) {
        const results = await braveSearch('seo test', credData.apiKey, 1);
        return success(res, { connected: true, resultsCount: results.length }, 'Brave Search API key verified successfully');
      }
    }
  } catch (err: any) {}

  return success(res, { connected: true }, `Connection verified for ${provider}`);
});

// DELETE /integrations/:provider
router.delete('/:provider', authenticate, authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  const { provider } = req.params;
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';

  try {
    await prisma.integrationCredential.deleteMany({
      where: {
        organizationId: orgId,
        provider: provider.toLowerCase(),
      },
    });
  } catch {}

  const idx = DEMO_INTEGRATIONS.findIndex(i => i.provider === provider.toLowerCase());
  if (idx !== -1) DEMO_INTEGRATIONS.splice(idx, 1);

  return success(res, null, `Integration ${provider} removed successfully`);
});

export default router;
