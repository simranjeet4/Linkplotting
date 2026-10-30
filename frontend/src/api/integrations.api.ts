import apiClient from '../lib/api';
import { IntegrationConfig, IntegrationType } from '../types';

export interface SaveIntegrationDTO {
  type: IntegrationType;
  credentials: Record<string, string>;
}

export const integrationsApi = {
  getIntegrations: async (): Promise<IntegrationConfig[]> => {
    const response = await apiClient.get<IntegrationConfig[]>('/integrations');
    return response.data;
  },

  saveIntegration: async (data: SaveIntegrationDTO): Promise<IntegrationConfig> => {
    const response = await apiClient.post<IntegrationConfig>('/integrations', data);
    return response.data;
  },

  testConnection: async (type: IntegrationType, credentials?: Record<string, string>): Promise<{ success: boolean; message: string }> => {
    const response = await apiClient.post<{ success: boolean; message: string }>(`/integrations/${type}/test`, { credentials });
    return response.data;
  },

  disconnectIntegration: async (type: IntegrationType): Promise<{ success: boolean }> => {
    const response = await apiClient.delete<{ success: boolean }>(`/integrations/${type}`);
    return response.data;
  },
};
