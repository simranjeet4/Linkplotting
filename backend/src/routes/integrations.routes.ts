import { Router, Response } from 'express';
import { z } from 'zod';
import axios from 'axios';
import OpenAI from 'openai';
import { prisma, isPrismaOnline } from '../config/prisma';
import { config } from '../config';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { success, error } from '../utils/apiResponse';
import { encrypt } from '../utils/encryption';
import { isSafeUrl } from '../utils/validators';
import { braveSearch } from '../services/search/braveSearch.adapter';
import { dbStore } from '../services/store.service';
import {
  getIntegrationCredentials,
  listOrganizationIntegrations,
  normalizeProviderKey,
} from '../services/credentials.service';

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
  const credentials = await listOrganizationIntegrations(orgId);
  return success(res, credentials, 'Integrations retrieved successfully');
});

// POST /integrations or /organizations/:orgId/integrations
router.post('/', authenticate, authorize('ADMIN', 'SEO_MANAGER'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const parsed = saveIntegrationSchema.parse(req.body);
  const rawProvider = parsed.provider || parsed.type || '';
  if (!rawProvider.trim()) {
    return error(res, 'Integration provider or type is required', 400);
  }
  const providerName = normalizeProviderKey(rawProvider);
  const encryptedData = encrypt(JSON.stringify(parsed.credentials), config.ENCRYPTION_KEY);

  // Always mirror into persistent dbStore so both modes work seamlessly
  const localRecord = dbStore.upsertIntegration(orgId, providerName, encryptedData, parsed.isActive);

  if (isPrismaOnline) {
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

      return success(
        res,
        {
          ...credential,
          type: providerName.toUpperCase(),
          name: rawProvider,
          isConfigured: true,
        },
        `Integration for ${providerName} saved successfully`
      );
    } catch {
      // Fall through to dbStore response
    }
  }

  return success(
    res,
    {
      id: localRecord.id,
      provider: localRecord.provider,
      isActive: localRecord.isActive,
      createdAt: localRecord.createdAt,
      updatedAt: localRecord.updatedAt,
      type: providerName.toUpperCase(),
      name: rawProvider,
      isConfigured: true,
    },
    `Integration for ${providerName} saved successfully`
  );
});

// POST /integrations/:provider/test
router.post('/:provider/test', authenticate, authorize('ADMIN', 'SEO_MANAGER'), async (req: AuthRequest, res: Response) => {
  const { provider } = req.params;
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const norm = normalizeProviderKey(provider);

  try {
    const bodyCreds =
      req.body?.credentials && Object.keys(req.body.credentials).length > 0
        ? req.body.credentials
        : null;
    const credData = bodyCreds || (await getIntegrationCredentials(orgId, norm));

    if (norm === 'telegraph') {
      const probe = await axios.get('https://api.telegra.ph/getPage/Sample-Page-12-15', { timeout: 8000 });
      return success(res, { connected: Boolean(probe.data?.ok) }, 'Telegraph Publishing API reachable and ready');
    }

    if (!credData) {
      return error(res, `No saved credentials found for ${norm}. Please configure it first.`, 400);
    }

    if (norm === 'openai' && credData.apiKey) {
      const client = new OpenAI({ apiKey: credData.apiKey });
      await client.models.list();
      return success(res, { connected: true }, 'OpenAI API key verified successfully');
    }

    if (norm === 'brave' && (credData.apiKey || credData.subscriptionKey)) {
      const key = credData.apiKey || credData.subscriptionKey;
      const results = await braveSearch('seo test', key, 1);
      return success(res, { connected: true, resultsCount: results.length }, 'Brave Search API key verified successfully');
    }

    if (norm === 'dataforseo') {
      const login = credData.login || credData.email || credData.username;
      const password = credData.password || credData.apiKey;
      if (!login || !password) {
        return error(res, 'DataForSEO login and password are required', 400);
      }
      const authStr = Buffer.from(`${login}:${password}`).toString('base64');
      const userRes = await axios.get('https://api.dataforseo.com/v3/appendix/user_data', {
        headers: { Authorization: `Basic ${authStr}` },
        timeout: 12000,
        validateStatus: () => true,
      });

      if (userRes.data?.status_code !== 20000) {
        return error(res, userRes.data?.status_message || 'DataForSEO authentication failed', 400);
      }

      const money = userRes.data.tasks?.[0]?.result?.[0]?.money?.balance ?? 0;

      // Also check if account is verified for live SERP calls
      const serpProbe = await axios.post(
        'https://api.dataforseo.com/v3/serp/google/organic/live/advanced',
        [{ keyword: 'seo', location_code: 2840, language_code: 'en', depth: 1 }],
        {
          headers: { Authorization: `Basic ${authStr}`, 'Content-Type': 'application/json' },
          timeout: 12000,
          validateStatus: () => true,
        }
      );

      if (serpProbe.data?.status_code === 40104) {
        return error(
          res,
          `DataForSEO authenticated (Balance: $${money}), but account verification is still pending at https://app.dataforseo.com/ (Code 40104).`,
          400
        );
      }

      return success(
        res,
        { connected: true, balance: money },
        `DataForSEO Live SERP & Backlinks verified! Account: ${login} (Balance: $${money})`
      );
    }

    if (norm === 'wordpress') {
      const siteUrl = String(credData.siteUrl || '').trim().replace(/\/+$/, '');
      const username = String(credData.username || '').trim();
      const appPass = String(credData.applicationPassword || credData.password || '').trim();
      if (!siteUrl || !username || !appPass) {
        return error(res, 'WordPress Site URL, Username, and Application Password are required', 400);
      }
      const normalizedSite = siteUrl.startsWith('http') ? siteUrl : `https://${siteUrl}`;
      if (!isSafeUrl(normalizedSite)) {
        return error(res, 'Invalid WordPress Site URL', 400);
      }
      const auth = Buffer.from(`${username}:${appPass}`).toString('base64');
      const wpRes = await axios.get(`${normalizedSite}/wp-json/wp/v2/users/me`, {
        headers: { Authorization: `Basic ${auth}` },
        timeout: 12000,
        validateStatus: () => true,
      });
      if (wpRes.status >= 400) {
        return error(res, wpRes.data?.message || `WordPress auth failed (HTTP ${wpRes.status})`, 400);
      }
      return success(res, { connected: true }, `WordPress REST API connected as "${wpRes.data?.name || username}"`);
    }

    if (norm === 'devto' && credData.apiKey) {
      const devRes = await axios.get('https://dev.to/api/users/me', {
        headers: { 'api-key': credData.apiKey, 'User-Agent': 'LinkPlotting/2.0' },
        timeout: 10000,
        validateStatus: () => true,
      });
      if (devRes.status >= 400) {
        return error(res, devRes.data?.error || `Dev.to authentication failed (HTTP ${devRes.status})`, 400);
      }
      return success(res, { connected: true }, `Dev.to connected as @${devRes.data?.username || 'author'}`);
    }

    if (norm === 'hashnode' && (credData.token || credData.apiKey)) {
      const token = credData.token || credData.apiKey;
      const hnRes = await axios.post(
        'https://gql.hashnode.com/',
        { query: 'query { me { username } }' },
        { headers: { Authorization: token, 'Content-Type': 'application/json' }, timeout: 10000 }
      );
      const username = hnRes.data?.data?.me?.username;
      if (!username) {
        return error(res, hnRes.data?.errors?.[0]?.message || 'Hashnode token verification failed', 400);
      }
      return success(res, { connected: true }, `Hashnode connected as @${username}`);
    }
  } catch (err: any) {
    return error(res, err.message || 'Connection test failed', 400);
  }

  return success(res, { connected: true }, `Credentials stored for ${norm}`);
});

// DELETE /integrations/:provider
router.delete('/:provider', authenticate, authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  const { provider } = req.params;
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const norm = normalizeProviderKey(provider);

  dbStore.deleteIntegration(orgId, norm);

  if (isPrismaOnline) {
    try {
      await prisma.integrationCredential.deleteMany({
        where: {
          organizationId: orgId,
          provider: norm,
        },
      });
    } catch {}
  }

  return success(res, null, `Integration ${norm} removed successfully`);
});

export default router;
