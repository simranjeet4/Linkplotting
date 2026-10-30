import { prisma } from '../../config/prisma';
import { safeFetchHtml } from '../../utils/httpFetcher';
import { getOpenAIClient } from './openai.service';
import { logger } from '../../utils/logger';

export interface WebsiteAnalysisResult {
  businessSummary: string;
  industryCategory: string;
  targetAudience: string[];
  keywords: string[];
  contentTopics: string[];
  competitorSearchTerms: string[];
  linkableAssets: string[];
}

export async function analyzeWebsite(
  clientId: string,
  organizationId: string
): Promise<WebsiteAnalysisResult> {
  const client = await prisma.client.findFirst({
    where: { id: clientId, organizationId },
  });

  if (!client) {
    throw new Error('Client not found');
  }

  let pageText = '';
  try {
    const fetchRes = await safeFetchHtml(client.websiteUrl);
    // Strip tags and excessive whitespace for AI context
    pageText = fetchRes.html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 8000);
  } catch (fetchErr: any) {
    logger.warn(`Could not fetch HTML for ${client.websiteUrl}: ${fetchErr.message}`);
    pageText = `Website Name: ${client.name}. Industry: ${client.industry || 'General'}`;
  }

  const openai = await getOpenAIClient(organizationId);

  let analysis: WebsiteAnalysisResult;

  if (openai) {
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are an expert SEO and digital marketing strategist. Analyze the given website content and return a valid JSON object matching this schema:
{
  "businessSummary": "Concise 2-3 sentence overview of what the company does",
  "industryCategory": "Primary industry/niche",
  "targetAudience": ["Audience 1", "Audience 2"],
  "keywords": ["keyword 1", "keyword 2", "keyword 3", "keyword 4", "keyword 5"],
  "contentTopics": ["topic 1", "topic 2", "topic 3"],
  "competitorSearchTerms": ["search term 1", "search term 2"],
  "linkableAssets": ["asset type 1", "asset type 2"]
}
Only output pure JSON.`,
          },
          {
            role: 'user',
            content: `Client Name: ${client.name}\nWebsite URL: ${client.websiteUrl}\nExtracted Content:\n${pageText}`,
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      });

      const rawResponse = completion.choices[0]?.message?.content || '{}';
      analysis = JSON.parse(rawResponse);
    } catch (aiErr: any) {
      logger.error(`OpenAI analysis error for client ${clientId}: ${aiErr.message}`);
      analysis = buildFallbackAnalysis(client);
    }
  } else {
    analysis = buildFallbackAnalysis(client);
  }

  // Persist analysis in database
  await prisma.client.update({
    where: { id: clientId },
    data: {
      aiAnalysis: analysis as any,
      industry: analysis.industryCategory || client.industry,
    },
  });

  return analysis;
}

function buildFallbackAnalysis(client: { name: string; industry?: string | null; websiteUrl: string }): WebsiteAnalysisResult {
  const ind = client.industry || 'Technology & Digital Services';
  return {
    businessSummary: `${client.name} provides products and services in the ${ind} space.`,
    industryCategory: ind,
    targetAudience: ['Industry Professionals', 'B2B Buyers', 'Consumers in ' + ind],
    keywords: [
      `${client.name.toLowerCase()} software`,
      `${ind.toLowerCase()} tools`,
      `best ${ind.toLowerCase()} solutions`,
      'online services',
    ],
    contentTopics: [
      `Trends in ${ind}`,
      'Industry Guides & Tutorials',
      'Case Studies and Customer Stories',
    ],
    competitorSearchTerms: [
      `best ${ind.toLowerCase()} competitors`,
      `top ${ind.toLowerCase()} alternatives`,
    ],
    linkableAssets: [
      'Comprehensive Industry Guide',
      'Data Research & Benchmark Report',
      'Free Tool or Calculator',
    ],
  };
}