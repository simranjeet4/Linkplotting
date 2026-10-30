import apiClient from '../lib/api';
import { OutreachEmail, OutreachCampaign, EmailTone, EmailStatus } from '../types';

export interface GenerateEmailRequest {
  opportunityId: string;
  clientId: string;
  tone: EmailTone;
  templateType?: string;
  customInstructions?: string;
}

export interface SaveEmailDTO {
  opportunityId: string;
  clientId: string;
  toName: string;
  toEmail: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  tone: EmailTone;
  status?: EmailStatus;
}

export const outreachApi = {
  getEmailDrafts: async (params?: { clientId?: string; status?: string }): Promise<OutreachEmail[]> => {
    try {
      const response = await apiClient.get<any>('/outreach/emails', { params: { ...params, status: 'DRAFT' } });
      const payload = response.data?.data !== undefined ? response.data.data : response.data;
      const list = Array.isArray(payload) ? payload : (Array.isArray(payload?.data) ? payload.data : []);
      return list;
    } catch {
      return [];
    }
  },

  getSentEmails: async (params?: { clientId?: string }): Promise<OutreachEmail[]> => {
    try {
      const response = await apiClient.get<any>('/outreach/emails', { params: { ...params, status: 'SENT' } });
      const payload = response.data?.data !== undefined ? response.data.data : response.data;
      const list = Array.isArray(payload) ? payload : (Array.isArray(payload?.data) ? payload.data : []);
      return list;
    } catch {
      return [];
    }
  },

  getEmailById: async (id: string): Promise<OutreachEmail> => {
    const response = await apiClient.get<any>(`/outreach/emails/${id}`);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return payload;
  },

  generateEmail: async (data: GenerateEmailRequest): Promise<OutreachEmail> => {
    const response = await apiClient.post<any>('/outreach/generate-email', data);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return payload;
  },

  saveDraft: async (data: SaveEmailDTO): Promise<OutreachEmail> => {
    const response = await apiClient.post<any>('/outreach/drafts', data);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return payload;
  },

  updateEmail: async (id: string, data: Partial<SaveEmailDTO>): Promise<OutreachEmail> => {
    const response = await apiClient.patch<any>(`/outreach/emails/${id}`, data);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return payload;
  },

  approveEmail: async (id: string): Promise<OutreachEmail> => {
    const response = await apiClient.post<any>(`/outreach/emails/${id}/approve`);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return payload;
  },

  sendEmail: async (id: string): Promise<{ success: boolean; messageId: string }> => {
    const response = await apiClient.post<any>(`/outreach/emails/${id}/send`);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return payload;
  },

  getCampaigns: async (params?: { clientId?: string }): Promise<OutreachCampaign[]> => {
    try {
      const response = await apiClient.get<any>('/outreach/campaigns', { params });
      const payload = response.data?.data !== undefined ? response.data.data : response.data;
      const list = Array.isArray(payload) ? payload : (Array.isArray(payload?.data) ? payload.data : []);
      return list;
    } catch {
      return [];
    }
  },


  generateAiEmail: async (data: GenerateEmailRequest): Promise<OutreachEmail> => {
    return outreachApi.generateEmail(data);
  },

  updateDraft: async (id: string, data: Partial<SaveEmailDTO>): Promise<OutreachEmail> => {
    return outreachApi.updateEmail(id, data);
  },

  deleteEmail: async (id: string): Promise<void> => {
    await apiClient.delete(`/outreach/emails/${id}`);
  },
  createCampaign: async (data: { name: string; clientId: string; description?: string }): Promise<OutreachCampaign> => {
    const response = await apiClient.post<any>('/outreach/campaigns', data);
    const payload = response.data?.data !== undefined ? response.data.data : response.data;
    return payload;
  },
};
