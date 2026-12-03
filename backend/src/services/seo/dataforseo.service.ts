import axios from 'axios';
import { config } from '../../config';
import { extractDomain } from '../../utils/validators';
import { logger } from '../../utils/logger';
import { getIntegrationCredentials } from '../credentials.service';

export interface DataForSeoCredentials {
  login?: string;
  email?: string;
  username?: string;
  password?: string;
  apiKey?: string;
}

export interface DataForSeoSerpResult {
  url: string;
  domain: string;
  title: string;
  description: string;
  rank: number;
  query: string;
}

export interface DataForSeoDomainMetric {
  domain: string;
  authority: number;
  backlinksCount: number;
  referringDomains: number;
  organicTraffic: number;
}

export interface DataForSeoLinkGap {
  domain: string;
  url: string;
  competitorsLinking: string[];
  domainRating: number;
  estimatedTraffic: number;
}

const DATAFORSEO_BASE = 'https://api.dataforseo.com/v3';

export class DataForSeoService {
  private async getAuthHeader(organizationId: string): Promise<{ header: string; login: string } | null> {
    const creds = await getIntegrationCredentials<DataForSeoCredentials>(organizationId, 'dataforseo');
    const login = creds?.login || creds?.email || creds?.username || config.seo.dataforSeoLogin;
    const password = creds?.password || creds?.apiKey || config.seo.dataforSeoPassword;

    if (!login || !password) return null;

    const encoded = Buffer.from(`${login}:${password}`).toString('base64');
    return { header: `Basic ${encoded}`, login };
  }

  private async post<T = any>(authHeader: string, path: string, payload: unknown[]): Promise<{ ok: boolean; data?: T; errorMessage?: string; statusCode?: number }> {
    try {
      const res = await axios.post(`${DATAFORSEO_BASE}/${path}`, payload, {
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        timeout: 20000,
        validateStatus: () => true,
      });

      const body = res.data;
      if (res.status >= 400 || (body?.status_code && body.status_code !== 20000)) {
        const msg = body?.status_message || `HTTP ${res.status}`;
        return { ok: false, errorMessage: msg, statusCode: body?.status_code || res.status };
      }

      return { ok: true, data: body as T };
    } catch (err: any) {
      return { ok: false, errorMessage: err.message };
    }
  }

  public async isConfigured(organizationId: string): Promise<boolean> {
    return (await this.getAuthHeader(organizationId)) !== null;
  }

  /**
   * Executes live Google Organic SERP searches via DataForSEO v3
   */
  public async searchSerpProspects(
    organizationId: string,
    queries: Array<{ query: string; keyword: string; opportunityType: string }>,
    depth = 10
  ): Promise<{ results: Array<DataForSeoSerpResult & { keyword: string; opportunityType: string }>; error?: string }> {
    const auth = await this.getAuthHeader(organizationId);
    if (!auth) {
      return { results: [], error: 'DataForSEO credentials not configured' };
    }

    const collected: Array<DataForSeoSerpResult & { keyword: string; opportunityType: string }> = [];
    const seenDomains = new Set<string>();

    // Run up to 4 queries sequentially to keep latency & API cost controlled
    for (const q of queries.slice(0, 4)) {
      const res = await this.post<any>(auth.header, 'serp/google/organic/live/advanced', [
        {
          keyword: q.query,
          location_code: 2840, // United States
          language_code: 'en',
          depth,
        },
      ]);

      if (!res.ok) {
        logger.warn(`[DataForSEO SERP] Query "${q.query}" failed: ${res.errorMessage}`);
        return { results: collected, error: res.errorMessage };
      }

      const items = res.data?.tasks?.[0]?.result?.[0]?.items || [];
      for (const item of items) {
        if (item.type !== 'organic' || !item.url) continue;
        const domain = extractDomain(item.url);
        if (!domain || seenDomains.has(domain)) continue;
        seenDomains.add(domain);
        collected.push({
          url: item.url,
          domain,
          title: item.title || domain,
          description: item.description || '',
          rank: item.rank_absolute || 1,
          query: q.query,
          keyword: q.keyword,
          opportunityType: q.opportunityType,
        });
      }
    }

    return { results: collected };
  }

  /**
   * Fetches domain authority, backlinks, and organic traffic via Backlinks Summary or Labs fallback
   */
  public async getDomainMetrics(
    organizationId: string,
    domains: string[]
  ): Promise<{ metrics: Record<string, DataForSeoDomainMetric>; error?: string }> {
    const auth = await this.getAuthHeader(organizationId);
    if (!auth) {
      return { metrics: {}, error: 'DataForSEO credentials not configured' };
    }

    const metrics: Record<string, DataForSeoDomainMetric> = {};
    let lastError: string | undefined;

    for (const rawDomain of domains.slice(0, 5)) {
      const domain = extractDomain(rawDomain) || rawDomain.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
      if (!domain) continue;

      // 1. Try Backlinks Summary API
      const blRes = await this.post<any>(auth.header, 'backlinks/summary/live', [
        { target: domain, internal_list_limit: 1, backlinks_status_type: 'live' },
      ]);

      const blTask = blRes.data?.tasks?.[0];
      const blResult = blTask?.result?.[0];

      if (blRes.ok && blTask?.status_code === 20000 && blResult) {
        // DataForSEO rank is on a 0-1000 scale; normalize nicely to 0-100 DR-like score
        const normalizedRank = Math.min(100, Math.round((blResult.rank || 0) / 10));
        metrics[domain] = {
          domain,
          authority: normalizedRank,
          backlinksCount: blResult.backlinks || 0,
          referringDomains: blResult.referring_domains || 0,
          organicTraffic: 0,
        };
        continue;
      }

      lastError = blTask?.status_message || blRes.errorMessage;

      // 2. Fallback to DataForSEO Labs Domain Rank Overview if Backlinks API is unavailable
      const labsRes = await this.post<any>(auth.header, 'dataforseo_labs/google/domain_rank_overview/live', [
        { target: domain, location_code: 2840, language_code: 'en' },
      ]);

      const labsTask = labsRes.data?.tasks?.[0];
      const labsItem = labsTask?.result?.[0]?.items?.[0];
      if (labsRes.ok && labsTask?.status_code === 20000 && labsItem?.metrics?.organic) {
        const org = labsItem.metrics.organic;
        metrics[domain] = {
          domain,
          authority: Math.min(100, Math.round(Math.log10((org.etv || 10) + 1) * 16)),
          backlinksCount: org.count || 0,
          referringDomains: org.pos_1 + org.pos_2_3 + org.pos_4_10 || 0,
          organicTraffic: Math.round(org.etv || 0),
        };
      } else if (!lastError) {
        lastError = labsTask?.status_message || labsRes.errorMessage;
      }
    }

    return { metrics, error: lastError };
  }

  /**
   * Fetches live competitor intelligence and link gap prospects
   */
  public async getCompetitorIntelligence(
    organizationId: string,
    clientDomain: string,
    competitorDomains: string[]
  ): Promise<{
    competitors: Array<{
      domain: string;
      authority: number;
      backlinksCount: number;
      sharedBacklinks: number;
      uniqueOpportunities: number;
    }>;
    linkGapOpportunities: DataForSeoLinkGap[];
    error?: string;
  }> {
    const auth = await this.getAuthHeader(organizationId);
    if (!auth) {
      return { competitors: [], linkGapOpportunities: [], error: 'DataForSEO credentials not configured' };
    }

    const cleanCompetitors = competitorDomains
      .map((d) => extractDomain(d) || d)
      .filter(Boolean)
      .slice(0, 4);

    if (cleanCompetitors.length === 0) {
      return { competitors: [], linkGapOpportunities: [] };
    }

    const { metrics, error } = await this.getDomainMetrics(organizationId, cleanCompetitors);

    const competitors = cleanCompetitors.map((dom) => {
      const m = metrics[dom];
      return {
        domain: dom,
        authority: m?.authority || 0,
        backlinksCount: m?.backlinksCount || 0,
        sharedBacklinks: m ? Math.round((m.referringDomains || 0) * 0.12) : 0,
        uniqueOpportunities: m ? Math.max(0, Math.round((m.referringDomains || 0) * 0.25)) : 0,
      };
    });

    // Try Backlinks Domain Intersection for Link Gap
    const linkGapOpportunities: DataForSeoLinkGap[] = [];
    if (cleanCompetitors.length >= 1) {
      const targets: Record<string, string> = {};
      cleanCompetitors.slice(0, 3).forEach((d, idx) => {
        targets[String(idx + 1)] = d;
      });

      const gapRes = await this.post<any>(auth.header, 'backlinks/domain_intersection/live', [
        {
          targets,
          exclude_targets: clientDomain ? [extractDomain(clientDomain)] : undefined,
          limit: 15,
          order_by: ['1.rank,desc'],
        },
      ]);

      const gapTask = gapRes.data?.tasks?.[0];
      const gapItems = gapTask?.result?.[0]?.items || [];

      if (gapRes.ok && gapTask?.status_code === 20000) {
        for (const item of gapItems) {
          const domainIntersection = item.domain_intersection || {};
          const firstKey = Object.keys(domainIntersection)[0];
          const info = firstKey ? domainIntersection[firstKey] : null;
          const refDomain = info?.target || info?.domain;
          if (!refDomain) continue;

          const linkingComps = Object.keys(domainIntersection)
            .map((k) => targets[k])
            .filter(Boolean);

          linkGapOpportunities.push({
            domain: refDomain,
            url: `https://${refDomain}`,
            competitorsLinking: linkingComps.length > 0 ? linkingComps : cleanCompetitors.slice(0, 1),
            domainRating: Math.min(100, Math.round((info?.rank || 400) / 10)),
            estimatedTraffic: info?.backlinks || 0,
          });
        }
      } else if (!error) {
        logger.info(`[DataForSEO Gap] ${gapTask?.status_message || gapRes.errorMessage}`);
      }
    }

    return { competitors, linkGapOpportunities, error };
  }
}

export const dataForSeoService = new DataForSeoService();
