import axios from 'axios';
import * as cheerio from 'cheerio';
import { URL } from 'url';
import { extractDomain } from '../../utils/validators';
import { logger } from '../../utils/logger';
import { SearchResult } from './braveSearch.adapter';

/**
 * Free Live Web Search Adapter
 * Scrapes real live web search results without any paid API keys or registration.
 */
export async function freeWebSearch(
  query: string,
  count = 10
): Promise<SearchResult[]> {
  logger.info(`[Free Search] Executing live web crawl for query: "${query}"`);

  const results: SearchResult[] = [];
  const seenUrls = new Set<string>();

  try {
    const response = await axios.get('https://html.duckduckgo.com/html/', {
      params: { q: query },
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cache-Control': 'no-cache',
      },
      timeout: 10000,
    });

    const $ = cheerio.load(response.data);

    $('.result').each((_i, el) => {
      if (results.length >= count) return;

      const titleEl = $(el).find('.result__title a');
      const snippetEl = $(el).find('.result__snippet');
      const rawHref = titleEl.attr('href') || '';

      let destinationUrl = '';
      if (rawHref.includes('uddg=')) {
        try {
          const parsed = new URL('https:' + (rawHref.startsWith('//') ? rawHref : '//' + rawHref));
          const uddg = parsed.searchParams.get('uddg');
          if (uddg) {
            destinationUrl = decodeURIComponent(uddg);
          }
        } catch {
          destinationUrl = rawHref;
        }
      } else if (rawHref.startsWith('http')) {
        destinationUrl = rawHref;
      }

      if (
        destinationUrl &&
        !destinationUrl.includes('duckduckgo.com') &&
        !seenUrls.has(destinationUrl)
      ) {
        seenUrls.add(destinationUrl);
        const title = titleEl.text().trim();
        const description = snippetEl.text().trim() || title;
        const domain = extractDomain(destinationUrl);

        if (domain && !['facebook.com', 'twitter.com', 'instagram.com', 'youtube.com'].includes(domain)) {
          results.push({
            url: destinationUrl,
            domain,
            title: title || `${domain} - Industry Article`,
            description,
          });
        }
      }
    });

    if (results.length > 0) {
      logger.info(`[Free Search] Successfully found ${results.length} real live search results for "${query}"`);
      return results;
    }
  } catch (err: any) {
    logger.warn(`[Free Search] Live HTML scraping encountered an issue: ${err.message}. Activating secondary engine.`);
  }

  // Secondary Fallback: Query DuckDuckGo Lite endpoint
  try {
    const liteResponse = await axios.post(
      'https://lite.duckduckgo.com/lite/',
      new URLSearchParams({ q: query }).toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        },
        timeout: 10000,
      }
    );

    const $lite = cheerio.load(liteResponse.data);
    $lite('a.result-link').each((_i, el) => {
      if (results.length >= count) return;
      const rawHref = $lite(el).attr('href') || '';
      let destinationUrl = '';
      if (rawHref.includes('uddg=')) {
        try {
          const parsed = new URL('https:' + (rawHref.startsWith('//') ? rawHref : '//' + rawHref));
          const uddg = parsed.searchParams.get('uddg');
          if (uddg) destinationUrl = decodeURIComponent(uddg);
        } catch {
          destinationUrl = rawHref;
        }
      } else if (rawHref.startsWith('http')) {
        destinationUrl = rawHref;
      }

      if (destinationUrl && !seenUrls.has(destinationUrl)) {
        seenUrls.add(destinationUrl);
        const domain = extractDomain(destinationUrl);
        const title = $lite(el).text().trim();
        results.push({
          url: destinationUrl,
          domain,
          title,
          description: title,
        });
      }
    });

    if (results.length > 0) {
      logger.info(`[Free Search] Lite engine returned ${results.length} real search results.`);
      return results;
    }
  } catch (err: any) {
    logger.warn(`[Free Search] Secondary search also failed: ${err.message}.`);
  }

  return results;
}
