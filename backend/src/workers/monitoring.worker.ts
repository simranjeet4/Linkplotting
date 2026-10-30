import { Worker, Job } from 'bullmq';
import { prisma } from '../config/prisma';
import { config } from '../config';
import { safeFetchHtml } from '../utils/httpFetcher';
import { logger } from '../utils/logger';
import { BacklinkStatus } from '@prisma/client';

export async function verifyAcquiredBacklink(backlinkId: string): Promise<void> {
  const backlink = await prisma.acquiredBacklink.findUnique({
    where: { id: backlinkId },
    include: { client: true },
  });

  if (!backlink) {
    logger.warn(`Acquired backlink ${backlinkId} not found for verification.`);
    return;
  }

  let backlinkStatus: BacklinkStatus = BacklinkStatus.LOST;
  let httpStatus = 0;
  let foundAnchorText: string | null = null;
  let isFollow = false;
  let linkFound = false;
  let pageAccessible = false;
  let errorMessage: string | null = null;

  try {
    const fetchRes = await safeFetchHtml(backlink.sourceUrl);
    httpStatus = fetchRes.statusCode;
    pageAccessible = fetchRes.statusCode >= 200 && fetchRes.statusCode < 400;

    if (pageAccessible) {
      const html = fetchRes.html;

      // Extract all anchor tags
      const linkRegex = /<a\s+(?:[^>]*?\s+)?href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gis;
      let match: RegExpExecArray | null;

      const targetUrlLower = backlink.targetUrl.toLowerCase().trim();
      const targetObj = new URL(backlink.targetUrl);
      const targetHost = targetObj.hostname.toLowerCase().replace(/^www\./, '');
      const targetPath = targetObj.pathname.toLowerCase();

      while ((match = linkRegex.exec(html)) !== null) {
        const href = (match[1] || '').trim();
        const rawContent = match[2] || '';
        const entireTag = match[0];

        // Check if href matches targetUrl exactly or host + pathname
        let matchesTarget = false;
        if (href.toLowerCase() === targetUrlLower) {
          matchesTarget = true;
        } else {
          try {
            const parsedHref = new URL(href, backlink.sourceUrl);
            const hrefHost = parsedHref.hostname.toLowerCase().replace(/^www\./, '');
            if (hrefHost === targetHost && parsedHref.pathname.toLowerCase() === targetPath) {
              matchesTarget = true;
            }
          } catch {
            // Relative or malformed URL
          }
        }

        if (matchesTarget) {
          linkFound = true;
          foundAnchorText = rawContent.replace(/<[^>]+>/g, '').trim();

          const relMatch = entireTag.match(/rel=["']([^"']+)["']/i);
          const foundRel = relMatch ? relMatch[1].toLowerCase() : '';

          if (foundRel.includes('nofollow') || foundRel.includes('sponsored')) {
            isFollow = false;
            backlinkStatus = BacklinkStatus.LIVE;
          } else {
            isFollow = true;
            backlinkStatus = BacklinkStatus.LIVE;
          }

          break;
        }
      }

      if (!linkFound) {
        backlinkStatus = BacklinkStatus.LOST;
        errorMessage = 'Page accessible but link to target URL was not found in HTML.';
      }
    } else {
      backlinkStatus = BacklinkStatus.UNABLE_TO_VERIFY;
      errorMessage = `Page returned non-200 HTTP status code: ${fetchRes.statusCode}`;
    }

    // Save verification log
    await prisma.backlinkVerification.create({
      data: {
        backlinkId: backlink.id,
        status: backlinkStatus,
        httpStatus,
        linkFound,
        anchorText: foundAnchorText,
        isFollow,
        pageAccessible,
        errorMessage,
        checkedAt: new Date(),
      },
    });

    // Notify if status changed to LOST
    const previousStatus = backlink.status;
    if (backlinkStatus === BacklinkStatus.LOST && previousStatus === BacklinkStatus.LIVE) {
      await prisma.notification.create({
        data: {
          organizationId: backlink.client.organizationId,
          title: 'Backlink Lost Alert',
          message: `Backlink from ${backlink.sourceUrl} for client "${backlink.client.name}" is no longer detected.`,
          type: 'warning',
        },
      });
    }

    // Update backlink entity
    const now = new Date();
    await prisma.acquiredBacklink.update({
      where: { id: backlink.id },
      data: {
        status: backlinkStatus,
        lastCheckedAt: now,
        anchorText: foundAnchorText || backlink.anchorText,
        isFollow,
        firstVerifiedAt: backlink.firstVerifiedAt || (linkFound ? now : null),
        lastLiveAt: linkFound ? now : backlink.lastLiveAt,
        lostAt: backlinkStatus === BacklinkStatus.LOST ? now : backlink.lostAt,
      },
    });

    logger.info(`Verified backlink ${backlinkId}: ${backlinkStatus}`);
  } catch (err: any) {
    logger.error(`Error verifying backlink ${backlinkId}: ${err.message}`);

    await prisma.backlinkVerification.create({
      data: {
        backlinkId: backlink.id,
        status: BacklinkStatus.UNABLE_TO_VERIFY,
        httpStatus: 0,
        linkFound: false,
        pageAccessible: false,
        errorMessage: err.message,
        checkedAt: new Date(),
      },
    });
  }
}

export async function runScheduledMonitoring(): Promise<void> {
  logger.info('Running scheduled backlink monitoring cycle...');
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000); // Backlinks not verified in last 24h

  const backlinksToVerify = await prisma.acquiredBacklink.findMany({
    where: {
      OR: [
        { lastCheckedAt: null },
        { lastCheckedAt: { lt: cutoff } },
      ],
    },
    take: 50,
  });

  for (const bl of backlinksToVerify) {
    await verifyAcquiredBacklink(bl.id);
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

export const monitoringWorker = new Worker(
  'monitoring-queue',
  async (job: Job) => {
    const { backlinkId } = job.data;
    if (backlinkId) {
      await verifyAcquiredBacklink(backlinkId);
    } else {
      await runScheduledMonitoring();
    }
  },
  {
    connection: { url: config.REDIS_URL },
    concurrency: 3,
  }
);
