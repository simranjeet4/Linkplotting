import { OpportunityType } from '@prisma/client';
import { getOpenAIClient } from './openai.service';
import { logger } from '../../utils/logger';

export interface ScoreBreakdown {
  industryRelevance: number;      // 0 - 30
  websiteQuality: number;         // 0 - 20
  contentRelevance: number;       // 0 - 20
  placementOpportunity: number;   // 0 - 15
  organicVisibility: number;      // 0 - 10
  spamRisk: number;               // 0 - 5
  totalScore: number;             // 0 - 100
  explanation: string;
}

export interface OpportunityScoreResult {
  score: number;
  breakdown: ScoreBreakdown;
  provisional: boolean;
}

export async function scoreOpportunity(
  opportunity: {
    domain: string;
    url: string;
    title?: string | null;
    snippet?: string | null;
    type: OpportunityType;
  },
  client: {
    name: string;
    websiteUrl: string;
    industry?: string | null;
    keywords?: string[];
  },
  organizationId: string
): Promise<OpportunityScoreResult> {
  const openai = await getOpenAIClient(organizationId);

  if (openai && (opportunity.title || opportunity.snippet)) {
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are an SEO backlink evaluation algorithm. Evaluate the backlink opportunity for the target client.
You MUST output a valid JSON object matching this exact breakdown:
{
  "industryRelevance": <number 0-30>,
  "websiteQuality": <number 0-20>,
  "contentRelevance": <number 0-20>,
  "placementOpportunity": <number 0-15>,
  "organicVisibility": <number 0-10>,
  "spamRisk": <number 0-5 (5 = spotless, 0 = high spam)>,
  "explanation": "<brief rationale in 1-2 sentences>"
}
Ensure each score is an integer within its bounds.`,
          },
          {
            role: 'user',
            content: `Client:
Name: ${client.name}
Website: ${client.websiteUrl}
Industry: ${client.industry || 'General Business'}
Keywords: ${(client.keywords || []).join(', ')}

Opportunity:
Type: ${opportunity.type}
Domain: ${opportunity.domain}
URL: ${opportunity.url}
Title: ${opportunity.title || 'N/A'}
Snippet: ${opportunity.snippet || 'N/A'}`,
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      });

      const parsed = JSON.parse(completion.choices[0]?.message?.content || '{}');
      const ind = Math.min(30, Math.max(0, Math.round(parsed.industryRelevance ?? 18)));
      const wq = Math.min(20, Math.max(0, Math.round(parsed.websiteQuality ?? 14)));
      const cr = Math.min(20, Math.max(0, Math.round(parsed.contentRelevance ?? 14)));
      const po = Math.min(15, Math.max(0, Math.round(parsed.placementOpportunity ?? 10)));
      const ov = Math.min(10, Math.max(0, Math.round(parsed.organicVisibility ?? 7)));
      const sr = Math.min(5, Math.max(0, Math.round(parsed.spamRisk ?? 4)));
      const total = ind + wq + cr + po + ov + sr;

      const breakdown: ScoreBreakdown = {
        industryRelevance: ind,
        websiteQuality: wq,
        contentRelevance: cr,
        placementOpportunity: po,
        organicVisibility: ov,
        spamRisk: sr,
        totalScore: total,
        explanation: parsed.explanation || 'Evaluated via AI backlink scoring model.',
      };

      return {
        score: total,
        breakdown,
        provisional: false,
      };
    } catch (err: any) {
      logger.warn(`AI scoring failed for opportunity ${opportunity.url}: ${err.message}. Falling back to provisional score.`);
    }
  }

  // Heuristic / Provisional Scoring
  return calculateProvisionalScore(opportunity, client);
}

function calculateProvisionalScore(
  opportunity: {
    domain: string;
    url: string;
    title?: string | null;
    snippet?: string | null;
    type: OpportunityType;
  },
  client: {
    name: string;
    industry?: string | null;
    keywords?: string[];
  }
): OpportunityScoreResult {
  let ind = 18;
  let wq = 12;
  let cr = 12;
  let po = 9;
  let ov = 6;
  let sr = 4;

  const text = `${opportunity.title || ''} ${opportunity.snippet || ''} ${opportunity.url}`.toLowerCase();

  // Check keyword matches
  const keywords = client.keywords || [];
  let matchCount = 0;
  for (const kw of keywords) {
    if (text.includes(kw.toLowerCase())) {
      matchCount++;
    }
  }

  if (matchCount > 0) {
    ind = Math.min(30, ind + matchCount * 4);
    cr = Math.min(20, cr + matchCount * 3);
  }

  // Domain authority heuristics (.edu, .org, .gov or high TLD)
  if (opportunity.domain.endsWith('.edu') || opportunity.domain.endsWith('.gov')) {
    wq = 20;
    sr = 5;
  } else if (opportunity.domain.endsWith('.org')) {
    wq = 16;
  }

  // Spam checks
  if (/\b(casino|gambling|viagra|crypto-giveaway|adult)\b/i.test(text)) {
    sr = 1;
    wq = Math.max(0, wq - 10);
  }

  const total = Math.min(100, Math.max(0, ind + wq + cr + po + ov + sr));

  return {
    score: total,
    breakdown: {
      industryRelevance: ind,
      websiteQuality: wq,
      contentRelevance: cr,
      placementOpportunity: po,
      organicVisibility: ov,
      spamRisk: sr,
      totalScore: total,
      explanation: 'Provisional score generated via heuristic evaluation based on domain and snippet matching.',
    },
    provisional: true,
  };
}