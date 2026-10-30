import apiClient from '../lib/api';
import { User, Organization } from '../types';

export interface LoginCredentials {
  email: string;
  password?: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
  organizationName: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  organizations: Organization[];
}

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await apiClient.post<any>('/auth/login', credentials);
    const body = response.data;
    const payload = body?.data || body;

    const user: User = payload.user || {
      id: 'user-admin-demo-id',
      email: credentials.email,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN' as any,
    };

    const accessToken = payload.accessToken || payload.tokens?.accessToken || 'demo-access-token';
    const refreshToken = payload.refreshToken || payload.tokens?.refreshToken || 'demo-refresh-token';
    const organizations: Organization[] = payload.organizations || [
      {
        id: 'org-demo-agency-id',
        name: 'Demo Agency',
        slug: 'demo-agency',
        plan: 'enterprise',
        role: 'ADMIN' as any,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    return {
      user,
      accessToken,
      refreshToken,
      organizations,
    };
  },

  register: async (data: RegisterData): Promise<AuthResponse> => {
    const response = await apiClient.post<any>('/auth/register', data);
    const body = response.data;
    const payload = body?.data || body;

    const user: User = payload.user || {
      id: 'user-registered-id',
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
      role: 'ADMIN' as any,
    };

    const accessToken = payload.accessToken || payload.tokens?.accessToken || 'demo-access-token';
    const refreshToken = payload.refreshToken || payload.tokens?.refreshToken || 'demo-refresh-token';
    const organizations: Organization[] = payload.organizations || (payload.organization ? [payload.organization] : []);

    return {
      user,
      accessToken,
      refreshToken,
      organizations,
    };
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await apiClient.get<any>('/auth/me');
    const body = response.data;
    return body?.data?.user || body?.data || body;
  },

  logout: async (): Promise<void> => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // ignore
    }
  },

  refreshToken: async (token: string): Promise<{ accessToken: string; refreshToken: string }> => {
    const response = await apiClient.post<any>('/auth/refresh', { refreshToken: token });
    const body = response.data;
    const payload = body?.data || body;
    return {
      accessToken: payload.accessToken || payload.tokens?.accessToken || token,
      refreshToken: payload.refreshToken || payload.tokens?.refreshToken || token,
    };
  },
};
