import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, Organization } from '../types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  currentOrganization: Organization | null;
  organizations: Organization[];
  isAuthenticated: boolean;
  isLoading: boolean;

  setAuth: (user: User, accessToken: string, refreshToken: string, orgs: Organization[]) => void;
  setCurrentOrganization: (org: Organization) => void;
  updateUser: (user: Partial<User>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      currentOrganization: null,
      organizations: [],
      isAuthenticated: false,
      isLoading: false,

      setAuth: (user, accessToken, refreshToken, orgs) => {
        const defaultOrg = orgs.length > 0 ? orgs[0] : null;
        set({
          user,
          accessToken,
          refreshToken,
          organizations: orgs,
          currentOrganization: defaultOrg,
          isAuthenticated: true,
          isLoading: false,
        });
      },

      setCurrentOrganization: (org: Organization) => {
        set({ currentOrganization: org });
      },

      updateUser: (updatedUser) => {
        set((state) => ({
          user: state.user ? { ...state.user, ...updatedUser } : null,
        }));
      },

      logout: () => {
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          currentOrganization: null,
          organizations: [],
          isAuthenticated: false,
          isLoading: false,
        });
        localStorage.removeItem('linkplotting-auth');
      },
    }),
    {
      name: 'linkplotting-auth',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        currentOrganization: state.currentOrganization,
        organizations: state.organizations,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
