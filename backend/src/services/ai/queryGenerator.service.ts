import { OpportunityType } from '@prisma/client';
import { extractDomain } from '../../utils/validators';

export type QuerySet = {
  query: string;
  category: OpportunityType;
  keyword: string;
}[];

export async function generateSearchQueries(
  client: { name: string; websiteUrl: string; industry?: string | null; country?: string | null },
  keywords: string[],
  categories: OpportunityType[]
): Promise<QuerySet> {
  const querySet: QuerySet = [];
  const clientDomain = extractDomain(client.websiteUrl);
  const countrySuffix = client.country && client.country.length <= 3 ? ` site:.${client.country.toLowerCase()}` : '';

  const activeCategories = categories.length > 0
    ? categories
    : [
        OpportunityType.GUEST_POST,
        OpportunityType.RESOURCE_PAGE,
        OpportunityType.BROKEN_LINK,
        OpportunityType.UNLINKED_MENTION,
        OpportunityType.EDITORIAL,
        
      ];

  const searchKeywords = keywords.length > 0 ? keywords : [client.industry || 'technology'];

  for (const kw of searchKeywords) {
    for (const category of activeCategories) {
      const patterns = getPatternsForCategory(category, kw, client.name, clientDomain);
      for (const p of patterns) {
        const fullQuery = countrySuffix ? `${p}${countrySuffix}` : p;
        querySet.push({
          query: fullQuery,
          category,
          keyword: kw,
        });
      }
    }
  }

  // Deduplicate by query string
  const uniqueMap = new Map<string, { query: string; category: OpportunityType; keyword: string }>();
  for (const item of querySet) {
    if (!uniqueMap.has(item.query)) {
      uniqueMap.set(item.query, item);
    }
  }

  return Array.from(uniqueMap.values());
}

function getPatternsForCategory(
  category: OpportunityType,
  kw: string,
  clientName: string,
  clientDomain: string
): string[] {
  switch (category) {
    case OpportunityType.GUEST_POST:
      return [
        `"${kw}" "write for us"`,
        `"${kw}" "submit a guest post"`,
        `"${kw}" "guest author"`,
        `"${kw}" "contribute to our blog"`,
        `"${kw}" inurl:guest-post`,
      ];
    case OpportunityType.RESOURCE_PAGE:
      return [
        `"${kw}" "helpful resources"`,
        `"${kw}" "useful links"`,
        `"${kw}" inurl:resources`,
        `"${kw}" "top resources"`,
      ];
    case OpportunityType.BROKEN_LINK:
      return [
        `"${kw}" "dead link"`,
        `"${kw}" "page no longer exists"`,
        `"${kw}" "links no longer active"`,
      ];
    case OpportunityType.UNLINKED_MENTION:
      return [
        `"${clientName}" -site:${clientDomain}`,
        `"${clientName}" review -site:${clientDomain}`,
        `"${clientName}" tool -site:${clientDomain}`,
      ];
    case OpportunityType.EDITORIAL:
      return [
        `"${kw}" "interview with"`,
        `"${kw}" "expert roundup"`,
        `"${kw}" "industry commentary"`,
        `"${kw}" "thought leadership"`,
      ];
    case OpportunityType.EDITORIAL:
      return [
        `"${kw}" "best tools"`,
        `"${kw}" "top platforms"`,
        `"${kw}" "product comparison"`,
        `"${kw}" review`,
      ];
    default:
      return [`"${kw}" "write for us"`];
  }
}
