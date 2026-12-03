import apiClient from '../lib/api';
import {
  DashboardMetrics,
  TimelineDataPoint,
  MonthlyBacklinkPoint,
  CategoryDistributionPoint,
  OutreachPerformancePoint,
  BacklinkOpportunity,
  OutreachEmail,
} from '../types';

export interface DashboardData {
  metrics: DashboardMetrics;
  opportunitiesTimeline: TimelineDataPoint[];
  monthlyBacklinks: MonthlyBacklinkPoint[];
  categoryDistribution: CategoryDistributionPoint[];
  outreachPerformance: OutreachPerformancePoint[];
  recentOpportunities: BacklinkOpportunity[];
  recentOutreach: OutreachEmail[];
}

export const analyticsApi = {
  getDashboardData: async (clientId?: string | null): Promise<DashboardData> => {
    const response = await apiClient.get<any>('/analytics/dashboard', {
      params: clientId ? { clientId } : {},
    });
    return response.data?.data !== undefined ? response.data.data : response.data;
  },

  getCompetitorIntelligence: async (clientId: string): Promise<{
    isLicensedProviderConfigured: boolean;
    providerName?: string;
    liveError?: string;
    competitors: Array<{
      domain: string;
      authority: number;
      backlinksCount: number;
      sharedBacklinks: number;
      uniqueOpportunities: number;
    }>;
    linkGapOpportunities?: Array<{
      domain: string;
      url: string;
      competitorsLinking: string[];
      domainRating: number;
      estimatedTraffic: number;
    }>;
  }> => {
    const response = await apiClient.get<any>(`/analytics/competitor/${clientId}`);
    return response.data?.data !== undefined ? response.data.data : response.data;
  },
};
