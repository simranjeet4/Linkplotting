import { BacklinkStatus } from '@prisma/client';
import { safeFetchHtml } from '../../utils/httpFetcher';

export interface LiveVerificationResult {
  pageAccessible: boolean;
  httpStatus: number;
  linkFound: boolean;
  isFollow: boolean;
  foundAnchorText: string | null;
  status: BacklinkStatus;
  errorMessage: string | null;
}

/**
 * Fetches sourceUrl and inspects <a href> elements to verify whether targetUrl
 * is present and whether the link is dofollow or nofollow/sponsored.
 */
export async function checkLiveBacklinkOnPage(
  sourceUrl: string,
  targetUrl: string
): Promise<LiveVerificationResult> {
  let status: BacklinkStatus = BacklinkStatus.LOST;
  let httpStatus = 0;
  let foundAnchorText: string | null = null;
  let isFollow = false;
  let linkFound = false;
  let pageAccessible = false;
  let errorMessage: string | null = null;

  try {
    const fetchRes = await safeFetchHtml(sourceUrl);
    httpStatus = fetchRes.statusCode;
    pageAccessible = fetchRes.statusCode >= 200 && fetchRes.statusCode < 400;

    if (pageAccessible) {
      const html = fetchRes.html;
      const linkRegex = /<a\s+(?:[^>]*?\s+)?href=(?:["']([^"']+)["']|([^\s>]+))[^>]*>(.*?)<\/a>/gis;
      let match: RegExpExecArray | null;

      const targetUrlLower = targetUrl.toLowerCase().trim().replace(/\/+$/, '');
      const targetObj = new URL(targetUrl);
      const targetHost = targetObj.hostname.toLowerCase().replace(/^www\./, '');
      const targetPath = targetObj.pathname.toLowerCase().replace(/\/+$/, '');

      while ((match = linkRegex.exec(html)) !== null) {
        const href = (match[1] || match[2] || '').trim();
        const rawContent = match[3] || '';
        const entireTag = match[0];

        let matchesTarget = false;
        if (href.toLowerCase().replace(/\/+$/, '') === targetUrlLower) {
          matchesTarget = true;
        } else {
          try {
            const parsedHref = new URL(href, sourceUrl);
            const hrefHost = parsedHref.hostname.toLowerCase().replace(/^www\./, '');
            const hrefPath = parsedHref.pathname.toLowerCase().replace(/\/+$/, '');
            if (hrefHost === targetHost && hrefPath === targetPath) {
              matchesTarget = true;
            }
          } catch {
            // Relative or malformed URL
          }
        }

        if (matchesTarget) {
          linkFound = true;
          foundAnchorText = rawContent.replace(/<[^>]+>/g, '').trim();

          const relMatch = entireTag.match(/rel=(?:["']([^"']+)["']|([^\s>]+))/i);
          const foundRel = (relMatch?.[1] || relMatch?.[2] || '').toLowerCase();
          isFollow = !(foundRel.includes('nofollow') || foundRel.includes('sponsored') || foundRel.includes('ugc'));
          status = BacklinkStatus.LIVE;
          break;
        }
      }

      if (!linkFound) {
        status = BacklinkStatus.LOST;
        errorMessage = 'Target URL link not found in page HTML.';
      }
    } else {
      status = BacklinkStatus.LOST;
      errorMessage = `Source page returned HTTP ${httpStatus}`;
    }
  } catch (err: any) {
    status = BacklinkStatus.UNABLE_TO_VERIFY;
    errorMessage = err.message || 'HTTP fetch failed';
  }

  return {
    pageAccessible,
    httpStatus,
    linkFound,
    isFollow,
    foundAnchorText,
    status,
    errorMessage,
  };
}
