import apiClient from '../lib/api';
import { Report } from '../types';

export interface GenerateReportDTO {
  clientId: string;
  name: string;
  periodStart: string;
  periodEnd: string;
}

export const reportsApi = {
  getReports: async (clientId?: string): Promise<Report[]> => {
    const response = await apiClient.get<any>('/reports', {
      params: clientId ? { clientId } : {},
    });
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return Array.isArray(payload) ? payload : (Array.isArray(payload?.data) ? payload.data : []);
  },

  getReportById: async (id: string): Promise<Report> => {
    const response = await apiClient.get<Report>(`/reports/${id}`);
    return response.data;
  },

  generateReport: async (data: GenerateReportDTO): Promise<Report> => {
    const response = await apiClient.post<Report>('/reports/generate', data);
    return response.data;
  },

  downloadReport: async (id: string, format: 'pdf' | 'csv'): Promise<Blob> => {
    const response = await apiClient.get(`/reports/${id}/download`, {
      params: { format },
      responseType: 'blob',
    });
    return response.data;
  },

  deleteReport: async (id: string): Promise<{ success: boolean }> => {
    const response = await apiClient.delete<{ success: boolean }>(`/reports/${id}`);
    return response.data;
  },
};
