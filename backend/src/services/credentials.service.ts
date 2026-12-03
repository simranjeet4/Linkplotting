import { prisma, isPrismaOnline } from '../config/prisma';
import { config } from '../config';
import { decrypt } from '../utils/encryption';
import { dbStore } from './store.service';
import { logger } from '../utils/logger';

/**
 * Normalize integration provider names between frontend IntegrationType
 * (e.g. DATAFORSEO, BRAVE_SEARCH, DEV_TO) and backend provider keys.
 */
export function normalizeProviderKey(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const map: Record<string, string> = {
    brave_search: 'brave',
    bravesearch: 'brave',
    dev_to: 'devto',
    devto: 'devto',
    word_press: 'wordpress',
    wordpress: 'wordpress',
    hash_node: 'hashnode',
    hashnode: 'hashnode',
    tele_graph: 'telegraph',
    telegraph: 'telegraph',
    data_for_seo: 'dataforseo',
    dataforseo: 'dataforseo',
  };
  return map[cleaned] || cleaned;
}

/**
 * Retrieve decrypted credentials for an organization's integration provider.
 * Checks Prisma first when online, then persistent dbStore.
 */
export async function getIntegrationCredentials<T = Record<string, any>>(
  organizationId: string,
  provider: string
): Promise<T | null> {
  const norm = normalizeProviderKey(provider);

  if (isPrismaOnline) {
    try {
      const cred = await prisma.integrationCredential.findUnique({
        where: {
          organizationId_provider: {
            organizationId,
            provider: norm,
          },
        },
      });
      if (cred && cred.isActive) {
        return JSON.parse(decrypt(cred.encryptedData, config.ENCRYPTION_KEY)) as T;
      }
    } catch (err: any) {
      logger.warn(`[Credentials] Prisma lookup failed for ${norm}: ${err.message}`);
    }
  }

  try {
    const localCred = dbStore.getIntegration(organizationId, norm);
    if (localCred && localCred.isActive) {
      return JSON.parse(decrypt(localCred.encryptedData, config.ENCRYPTION_KEY)) as T;
    }
  } catch (err: any) {
    logger.warn(`[Credentials] dbStore decrypt failed for ${norm}: ${err.message}`);
  }

  return null;
}

/**
 * List active integration providers (without secrets) for an organization.
 */
export async function listOrganizationIntegrations(organizationId: string) {
  if (isPrismaOnline) {
    try {
      const rows = await prisma.integrationCredential.findMany({
        where: { organizationId },
        select: {
          id: true,
          provider: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { provider: 'asc' },
      });
      return rows;
    } catch (err: any) {
      logger.warn(`[Credentials] Prisma list failed: ${err.message}`);
    }
  }

  return dbStore.getIntegrations(organizationId).map((i) => ({
    id: i.id,
    provider: i.provider,
    isActive: i.isActive,
    createdAt: i.createdAt,
    updatedAt: i.updatedAt,
  }));
}
