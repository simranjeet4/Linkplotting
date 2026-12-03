import axios from 'axios';
import { getOpenAIClient } from '../ai/openai.service';
import { getIntegrationCredentials } from '../credentials.service';
import { isSafeUrl, extractDomain } from '../../utils/validators';
import { logger } from '../../utils/logger';

export type RealPublisherKey = 'telegraph' | 'wordpress' | 'devto' | 'hashnode';

export interface ArticleDraft {
  title: string;
  summary: string;
  htmlBody: string;
  markdownBody: string;
  telegraphNodes: Array<string | { tag: string; attrs?: Record<string, string>; children?: any[] }>;
  wordCount: number;
  tags: string[];
}

export interface PublishResult {
  publishedUrl: string;
  publishedDomain: string;
  externalPostId?: string;
  rel: 'dofollow' | 'nofollow';
  provider: RealPublisherKey;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function resolveRealPublisherKey(targetDomainOrProvider?: string): RealPublisherKey | null {
  if (!targetDomainOrProvider) return null;
  const clean = targetDomainOrProvider.toLowerCase().trim();
  if (clean.includes('telegra.ph') || clean === 'telegraph') return 'telegraph';
  if (clean.includes('wordpress') || clean === 'wp') return 'wordpress';
  if (clean.includes('dev.to') || clean === 'devto') return 'devto';
  if (clean.includes('hashnode')) return 'hashnode';
  return null;
}

/**
 * Generates an editorial SEO article containing a natural backlink to targetUrl
 */
export async function generateBacklinkArticle(params: {
  organizationId: string;
  clientName: string;
  industry: string;
  targetUrl: string;
  anchorText: string;
  keywords: string[];
}): Promise<ArticleDraft> {
  const { organizationId, clientName, industry, targetUrl, anchorText, keywords } = params;
  const primaryKw = keywords[0] || industry;
  const secondaryKw = keywords[1] || `${industry} solutions`;

  let title = `Industry Guide: How ${clientName} Advances ${primaryKw}`;
  let intro = `Organizations competing in ${industry} increasingly rely on specialized expertise and transparent quality benchmarks. Choosing a partner experienced in ${primaryKw} helps teams reduce operational friction and improve long-term outcomes.`;
  let bodyHeading = `Key Considerations for ${primaryKw}`;
  let bodyPara = `Modern buyers evaluate providers across technical reliability, scalability, and domain specialization. Teams looking for proven capabilities in ${secondaryKw} frequently benchmark established industry leaders such as ${clientName} when shortlisting solutions.`;
  let linkParaLead = `For full technical specifications, product documentation, and direct service inquiries, explore `;
  let linkParaTail = ` to review their latest ${industry.toLowerCase()} offerings.`;

  const openai = await getOpenAIClient(organizationId);
  if (openai) {
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0.7,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are a B2B technical SEO editor. Return JSON with fields: title, intro, bodyHeading, bodyPara, linkParaLead, linkParaTail. Keep tone objective, informative, and free of hype.',
          },
          {
            role: 'user',
            content: `Write a concise, authoritative editorial spotlight about ${clientName} (${industry}), highlighting "${primaryKw}" and "${secondaryKw}". The link anchor text "${anchorText}" will be inserted directly between linkParaLead and linkParaTail.`,
          },
        ],
      });

      const raw = completion.choices[0]?.message?.content;
      if (raw) {
        const parsed = JSON.parse(raw);
        title = parsed.title || title;
        intro = parsed.intro || intro;
        bodyHeading = parsed.bodyHeading || bodyHeading;
        bodyPara = parsed.bodyPara || bodyPara;
        linkParaLead = parsed.linkParaLead || linkParaLead;
        linkParaTail = parsed.linkParaTail || linkParaTail;
      }
    } catch (err: any) {
      logger.warn(`[Publisher] OpenAI generation fallback used: ${err.message}`);
    }
  }

  const htmlBody = [
    `<p>${escapeHtml(intro)}</p>`,
    `<h3>${escapeHtml(bodyHeading)}</h3>`,
    `<p>${escapeHtml(bodyPara)}</p>`,
    `<p>${escapeHtml(linkParaLead)}<a href="${escapeHtml(targetUrl)}" target="_blank" rel="noopener">${escapeHtml(anchorText)}</a>${escapeHtml(linkParaTail)}</p>`,
  ].join('\n');

  const markdownBody = [
    intro,
    '',
    `## ${bodyHeading}`,
    '',
    bodyPara,
    '',
    `${linkParaLead}[${anchorText}](${targetUrl})${linkParaTail}`,
  ].join('\n');

  const telegraphNodes = [
    { tag: 'p', children: [intro] },
    { tag: 'h3', children: [bodyHeading] },
    { tag: 'p', children: [bodyPara] },
    {
      tag: 'p',
      children: [
        linkParaLead,
        { tag: 'a', attrs: { href: targetUrl }, children: [anchorText] },
        linkParaTail,
      ],
    },
  ];

  const wordCount = markdownBody.split(/\s+/).filter(Boolean).length;
  const tags = keywords
    .map((k) => k.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20))
    .filter(Boolean)
    .slice(0, 4);
  if (tags.length === 0) tags.push('seo', 'technology');

  return {
    title,
    summary: intro.slice(0, 220),
    htmlBody,
    markdownBody,
    telegraphNodes,
    wordCount,
    tags,
  };
}

/**
 * Publishes to Telegraph (https://telegra.ph) — Zero-API-key instant public web publishing
 */
async function publishToTelegraph(
  organizationId: string,
  clientName: string,
  targetUrl: string,
  draft: ArticleDraft
): Promise<PublishResult> {
  const saved = await getIntegrationCredentials<{ accessToken?: string; authorName?: string }>(
    organizationId,
    'telegraph'
  );
  let accessToken = saved?.accessToken;

  if (!accessToken) {
    const accRes = await axios.post(
      'https://api.telegra.ph/createAccount',
      {
        short_name: clientName.slice(0, 32) || 'LinkPlotting',
        author_name: saved?.authorName || clientName.slice(0, 128),
        author_url: targetUrl,
      },
      { timeout: 15000 }
    );
    if (!accRes.data?.ok || !accRes.data?.result?.access_token) {
      throw new Error(accRes.data?.error || 'Failed to initialize Telegraph author account');
    }
    accessToken = accRes.data.result.access_token;
  }

  const pageRes = await axios.post(
    'https://api.telegra.ph/createPage',
    {
      access_token: accessToken,
      title: draft.title.slice(0, 256),
      author_name: clientName.slice(0, 128),
      author_url: targetUrl,
      content: JSON.stringify(draft.telegraphNodes),
      return_content: false,
    },
    { timeout: 15000 }
  );

  if (!pageRes.data?.ok || !pageRes.data?.result?.url) {
    throw new Error(pageRes.data?.error || 'Telegraph createPage failed');
  }

  return {
    publishedUrl: pageRes.data.result.url,
    publishedDomain: 'telegra.ph',
    externalPostId: pageRes.data.result.path,
    rel: 'dofollow',
    provider: 'telegraph',
  };
}

/**
 * Publishes a live article via WordPress REST API (/wp-json/wp/v2/posts)
 */
async function publishToWordPress(
  organizationId: string,
  draft: ArticleDraft,
  overrideCreds?: Record<string, string>
): Promise<PublishResult> {
  const saved = await getIntegrationCredentials<{
    siteUrl?: string;
    username?: string;
    applicationPassword?: string;
    password?: string;
  }>(organizationId, 'wordpress');

  const rawSiteUrl = (overrideCreds?.siteUrl || saved?.siteUrl || '').trim().replace(/\/+$/, '');
  const username = (overrideCreds?.username || saved?.username || '').trim();
  const appPass = (overrideCreds?.applicationPassword || overrideCreds?.password || saved?.applicationPassword || saved?.password || '').trim();

  if (!rawSiteUrl || !username || !appPass) {
    throw new Error(
      'WordPress credentials required. Configure your WordPress Site URL, Username, and Application Password in Settings -> API Integrations.'
    );
  }

  const normalizedSite = rawSiteUrl.startsWith('http') ? rawSiteUrl : `https://${rawSiteUrl}`;
  if (!isSafeUrl(normalizedSite)) {
    throw new Error(`Invalid or unsafe WordPress site URL: ${normalizedSite}`);
  }

  const auth = Buffer.from(`${username}:${appPass}`).toString('base64');
  const endpoint = `${normalizedSite}/wp-json/wp/v2/posts`;

  const res = await axios.post(
    endpoint,
    {
      title: draft.title,
      content: draft.htmlBody,
      status: 'publish',
    },
    {
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      timeout: 20000,
    }
  );

  const publishedUrl = res.data?.link;
  if (!publishedUrl) {
    throw new Error('WordPress API did not return a published post URL');
  }

  return {
    publishedUrl,
    publishedDomain: extractDomain(publishedUrl),
    externalPostId: String(res.data?.id || ''),
    rel: 'dofollow',
    provider: 'wordpress',
  };
}

/**
 * Publishes a live article on Dev.to via https://dev.to/api/articles
 */
async function publishToDevTo(
  organizationId: string,
  targetUrl: string,
  draft: ArticleDraft,
  overrideCreds?: Record<string, string>
): Promise<PublishResult> {
  const saved = await getIntegrationCredentials<{ apiKey?: string }>(organizationId, 'devto');
  const apiKey = (overrideCreds?.apiKey || saved?.apiKey || '').trim();

  if (!apiKey) {
    throw new Error(
      'Dev.to API key required. Configure your Dev.to API key in Settings -> API Integrations.'
    );
  }

  const res = await axios.post(
    'https://dev.to/api/articles',
    {
      article: {
        title: draft.title,
        published: true,
        body_markdown: draft.markdownBody,
        tags: draft.tags.slice(0, 4),
        canonical_url: targetUrl,
      },
    },
    {
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        'User-Agent': 'LinkPlotting/2.0',
      },
      timeout: 20000,
    }
  );

  const publishedUrl = res.data?.url;
  if (!publishedUrl) {
    throw new Error('Dev.to API did not return a published article URL');
  }

  return {
    publishedUrl,
    publishedDomain: 'dev.to',
    externalPostId: String(res.data?.id || ''),
    rel: 'nofollow',
    provider: 'devto',
  };
}

/**
 * Publishes a live article on Hashnode via GraphQL API (https://gql.hashnode.com/)
 */
async function publishToHashnode(
  organizationId: string,
  targetUrl: string,
  draft: ArticleDraft,
  overrideCreds?: Record<string, string>
): Promise<PublishResult> {
  const saved = await getIntegrationCredentials<{ token?: string; apiKey?: string; publicationId?: string }>(
    organizationId,
    'hashnode'
  );
  const token = (overrideCreds?.token || overrideCreds?.apiKey || saved?.token || saved?.apiKey || '').trim();
  const publicationId = (overrideCreds?.publicationId || saved?.publicationId || '').trim();

  if (!token || !publicationId) {
    throw new Error(
      'Hashnode Personal Access Token and Publication ID required. Configure Hashnode in Settings -> API Integrations.'
    );
  }

  const mutation = `
    mutation PublishPost($input: PublishPostInput!) {
      publishPost(input: $input) {
        post {
          id
          url
        }
      }
    }
  `;

  const res = await axios.post(
    'https://gql.hashnode.com/',
    {
      query: mutation,
      variables: {
        input: {
          title: draft.title,
          publicationId,
          contentMarkdown: draft.markdownBody,
          originalArticleURL: targetUrl,
        },
      },
    },
    {
      headers: {
        Authorization: token,
        'Content-Type': 'application/json',
      },
      timeout: 20000,
    }
  );

  const post = res.data?.data?.publishPost?.post;
  if (!post?.url) {
    const errMsg = res.data?.errors?.[0]?.message || 'Hashnode GraphQL publishPost failed';
    throw new Error(errMsg);
  }

  return {
    publishedUrl: post.url,
    publishedDomain: extractDomain(post.url),
    externalPostId: post.id,
    rel: 'dofollow',
    provider: 'hashnode',
  };
}

export async function publishToRealPlatform(params: {
  provider: RealPublisherKey;
  organizationId: string;
  clientName: string;
  targetUrl: string;
  draft: ArticleDraft;
  overrideCreds?: Record<string, string>;
}): Promise<PublishResult> {
  const { provider, organizationId, clientName, targetUrl, draft, overrideCreds } = params;

  switch (provider) {
    case 'telegraph':
      return publishToTelegraph(organizationId, clientName, targetUrl, draft);
    case 'wordpress':
      return publishToWordPress(organizationId, draft, overrideCreds);
    case 'devto':
      return publishToDevTo(organizationId, targetUrl, draft, overrideCreds);
    case 'hashnode':
      return publishToHashnode(organizationId, targetUrl, draft, overrideCreds);
  }
}
