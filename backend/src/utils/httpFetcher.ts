import axios, { AxiosResponse } from 'axios';
import { isSafeUrl, extractDomain } from './validators';
import { logger } from './logger';

export interface HttpResponse {
  html: string;
  statusCode: number;
  finalUrl: string;
  contentType: string;
}

// In-memory rate limiting map: domain -> last request timestamp (ms)
const domainLastRequest = new Map<string, number>();

// In-memory robots.txt cache: domain -> set of disallowed path prefixes
const robotsCache = new Map<string, { fetchedAt: number; disallowed: string[] }>();

async function enforceRateLimit(domain: string, minIntervalMs = 1000): Promise<void> {
  const lastTime = domainLastRequest.get(domain) || 0;
  const now = Date.now();
  const timeSinceLast = now - lastTime;
  if (timeSinceLast < minIntervalMs) {
    const waitTime = minIntervalMs - timeSinceLast;
    await new Promise((resolve) => setTimeout(resolve, waitTime));
  }
  domainLastRequest.set(domain, Date.now());
}

async function isAllowedByRobots(urlString: string): Promise<boolean> {
  try {
    const url = new URL(urlString);
    const domain = url.hostname.toLowerCase();
    const now = Date.now();
    const cacheEntry = robotsCache.get(domain);

    // Cache robots.txt for 1 hour
    if (cacheEntry && now - cacheEntry.fetchedAt < 3600000) {
      return !cacheEntry.disallowed.some((prefix) => url.pathname.startsWith(prefix));
    }

    const robotsUrl = `${url.protocol}//${url.host}/robots.txt`;
    if (!isSafeUrl(robotsUrl)) return false;

    const res = await axios.get(robotsUrl, {
      timeout: 5000,
      validateStatus: () => true,
      headers: { 'User-Agent': 'LinkPlottingBot/1.0' },
    });

    const disallowed: string[] = [];
    if (res.status === 200 && typeof res.data === 'string') {
      const lines = res.data.split('\n');
      let appliesToUs = false;
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (/^user-agent:\s*\*/i.test(line) || /^user-agent:\s*linkplottingbot/i.test(line)) {
          appliesToUs = true;
        } else if (/^user-agent:/i.test(line)) {
          appliesToUs = false;
        } else if (appliesToUs && /^disallow:\s*/i.test(line)) {
          const path = line.replace(/^disallow:\s*/i, '').trim();
          if (path) disallowed.push(path);
        }
      }
    }

    robotsCache.set(domain, { fetchedAt: now, disallowed });
    return !disallowed.some((prefix) => url.pathname.startsWith(prefix));
  } catch (error) {
    // If robots.txt cannot be fetched or parsed, assume allowed by default
    return true;
  }
}

export async function safeFetchHtml(targetUrl: string): Promise<HttpResponse> {
  if (!isSafeUrl(targetUrl)) {
    throw new Error(`Unsafe or invalid target URL: ${targetUrl}`);
  }

  const domain = extractDomain(targetUrl);
  await enforceRateLimit(domain);

  const allowed = await isAllowedByRobots(targetUrl);
  if (!allowed) {
    throw new Error(`Crawling disallowed by robots.txt for URL: ${targetUrl}`);
  }

  try {
    const response: AxiosResponse = await axios.get(targetUrl, {
      timeout: 15000,
      maxRedirects: 3,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; LinkPlottingBot/1.0; +https://linkplotting.softdeviser.com/bot)',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      responseType: 'text',
      validateStatus: () => true,
    });

    const contentType = String(response.headers['content-type'] || '');
    const finalUrl = response.request?.res?.responseUrl || targetUrl;

    if (!isSafeUrl(finalUrl)) {
      throw new Error(`Redirected to an unsafe URL: ${finalUrl}`);
    }

    const htmlContent = typeof response.data === 'string' ? response.data : String(response.data || '');

    return {
      html: htmlContent,
      statusCode: response.status,
      finalUrl,
      contentType,
    };
  } catch (err: any) {
    logger.warn(`Safe fetch failed for URL ${targetUrl}: ${err.message}`);
    throw err;
  }
}