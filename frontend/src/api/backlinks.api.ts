import apiClient from '../lib/api';
import { AcquiredBacklink, BacklinkStatus } from '../types';

export interface CreateBacklinkDTO {
  clientId: string;
  sourceUrl: string;
  targetUrl: string;
  anchorText: string;
  isFollow?: boolean;
}

export function normalizeBacklink(b: any): AcquiredBacklink {
  if (!b) return b;
  const domain = b.domain || b.sourceDomain || '';
  const sourceDomain = b.sourceDomain || domain;
  const clientName = b.clientName || b.client?.name || 'Client Project';
  const isFollow = b.isFollow !== undefined ? b.isFollow : true;

  return {
    ...b,
    domain,
    sourceDomain,
    clientName,
    isFollow,
  };
}

export const backlinksApi = {
  getBacklinks: async (params?: { clientId?: string; status?: BacklinkStatus | 'ALL'; search?: string }): Promise<AcquiredBacklink[]> => {
    const response = await apiClient.get<any>('/backlinks', { params });
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    const list = Array.isArray(payload) ? payload : (Array.isArray(payload?.data) ? payload.data : []);
    return list.map(normalizeBacklink);
  },

  getBacklinkById: async (id: string): Promise<AcquiredBacklink> => {
    const response = await apiClient.get<any>(`/backlinks/${id}`);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeBacklink(payload);
  },

  addBacklink: async (data: CreateBacklinkDTO): Promise<AcquiredBacklink> => {
    const response = await apiClient.post<any>('/backlinks', data);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeBacklink(payload);
  },

  verifyBacklink: async (id: string): Promise<AcquiredBacklink> => {
    const response = await apiClient.post<any>(`/backlinks/${id}/verify`);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeBacklink(payload);
  },

  bulkVerify: async (ids?: string[]): Promise<{ verifiedCount: number; liveCount: number; lostCount: number }> => {
    const response = await apiClient.post<any>('/backlinks/bulk-verify', { ids });
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return {
      verifiedCount: payload.verifiedCount || 0,
      liveCount: payload.liveCount || 0,
      lostCount: payload.lostCount || 0,
    };
  },

  deleteBacklink: async (id: string): Promise<{ success: boolean }> => {
    const response = await apiClient.delete<any>(`/backlinks/${id}`);
    return response.data;
  },
};
