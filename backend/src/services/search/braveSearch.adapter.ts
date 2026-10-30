import axios from 'axios';
import { extractDomain } from '../../utils/validators';
import { logger } from '../../utils/logger';

export interface SearchResult {
  url: string;
  title: string;
  description: string;
  domain: string;
}

export async function braveSearch(
  query: string,
  apiKey: string,
  count = 10
): Promise<SearchResult[]> {
  const url = 'https://api.search.brave.com/res/v1/web/search';

  try {
    const response = await axios.get(url, {
      params: {
        q: query,
        count: Math.min(count, 20),
      },
      headers: {
        'Accept': 'application/json',
        'X-Subscription-Token': apiKey,
      },
      timeout: 10000,
    });

    const results: SearchResult[] = [];
    const webResults = response.data?.web?.results || [];

    for (const item of webResults) {
      if (item.url) {
        results.push({
          url: item.url,
          title: item.title || '',
          description: item.description || '',
          domain: extractDomain(item.url),
        });
      }
    }

    return results;
  } catch (err: any) {
    if (err.response?.status === 429) {
      logger.warn('Brave Search rate limit hit (429). Retrying after delay...');
      await new Promise((resolve) => setTimeout(resolve, 2000));
      return [];
    }
    logger.error(`Brave Search error for query "${query}": ${err.response?.data?.message || err.message}`);
    throw new Error(`Brave Search API failed: ${err.message}`);
  }
}