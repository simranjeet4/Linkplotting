import apiClient from '../lib/api';
import { Client, ClientAIAnalysis } from '../types';

export interface CreateClientDTO {
  name: string;
  website: string;
  industry: string;
  country: string;
  targetMarket?: string;
  language?: string;
  status?: 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
  primaryKeywords: string[];
  secondaryKeywords: string[];
  competitors: string[];
  targetUrls: Array<{ url: string; label: string }>;
}

export interface UpdateClientDTO extends Partial<CreateClientDTO> {}

export function normalizeClient(client: any): Client {
  if (!client) return client;
  const website = client.website || client.websiteUrl || '';
  const rawKws = client.keywords || [];
  const primaryKeywords = (client.primaryKeywords && client.primaryKeywords.length > 0)
    ? client.primaryKeywords
    : (Array.isArray(rawKws) ? rawKws.filter((k: any) => k.isPrimary).map((k: any) => k.keyword || k) : []);
  const secondaryKeywords = (client.secondaryKeywords && client.secondaryKeywords.length > 0)
    ? client.secondaryKeywords
    : (Array.isArray(rawKws) ? rawKws.filter((k: any) => !k.isPrimary).map((k: any) => k.keyword || k) : []);
  const rawComps = client.competitors || [];
  const competitors = Array.isArray(rawComps)
    ? rawComps.map((c: any) => (typeof c === 'string' ? c : c.domain || c.name || String(c)))
    : [];

  return {
    ...client,
    website,
    websiteUrl: client.websiteUrl || website,
    primaryKeywords: Array.isArray(primaryKeywords) ? primaryKeywords : [],
    secondaryKeywords: Array.isArray(secondaryKeywords) ? secondaryKeywords : [],
    competitors,
    targetUrls: client.targetUrls || [],
  };
}

export const clientsApi = {
  getClients: async (params?: { search?: string; status?: string; industry?: string }): Promise<Client[]> => {
    const response = await apiClient.get<any>('/clients', { params });
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    const list = Array.isArray(payload) ? payload : (payload?.clients || []);
    return list.map(normalizeClient);
  },

  getClientById: async (id: string): Promise<Client> => {
    const response = await apiClient.get<any>(`/clients/${id}`);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeClient(payload);
  },

  createClient: async (data: CreateClientDTO): Promise<Client> => {
    const response = await apiClient.post<any>('/clients', data);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeClient(payload);
  },

  updateClient: async (id: string, data: UpdateClientDTO): Promise<Client> => {
    const response = await apiClient.patch<any>(`/clients/${id}`, data);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeClient(payload);
  },

  deleteClient: async (id: string): Promise<{ success: boolean }> => {
    const response = await apiClient.delete<any>(`/clients/${id}`);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return payload;
  },

  analyzeWebsite: async (clientId: string): Promise<ClientAIAnalysis> => {
    const response = await apiClient.post<any>(`/clients/${clientId}/analyze`);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return payload;
  },

  addKeyword: async (clientId: string, keyword: string, isPrimary: boolean = false): Promise<Client> => {
    const response = await apiClient.post<any>(`/clients/${clientId}/keywords`, { keyword, isPrimary });
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeClient(payload);
  },

  removeKeyword: async (clientId: string, keyword: string): Promise<Client> => {
    const response = await apiClient.delete<any>(`/clients/${clientId}/keywords`, { data: { keyword } });
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeClient(payload);
  },

  addCompetitor: async (clientId: string, domain: string): Promise<Client> => {
    const response = await apiClient.post<any>(`/clients/${clientId}/competitors`, { domain });
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeClient(payload);
  },

  removeCompetitor: async (clientId: string, domain: string): Promise<Client> => {
    const response = await apiClient.delete<any>(`/clients/${clientId}/competitors`, { data: { domain } });
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeClient(payload);
  },

  addTargetUrl: async (clientId: string, targetUrl: { url: string; label: string }): Promise<Client> => {
    const response = await apiClient.post<any>(`/clients/${clientId}/target-urls`, targetUrl);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return normalizeClient(payload);
  },
};
