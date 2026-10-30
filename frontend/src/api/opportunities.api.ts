import apiClient from '../lib/api';
import { 
  BacklinkOpportunity, 
  OpportunityFilterParams, 
  OpportunityStatus, 
  PaginatedResponse 
} from '../types';

export function normalizeOpportunity(opp: any): BacklinkOpportunity {
  if (!opp) return opp;
  const url = opp.url || opp.websiteUrl || '';
  const type = opp.type || opp.opportunityType || 'GUEST_POST';
  const score = opp.score !== undefined ? opp.score : (opp.confidenceScore !== undefined ? opp.confidenceScore : 75);
  const pageSnippet = opp.pageSnippet || opp.metaDescription || '';
  const discoveredAt = opp.discoveredAt || opp.createdAt || new Date().toISOString();
  const contact = opp.contact || (Array.isArray(opp.contacts) && opp.contacts[0] ? opp.contacts[0] : undefined);
  const seoMetrics = opp.seoMetrics || {
    domainRating: opp.domainRating,
    organicTraffic: opp.organicTraffic,
    referringDomains: opp.referringDomains,
    providerAttribution: opp.metricsProvider,
  };

  return {
    ...opp,
    url,
    websiteUrl: url,
    type,
    opportunityType: type,
    score,
    confidenceScore: score,
    pageSnippet,
    metaDescription: pageSnippet,
    discoveredAt,
    contact,
    seoMetrics,
  };
}

export const opportunitiesApi = {
  getOpportunities: async (params?: OpportunityFilterParams): Promise<PaginatedResponse<BacklinkOpportunity>> => {
    const response = await apiClient.get<any>('/opportunities', { params });
    const payload = response.data?.data !== undefined ? response.data : response.data;
    const rawList = Array.isArray(payload.data) ? payload.data : (Array.isArray(payload) ? payload : []);
    const normalizedList = rawList.map(normalizeOpportunity);

    return {
      success: true,
      data: normalizedList,
      pagination: payload.pagination || {
        page: params?.page || 1,
        limit: params?.limit || 25,
        total: normalizedList.length,
        totalPages: Math.ceil(normalizedList.length / (params?.limit || 25)) || 1,
      },
    };
  },

  getOpportunityById: async (id: string): Promise<BacklinkOpportunity> => {
    const response = await apiClient.get<any>(`/opportunities/${id}`);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeOpportunity(payload);
  },

  updateStatus: async (id: string, status: OpportunityStatus, notes?: string): Promise<BacklinkOpportunity> => {
    const response = await apiClient.patch<any>(`/opportunities/${id}`, { status, notes });
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeOpportunity(payload);
  },

  bulkUpdateStatus: async (ids: string[], status: OpportunityStatus): Promise<{ updatedCount: number }> => {
    const response = await apiClient.post<any>('/opportunities/bulk-approve', { ids, status });
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return { updatedCount: payload?.count || ids.length };
  },

  deleteOpportunity: async (id: string): Promise<{ success: boolean }> => {
    const response = await apiClient.delete<any>(`/opportunities/${id}`);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return payload;
  },

  exportOpportunities: async (params?: OpportunityFilterParams): Promise<Blob> => {
    const response = await apiClient.get('/opportunities/export', {
      params,
      responseType: 'blob',
    });
    return response.data;
  },
};
