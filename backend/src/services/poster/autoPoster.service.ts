import { BacklinkStatus } from '@prisma/client';
import { dbStore } from '../store.service';
import { prisma, isPrismaOnline } from '../../config/prisma';
import { logger } from '../../utils/logger';
import {
  generateBacklinkArticle,
  publishToRealPlatform,
  resolveRealPublisherKey,
} from './publishers.service';
import { checkLiveBacklinkOnPage } from '../monitoring/verifier.service';

export interface AutoPostRequest {
  clientId: string;
  organizationId: string;
  opportunityId?: string;
  postingType: 'directory_citation' | 'guest_article' | 'profile_listing';
  targetDomain?: string;
  targetUrl?: string;
  preferredAnchorText?: string;
  publisherCredentials?: Record<string, string>;
}

export interface AutoPostResult {
  success: boolean;
  mode: 'LIVE_API' | 'MANUAL_DIRECTORY_DRAFT';
  backlinkId: string;
  sourceUrl: string;
  sourceDomain: string;
  targetUrl: string;
  anchorText: string;
  rel: 'dofollow' | 'nofollow';
  status: string;
  httpStatus: number;
  linkVerified: boolean;
  domainRating: number;
  publishedArticle?: {
    title: string;
    wordCount: number;
    summary: string;
  };
  submittedProfile?: {
    businessName: string;
    category: string;
    city: string;
    listingUrl: string;
  };
  message: string;
}

const MANUAL_DIRECTORIES = [
  { domain: 'tradeindia.com', name: 'TradeIndia B2B Portal', da: 84, rel: 'dofollow' as const },
  { domain: 'indiamart.com', name: 'IndiaMART Marketplace', da: 86, rel: 'dofollow' as const },
  { domain: 'crunchbase.com', name: 'Crunchbase Company Directory', da: 91, rel: 'nofollow' as const },
  { domain: 'hotfrog.com', name: 'Hotfrog Global Directory', da: 74, rel: 'dofollow' as const },
  { domain: 'brownbook.net', name: 'BrownBook Global Business Index', da: 77, rel: 'dofollow' as const },
  { domain: 'europages.com', name: 'Europages B2B Directory', da: 80, rel: 'dofollow' as const },
  { domain: 'thomasnet.com', name: 'ThomasNet Industrial Network', da: 83, rel: 'dofollow' as const },
];

const API_PUBLISHERS_META: Record<string, { domain: string; da: number }> = {
  telegraph: { domain: 'telegra.ph', da: 82 },
  wordpress: { domain: 'wordpress.org', da: 75 },
  devto: { domain: 'dev.to', da: 90 },
  hashnode: { domain: 'hashnode.dev', da: 85 },
};

export class AutoPosterService {
  /**
   * Executes real API publishing (Telegraph, WordPress, Dev.to, Hashnode)
   * or creates a trackable manual directory submission draft.
   */
  public async autoPostBacklink(req: AutoPostRequest): Promise<AutoPostResult> {
    let client = dbStore.getClientById(req.organizationId, req.clientId);
    if (!client && isPrismaOnline) {
      try {
        const prismaClient = await prisma.client.findFirst({
          where: { id: req.clientId, organizationId: req.organizationId },
          include: { keywords: true, targetUrls: true },
        });
        if (prismaClient) {
          client = prismaClient as any;
          dbStore.addClient(client);
        }
      } catch (err: any) {
        logger.warn(`[AutoPoster] Prisma client lookup failed: ${err.message}`);
      }
    }
    if (!client && isPrismaOnline) {
      try {
        const anyClient = await prisma.client.findUnique({
          where: { id: req.clientId },
          include: { keywords: true, targetUrls: true },
        });
        if (anyClient) {
          client = anyClient as any;
          dbStore.addClient(client);
        }
      } catch {}
    }
    if (!client) {
      throw new Error(`Client ${req.clientId} not found in this organization.`);
    }

    const clientName = client.name || 'Enterprise Client';
    const industry = client.industry || 'Technology & Services';
    const clientWebsite = client.websiteUrl || 'https://client.com';

    const targetUrl =
      req.targetUrl ||
      (client.targetUrls && client.targetUrls.length > 0 ? client.targetUrls[0].url : clientWebsite);

    const primaryKeywords = (client.keywords || [])
      .map((k: any) => (typeof k === 'string' ? k : k.keyword))
      .filter(Boolean);

    const anchorText =
      req.preferredAnchorText ||
      (primaryKeywords.length > 0 ? primaryKeywords[0] : `${clientName} official portal`);

    const draft = await generateBacklinkArticle({
      organizationId: req.organizationId,
      clientName,
      industry,
      targetUrl,
      anchorText,
      keywords: primaryKeywords,
    });

    const realPublisher = resolveRealPublisherKey(req.targetDomain);

    let sourceUrl = '';
    let cleanDomain = '';
    let rel: 'dofollow' | 'nofollow' = 'dofollow';
    let domainRating = 75;
    let prismaStatus: BacklinkStatus = BacklinkStatus.PENDING_VERIFICATION;
    let uiStatus = 'PENDING_VERIFICATION';
    let httpStatus = 0;
    let linkVerified = false;
    let mode: 'LIVE_API' | 'MANUAL_DIRECTORY_DRAFT' = 'LIVE_API';
    let message = '';

    if (realPublisher) {
      // REAL LIVE API PUBLISHING
      const pubRes = await publishToRealPlatform({
        provider: realPublisher,
        organizationId: req.organizationId,
        clientName,
        targetUrl,
        draft,
        overrideCreds: req.publisherCredentials,
      });

      sourceUrl = pubRes.publishedUrl;
      cleanDomain = pubRes.publishedDomain;
      rel = pubRes.rel;
      domainRating = API_PUBLISHERS_META[realPublisher]?.da || 80;

      // Immediately verify the newly published live URL over HTTP
      const verification = await checkLiveBacklinkOnPage(sourceUrl, targetUrl);
      httpStatus = verification.httpStatus;
      linkVerified = verification.linkFound;

      if (verification.pageAccessible && verification.linkFound) {
        rel = verification.isFollow ? 'dofollow' : 'nofollow';
        prismaStatus = BacklinkStatus.LIVE;
        uiStatus = 'LIVE';
        message = `Live backlink published on ${cleanDomain} and verified HTTP ${httpStatus} (${rel}) at ${sourceUrl}`;
      } else {
        // Published via API, mark LIVE if page accessible or PENDING_VERIFICATION if propagation delayed
        prismaStatus = verification.pageAccessible ? BacklinkStatus.LIVE : BacklinkStatus.PENDING_VERIFICATION;
        uiStatus = prismaStatus;
        message = `Article published at ${sourceUrl} (verification status: ${verification.errorMessage || `HTTP ${httpStatus}`}).`;
      }
    } else {
      // MANUAL DIRECTORY SUBMISSION DRAFT (does not falsely claim live publication)
      mode = 'MANUAL_DIRECTORY_DRAFT';
      const selectedPlatform =
        MANUAL_DIRECTORIES.find((d) => d.domain === req.targetDomain) || MANUAL_DIRECTORIES[0];
      cleanDomain = (req.targetDomain || selectedPlatform.domain)
        .replace(/^(?:https?:\/\/)?(?:www\.)?/i, '')
        .split('/')[0];
      const slug = clientName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
      sourceUrl = `https://www.${cleanDomain}/company/${slug}`;
      domainRating = selectedPlatform.da || 75;
      rel = selectedPlatform.rel || 'dofollow';
      prismaStatus = BacklinkStatus.PENDING_VERIFICATION;
      uiStatus = 'PENDING_VERIFICATION';
      httpStatus = 0;
      linkVerified = false;
      message = `Created pending submission draft for ${cleanDomain}. External B2B directories require account login/submission before verification can mark it LIVE.`;
    }

    let backlinkId = `bl-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    // Save to PostgreSQL if online
    if (isPrismaOnline) {
      try {
        const created = await prisma.acquiredBacklink.create({
          data: {
            clientId: client.id,
            opportunityId: req.opportunityId || undefined,
            sourceUrl,
            sourceDomain: cleanDomain,
            targetUrl,
            anchorText,
            isFollow: rel === 'dofollow',
            isSponsored: false,
            isUgc: false,
            status: prismaStatus,
            notes: `${mode === 'LIVE_API' ? 'Published via live API' : 'Manual directory submission draft'} | ${draft.title}`,
            firstVerifiedAt: linkVerified ? new Date() : undefined,
            lastCheckedAt: mode === 'LIVE_API' ? new Date() : undefined,
            lastLiveAt: linkVerified ? new Date() : undefined,
          },
        });
        backlinkId = created.id;
      } catch (e: any) {
        logger.warn(`[AutoPoster] Prisma backlink insert skipped: ${e.message}`);
      }
    }

    const backlinkEntity = {
      id: backlinkId,
      clientId: client.id,
      organizationId: req.organizationId,
      sourceUrl,
      sourceDomain: cleanDomain,
      targetUrl,
      anchorText,
      isFollow: rel === 'dofollow',
      rel,
      status: uiStatus,
      healthStatus: linkVerified ? 'HEALTHY' : 'PENDING',
      domainRating,
      httpStatus,
      firstSeen: new Date().toISOString(),
      lastVerified: linkVerified ? new Date().toISOString() : undefined,
      discoverySource: mode === 'LIVE_API' ? 'AI_API_PUBLISHER' : 'MANUAL_DRAFT',
      client: {
        id: client.id,
        name: client.name,
      },
    };

    dbStore.addBacklink(backlinkEntity);

    if (req.opportunityId) {
      dbStore.updateOpportunity(req.opportunityId, {
        status: mode === 'LIVE_API' ? 'BACKLINK_ACQUIRED' : 'IN_OUTREACH',
        acquiredBacklinkId: backlinkId,
        updatedAt: new Date().toISOString(),
      });
      if (isPrismaOnline) {
        try {
          await prisma.backlinkOpportunity.update({
            where: { id: req.opportunityId },
            data: { status: mode === 'LIVE_API' ? 'BACKLINK_ACQUIRED' : 'IN_OUTREACH' },
          });
        } catch (e: any) {
          logger.warn(`[AutoPoster] Prisma opportunity status update skipped: ${e.message}`);
        }
      }
    }

    logger.info(`[AutoPoster] ${mode} complete for ${clientName} -> ${sourceUrl} (${uiStatus})`);

    return {
      success: true,
      mode,
      backlinkId,
      sourceUrl,
      sourceDomain: cleanDomain,
      targetUrl,
      anchorText,
      rel,
      status: uiStatus,
      httpStatus,
      linkVerified,
      domainRating,
      publishedArticle: {
        title: draft.title,
        wordCount: draft.wordCount,
        summary: draft.summary,
      },
      submittedProfile: {
        businessName: clientName,
        category: industry,
        city: client.country || 'Global HQ',
        listingUrl: sourceUrl,
      },
      message,
    };
  }
}

export const autoPosterService = new AutoPosterService();
