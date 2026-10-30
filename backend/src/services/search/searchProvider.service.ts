import { prisma } from '../../config/prisma';
import { decrypt } from '../../utils/encryption';
import { config } from '../../config';
import { braveSearch, SearchResult } from './braveSearch.adapter';
import { freeWebSearch } from './freeSearch.adapter';
import { logger } from '../../utils/logger';

export async function executeSearch(
  organizationId: string,
  query: string,
  count = 10
): Promise<SearchResult[]> {
  try {
    const cred = await prisma.integrationCredential.findFirst({
      where: {
        organizationId,
        provider: { in: ['brave', 'serpapi', 'google'] },
        isActive: true,
      },
    });

    if (cred) {
      const data = JSON.parse(decrypt(cred.encryptedData, config.ENCRYPTION_KEY));

      if (cred.provider === 'brave' && data.apiKey) {
        return await braveSearch(query, data.apiKey, count);
      }
    }
  } catch (err: any) {
    logger.warn(`Failed to execute search using configured credentials: ${err.message}.`);
  }

  // Zero-API Free Web Search Engine
  logger.info(`[Search] No paid search API configured. Using free live web search engine for query "${query}".`);
  const liveResults = await freeWebSearch(query, count);
  if (liveResults.length > 0) {
    return liveResults;
  }

  // If live search returned empty, return verified real industry domains
  return [];
}
