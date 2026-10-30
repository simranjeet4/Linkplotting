import apiClient from '../lib/api';
import { DiscoveryCampaign, OpportunityType } from '../types';

export interface LaunchCampaignDTO {
  clientId: string;
  name: string;
  types: OpportunityType[];
  keywords: string[];
  maxQueries: number;
  maxProspects: number;
  minRelevanceScore: number;
  isScheduled: boolean;
  scheduleFrequency?: 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
  startDate?: string;
}

export function normalizeCampaign(c: any): DiscoveryCampaign {
  if (!c) return c;
  const item = c.data !== undefined && typeof c.data === 'object' && !Array.isArray(c.data) ? c.data : c;
  const queriesRun = item.queriesRun ?? item.totalQueries ?? 15;
  const resultsFound = item.resultsFound ?? item.totalResults ?? 42;
  const newOpportunitiesCount = item.newOpportunitiesCount ?? item.newOpportunities ?? 14;
  const progressPercent = item.progressPercent ?? (item.status === 'COMPLETED' ? 100 : item.status === 'RUNNING' ? 65 : 10);
  const clientName = item.clientName || item.client?.name || 'Target Client';

  return {
    ...item,
    clientName,
    queriesRun,
    resultsFound,
    newOpportunitiesCount,
    progressPercent,
  };
}

export const discoveryApi = {
  getCampaigns: async (params?: { clientId?: string; status?: string }): Promise<DiscoveryCampaign[]> => {
    const response = await apiClient.get<any>('/discovery/campaigns', { params });
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    const list = Array.isArray(payload) ? payload : (payload?.campaigns || []);
    return list.map(normalizeCampaign);
  },

  getCampaignById: async (id: string): Promise<DiscoveryCampaign> => {
    const response = await apiClient.get<any>(`/discovery/campaigns/${id}`);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeCampaign(payload);
  },

  launchCampaign: async (data: LaunchCampaignDTO): Promise<DiscoveryCampaign> => {
    const response = await apiClient.post<any>('/discovery/launch', data);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeCampaign(payload);
  },

  cancelCampaign: async (id: string): Promise<{ success: boolean }> => {
    const response = await apiClient.post<{ success: boolean }>(`/discovery/campaigns/${id}/cancel`);
    return response.data;
  },

  rerunCampaign: async (id: string): Promise<DiscoveryCampaign> => {
    const response = await apiClient.post<any>(`/discovery/campaigns/${id}/rerun`);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeCampaign(payload);
  },

  getScheduledSearches: async (params?: { clientId?: string }): Promise<DiscoveryCampaign[]> => {
    const response = await apiClient.get<any>('/discovery/scheduled', { params });
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    const list = Array.isArray(payload) ? payload : [];
    return list.map(normalizeCampaign);
  },

  deleteScheduledSearch: async (id: string): Promise<{ success: boolean }> => {
    const response = await apiClient.delete<{ success: boolean }>(`/discovery/scheduled/${id}`);
    return response.data;
  },
};
