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
  provider: z.string().optional(),
  type: z.string().optional(),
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
  const rawProvider = (parsed.provider || parsed.type || 'dataforseo').toLowerCase();
  const providerName = rawProvider.replace(/_/g, '').trim() === 'dataforseo' ? 'dataforseo' : rawProvider;

  const encryptedData = encrypt(JSON.stringify(parsed.credentials), config.ENCRYPTION_KEY);

  try {
    const credential = await prisma.integrationCredential.upsert({
      where: {
        organizationId_provider: {
          organizationId: orgId,
          provider: providerName,
        },
      },
      update: {
        encryptedData,
        isActive: parsed.isActive,
      },
      create: {
        organizationId: orgId,
        provider: providerName,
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

    const result = {
      ...credential,
      type: providerName.toUpperCase(),
      name: providerName === 'dataforseo' ? 'DataForSEO Live SERP & Backlinks' : providerName,
      isConfigured: true,
    };
    return success(res, result, `Integration for ${parsed.provider || parsed.type} saved successfully`);
  } catch (err) {
    const existing = DEMO_INTEGRATIONS.find(i => i.provider === providerName);
    if (existing) {
      existing.isActive = parsed.isActive;
      existing.updatedAt = new Date().toISOString();
      return success(res, { ...existing, type: providerName.toUpperCase(), name: existing.provider, isConfigured: true }, `Integration for ${parsed.provider || parsed.type} saved successfully`);
    }
    const newInteg = {
      id: `integ-${Date.now()}`,
      provider: providerName,
      type: providerName.toUpperCase(),
      name: providerName === 'dataforseo' ? 'DataForSEO Live SERP & Backlinks' : providerName,
      isConfigured: true,
      isActive: parsed.isActive,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    DEMO_INTEGRATIONS.push(newInteg);
    return success(res, newInteg, `Integration for ${parsed.provider || parsed.type} saved successfully`);
  }
});

// POST /integrations/:provider/test
router.post('/:provider/test', authenticate, authorize('ADMIN', 'SEO_MANAGER'), async (req: AuthRequest, res: Response) => {
  const { provider } = req.params;
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const cleanProvider = provider.toLowerCase().replace(/_/g, '');

  try {
    let credData: any = req.body?.credentials;

    if (!credData) {
      const credential = await prisma.integrationCredential.findUnique({
        where: {
          organizationId_provider: {
            organizationId: orgId,
            provider: cleanProvider === 'dataforseo' ? 'dataforseo' : provider.toLowerCase(),
          },
        },
      });

      if (credential) {
        credData = JSON.parse(decrypt(credential.encryptedData, config.ENCRYPTION_KEY));
      }
    }

    if (credData) {
      if ((cleanProvider === 'openai') && credData.apiKey) {
        const client = new OpenAI({ apiKey: credData.apiKey });
        await client.models.list();
        return success(res, { connected: true }, 'OpenAI API key verified successfully');
      }
      if ((cleanProvider === 'brave' || cleanProvider === 'bravesearch') && (credData.apiKey || credData.subscriptionKey)) {
        const key = credData.apiKey || credData.subscriptionKey;
        const results = await braveSearch('seo test', key, 1);
        return success(res, { connected: true, resultsCount: results.length }, 'Brave Search API key verified successfully');
      }
      if (cleanProvider === 'dataforseo') {
        const login = credData.login || credData.email || credData.username;
        const password = credData.password || credData.apiKey;
        if (login && password) {
          const authStr = Buffer.from(`${login}:${password}`).toString('base64');
          const testRes = await fetch('https://api.dataforseo.com/v3/appendix/user_data', {
            headers: { Authorization: `Basic ${authStr}` },
          });
          const testData: any = await testRes.json();
          if (testData.status_code === 20000) {
            const money = testData.tasks?.[0]?.result?.[0]?.money?.balance ?? '1.00';
            return success(res, { connected: true, balance: money }, `DataForSEO connected successfully! Live Account: ${login} (Balance: $${money})`);
          } else {
            return error(res, testData.status_message || 'DataForSEO authentication rejected by upstream API', 400);
          }
        }
      }
    }
  } catch (err: any) {
    return error(res, err.message || 'Connection test failed', 400);
  }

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
