export type Role = 'ADMIN' | 'SEO_MANAGER' | 'SEO_EXECUTIVE' | 'VIEWER';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  plan: 'starter' | 'growth' | 'agency' | 'enterprise';
  membersCount?: number;
}

export interface OrganizationMember {
  id: string;
  userId: string;
  organizationId: string;
  role: Role;
  joinedAt: string;
  user: User;
}

export type CampaignStatus = 'ACTIVE' | 'PAUSED' | 'ARCHIVED';

export interface TargetUrl {
  id: string;
  url: string;
  label: string;
  targetKeywords?: string[];
  priority?: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface ClientKeyword {
  id: string;
  keyword: string;
  isPrimary: boolean;
  searchVolume?: number;
  difficulty?: number;
  createdAt: string;
}

export interface Competitor {
  id: string;
  domain: string;
  sourceDomain?: string;
  name?: string;
  backlinksCount?: number;
  referringDomains?: number;
  domainAuthority?: number;
  createdAt: string;
}

export interface ClientAIAnalysis {
  businessSummary: string;
  industryCategory: string;
  targetAudience: string;
  suggestedKeywords: string[];
  linkableAssets: string[];
  status: 'PENDING_REVIEW' | 'REVIEWED';
  analyzedAt: string;
}

export interface Client {
  id: string;
  organizationId: string;
  name: string;
  website: string;
  industry: string;
  country: string;
  targetMarket?: string;
  language: string;
  status: CampaignStatus;
  primaryKeywords: string[];
  secondaryKeywords: string[];
  competitors: string[];
  targetUrls: TargetUrl[];
  aiAnalysis?: ClientAIAnalysis;
  stats?: {
    totalOpportunities: number;
    approvedOpportunities: number;
    activeBacklinks: number;
    lostBacklinks: number;
    emailsSent: number;
    lastActivity: string;
  };
  createdAt: string;
  updatedAt: string;
}

export type OpportunityType = 
  | 'GUEST_POST'
  | 'RESOURCE_PAGE'
  | 'BUSINESS_DIRECTORY'
  | 'BROKEN_LINK'
  | 'UNLINKED_MENTION';

export type OpportunityStatus = 
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'IN_OUTREACH'
  | 'ACQUIRED'
  | 'LOST';

export type OpportunityPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface OpportunityScoreBreakdown {
  domainAuthority: number; // 0-100
  relevance: number;       // 0-100
  trafficTier: number;     // 0-100
  contentQuality: number;  // 0-100
  outreachPotential: number;// 0-100
}

export interface SeoMetrics {
  domainRating?: number | null; // Ahrefs / Moz / DataForSEO DR/DA
  domainAuthority?: number | null;
  organicTraffic?: number | null;
  referringDomains?: number | null;
  spamScore?: number | null;
  providerAttribution?: string | null;
}

export interface ContactInfo {
  name?: string;
  email?: string;
  role?: string;
  linkedin?: string;
  twitter?: string;
  source?: string;
}

export interface BacklinkOpportunity {
  id: string;
  clientId: string;
  clientName?: string;
  discoveryCampaignId?: string;
  type: OpportunityType;
  status: OpportunityStatus;
  priority: OpportunityPriority;
  score: number; // overall 0-100
  scoreBreakdown?: OpportunityScoreBreakdown;
  aiExplanation?: string;
  url: string;
  domain: string;
  sourceDomain?: string;
  pageTitle: string;
  pageSnippet?: string;
  sourceQuery?: string;
  country?: string;
  contact?: ContactInfo;
  seoMetrics?: SeoMetrics;
  targetUrlSuggestion?: string;
  anchorTextSuggestion?: string;
  outreachCount?: number;
  lastContactedAt?: string;
  discoveredAt: string;
  updatedAt: string;
}

export type JobStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED';

export interface QueryExecutionLog {
  query: string;
  resultsCount: number;
  timestamp: string;
  status: 'SUCCESS' | 'FAILED' | 'EMPTY';
}

export interface DiscoveryCampaign {
  id: string;
  organizationId: string;
  clientId: string;
  clientName?: string;
  name: string;
  types: OpportunityType[];
  keywords: string[];
  maxQueries: number;
  maxProspects: number;
  minRelevanceScore: number;
  isScheduled: boolean;
  scheduleFrequency?: 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
  nextRunAt?: string;
  status: JobStatus;
  progressPercent: number;
  queriesRun: number;
  resultsFound: number;
  newOpportunitiesCount: number;
  durationSeconds?: number;
  executionLogs?: QueryExecutionLog[];
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export type EmailStatus = 'DRAFT' | 'READY_TO_SEND' | 'SENT' | 'OPENED' | 'REPLIED' | 'BOUNCED' | 'FAILED';
export type EmailTone = 'PROFESSIONAL' | 'FRIENDLY' | 'CASUAL' | 'DIRECT';

export interface OutreachEmail {
  id: string;
  organizationId: string;
  clientId: string;
  clientName?: string;
  opportunityId: string;
  opportunityDomain?: string;
  opportunityUrl?: string;
  campaignId?: string;
  toName: string;
  toEmail: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  tone: EmailTone;
  status: EmailStatus;
  opensCount?: number;
  clicksCount?: number;
  repliesCount?: number;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OutreachCampaign {
  id: string;
  clientId: string;
  name: string;
  status: 'ACTIVE' | 'PAUSED' | 'COMPLETED';
  totalProspects: number;
  emailsSent: number;
  repliesCount: number;
  linksAcquired: number;
  createdAt: string;
}

export type BacklinkStatus = 'LIVE' | 'LOST' | 'CHANGED' | 'PENDING_VERIFICATION';

export interface BacklinkHistoryItem {
  id: string;
  checkedAt: string;
  status: BacklinkStatus;
  httpStatus: number;
  foundAnchorText?: string;
  foundTargetUrl?: string;
  isFollow: boolean;
}

export interface AcquiredBacklink {
  id: string;
  organizationId: string;
  clientId: string;
  clientName?: string;
  sourceUrl: string;
  domain: string;
  sourceDomain?: string;
  targetUrl: string;
  anchorText: string;
  isFollow: boolean;
  domainAuthority?: number;
  status: BacklinkStatus;
  firstVerifiedAt: string;
  lastCheckedAt: string;
  history?: BacklinkHistoryItem[];
  createdAt: string;
}

export interface DashboardMetrics {
  totalClients: number;
  totalOpportunities: number;
  highPriorityOpportunities: number;
  approvedProspects: number;
  outreachEmailsSent: number;
  repliesReceived: number;
  backlinksAcquired: number;
  liveBacklinks: number;
  lostBacklinks: number;
  opportunityGrowthPercent?: number;
  backlinkGrowthPercent?: number;
}

export interface TimelineDataPoint {
  date: string;
  opportunities: number;
  backlinks: number;
}

export interface MonthlyBacklinkPoint {
  month: string;
  acquired: number;
  lost: number;
}

export interface CategoryDistributionPoint {
  name: string;
  value: number;
  color: string;
}

export interface OutreachPerformancePoint {
  name: string;
  sent: number;
  opened: number;
  replied: number;
  converted: number;
}

export type IntegrationType = 
  | 'OPENAI'
  | 'BRAVE_SEARCH'
  | 'DATAFORSEO'
  | 'WORDPRESS'
  | 'DEVTO'
  | 'HASHNODE'
  | 'TELEGRAPH'
  | 'AHREFS'
  | 'GSC'
  | 'GMAIL'
  | 'RESEND';

export interface IntegrationConfig {
  type: IntegrationType;
  name: string;
  description: string;
  category: 'AI' | 'SEARCH' | 'SEO_METRICS' | 'PUBLISHING' | 'EMAIL';
  isRequired: boolean;
  isConfigured: boolean;
  lastTestedAt?: string;
  maskedKeys?: Record<string, string>;
}

export interface Report {
  id: string;
  organizationId: string;
  clientId: string;
  clientName: string;
  name: string;
  periodStart: string;
  periodEnd: string;
  status: 'READY' | 'GENERATING' | 'FAILED';
  summary?: {
    totalAcquired: number;
    avgDomainRating: number;
    outreachSent: number;
    responseRate: number;
  };
  fileUrl?: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'SUCCESS' | 'WARNING' | 'ERROR' | 'INFO';
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface OpportunityFilterParams {
  clientId?: string;
  type?: OpportunityType | 'ALL';
  status?: OpportunityStatus | 'ALL';
  priority?: OpportunityPriority | 'ALL';
  minScore?: number;
  maxScore?: number;
  country?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
