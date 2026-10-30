import { Worker, Job } from 'bullmq';
import { prisma } from '../config/prisma';
import { config } from '../config';
import { logger } from '../utils/logger';
import { generateSearchQueries } from '../services/ai/queryGenerator.service';
import { executeSearch } from '../services/search/searchProvider.service';
import { scoreOpportunity } from '../services/ai/opportunityScorer.service';
import { extractDomain } from '../utils/validators';
import { JobStatus, OpportunityStatus, OpportunityType } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

export async function processDiscoveryCampaign(campaignId: string): Promise<void> {
  logger.info(`Starting discovery campaign process for: ${campaignId}`);

  const campaign = await prisma.discoveryCampaign.findUnique({
    where: { id: campaignId },
    include: {
      client: {
        include: {
          keywords: true,
          targetUrls: true,
          competitors: true,
          excludedDomains: true,
        },
      },
      queries: true,
    },
  });

  if (!campaign || !campaign.client) {
    logger.error(`Discovery campaign ${campaignId} or its client not found`);
    return;
  }

  const client = campaign.client;
  const organizationId = client.organizationId;

  const jobRecord = await prisma.discoveryJob.create({
    data: {
      campaignId,
      jobId: uuidv4(),
      status: JobStatus.RUNNING,
      startedAt: new Date(),
    },
  });

  await prisma.discoveryCampaign.update({
    where: { id: campaignId },
    data: { status: JobStatus.RUNNING, lastRunAt: new Date(), startedAt: new Date() },
  });

  let totalFound = 0;
  let totalProcessed = 0;

  try {
    const clientDomain = extractDomain(client.websiteUrl);

    // Build set of excluded domains
    const excludedDomainSet = new Set<string>();
    if (clientDomain) excludedDomainSet.add(clientDomain.toLowerCase());

    for (const ed of client.excludedDomains) {
      if (ed.domain) excludedDomainSet.add(ed.domain.toLowerCase());
    }

    // Prepare keywords
    const keywordsList = client.keywords.map((k: { keyword: string }) => k.keyword);

    // If campaign has no queries yet, generate them
    let queries = campaign.queries;
    if (queries.length === 0) {
      const generated = await generateSearchQueries(
        {
          name: client.name,
          websiteUrl: client.websiteUrl,
          industry: client.industry || undefined,
          country: client.country || undefined,
        },
        keywordsList,
        [
          OpportunityType.GUEST_POST,
          OpportunityType.RESOURCE_PAGE,
          OpportunityType.BROKEN_LINK,
          OpportunityType.UNLINKED_MENTION,
          OpportunityType.EDITORIAL,
        ]
      );

      for (const item of generated) {
        const createdQuery = await prisma.discoveryQuery.create({
          data: {
            campaignId,
            queryText: item.query,
            category: item.category,
            keyword: item.keyword,
            status: 'pending',
          },
        });
        queries.push(createdQuery);
      }
    }

    // Process each query
    for (const q of queries) {
      await prisma.discoveryQuery.update({
        where: { id: q.id },
        data: { status: 'running' },
      });

      const searchResults = await executeSearch(organizationId, q.queryText, 10);
      let queryResultCount = 0;

      for (const res of searchResults) {
        const domain = (res.domain || extractDomain(res.url)).toLowerCase();

        // Exclusion check
        if (excludedDomainSet.has(domain)) {
          continue;
        }

        // Check if URL already exists for this client
        const existing = await prisma.backlinkOpportunity.findFirst({
          where: {
            clientId: client.id,
            websiteUrl: res.url,
          },
        });

        if (existing) {
          continue;
        }

        totalFound++;

        // AI scoring
        const scored = await scoreOpportunity(
          {
            domain: res.domain || extractDomain(res.url),
            url: res.url,
            title: res.title,
            snippet: res.description,
            type: q.category,
          },
          {
            name: client.name,
            websiteUrl: client.websiteUrl,
            industry: client.industry || undefined,
            keywords: keywordsList,
          },
          organizationId
        );

        let priority = 'medium';
        if (scored.score >= 80) priority = 'high';
        else if (scored.score < 40) priority = 'low';

        const opp = await prisma.backlinkOpportunity.create({
          data: {
            clientId: client.id,
            queryId: q.id,
            domain: res.domain || extractDomain(res.url),
            websiteUrl: res.url,
            pageTitle: res.title,
            metaDescription: res.description,
            opportunityType: q.category,
            status: OpportunityStatus.PENDING_REVIEW,
            priority,
            confidenceScore: scored.score,
            aiScoreBreakdown: scored.breakdown as any,
            aiExplanation: scored.breakdown?.explanation || 'AI evaluated opportunity based on domain authority, industry relevance, and content context.',
            relevantKeyword: q.keyword,
            sourceQuery: q.queryText,
          },
        });

        // Save evidence
        await prisma.opportunityEvidence.create({
          data: {
            opportunityId: opp.id,
            evidenceType: 'search_result',
            content: res.description || res.title || 'Discovered via search operator',
            sourceUrl: res.url,
          },
        });

        totalProcessed++;
        queryResultCount++;
      }

      await prisma.discoveryQuery.update({
        where: { id: q.id },
        data: {
          status: 'completed',
          resultsCount: queryResultCount,
          executedAt: new Date(),
        },
      });

      // Polite delay between search queries
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    await prisma.discoveryJob.update({
      where: { id: jobRecord.id },
      data: {
        status: JobStatus.COMPLETED,
        completedAt: new Date(),
        progress: 100,
        log: `Processed ${totalProcessed} opportunities from ${totalFound} search results.`,
      },
    });

    await prisma.discoveryCampaign.update({
      where: { id: campaignId },
      data: {
        status: JobStatus.COMPLETED,
        completedAt: new Date(),
        totalResults: totalFound,
        newOpportunities: totalProcessed,
      },
    });

    // Send notification
    await prisma.notification.create({
      data: {
        organizationId,
        title: 'Discovery Campaign Finished',
        message: `Campaign "${campaign.name}" for client "${client.name}" completed. Discovered ${totalProcessed} new backlink opportunities.`,
        type: 'success',
      },
    });

    logger.info(`Discovery campaign ${campaignId} completed. Processed: ${totalProcessed}`);
  } catch (err: any) {
    logger.error(`Discovery campaign ${campaignId} failed: ${err.message}`, err);

    await prisma.discoveryJob.update({
      where: { id: jobRecord.id },
      data: {
        status: JobStatus.FAILED,
        failedAt: new Date(),
        errorMessage: err.message,
      },
    });

    await prisma.discoveryCampaign.update({
      where: { id: campaignId },
      data: {
        status: JobStatus.FAILED,
        errorMessage: err.message,
      },
    });
  }
}

export const discoveryWorker = new Worker(
  'discovery-queue',
  async (job: Job) => {
    const { campaignId } = job.data;
    if (campaignId) {
      await processDiscoveryCampaign(campaignId);
    }
  },
  {
    connection: { url: config.REDIS_URL },
    concurrency: 2,
  }
);
