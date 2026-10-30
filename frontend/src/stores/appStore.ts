import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppState {
  selectedClientId: string | null;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  unreadNotificationsCount: number;
  
  setSelectedClientId: (clientId: string | null) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setUnreadNotificationsCount: (count: number) => void;
  decrementNotificationCount: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      selectedClientId: null,
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      unreadNotificationsCount: 3,

      setSelectedClientId: (clientId) => set({ selectedClientId: clientId }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
      setUnreadNotificationsCount: (count) => set({ unreadNotificationsCount: count }),
      decrementNotificationCount: () =>
        set((state) => ({ unreadNotificationsCount: Math.max(0, state.unreadNotificationsCount - 1) })),
    }),
    {
      name: 'linkplotting-app-state',
      partialize: (state) => ({
        selectedClientId: state.selectedClientId,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
