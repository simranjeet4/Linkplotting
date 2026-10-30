import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../lib/api';
import { NotificationItem } from '../types';
import { useAppStore } from '../stores/appStore';

export function useNotifications() {
  const queryClient = useQueryClient();
  const { setUnreadNotificationsCount } = useAppStore();
  const [localNotifications, setLocalNotifications] = useState<NotificationItem[]>([
    {
      id: 'notif-1',
      title: 'Campaign Completed',
      message: 'Discovery campaign "SaaS Tech Blogs Q4" finished with 34 high-relevance prospects.',
      type: 'SUCCESS',
      isRead: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    },
    {
      id: 'notif-2',
      title: 'Backlink Status Changed',
      message: 'Backlink from techradar.com is now verified as LIVE.',
      type: 'INFO',
      isRead: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    },
    {
      id: 'notif-3',
      title: 'Email Reply Received',
      message: 'Editor from marketingland.io replied to your guest post pitch.',
      type: 'SUCCESS',
      isRead: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    },
  ]);

  const query = useQuery({
    queryKey: ['notifications'],
    queryFn: async (): Promise<NotificationItem[]> => {
      try {
        const response = await apiClient.get<any>('/notifications');
        const payload = response.data;
        if (Array.isArray(payload)) return payload;
        if (payload?.data) {
          if (Array.isArray(payload.data)) return payload.data;
          if (Array.isArray(payload.data.notifications)) return payload.data.notifications;
        }
        if (Array.isArray(payload?.notifications)) return payload.notifications;
        return localNotifications;
      } catch {
        return localNotifications;
      }
    },
    refetchInterval: 30000,
  });

  const rawNotifications = query.data || localNotifications;
  const notifications: NotificationItem[] = Array.isArray(rawNotifications)
    ? rawNotifications
    : Array.isArray((rawNotifications as any)?.data?.notifications)
    ? (rawNotifications as any).data.notifications
    : Array.isArray((rawNotifications as any)?.notifications)
    ? (rawNotifications as any).notifications
    : Array.isArray((rawNotifications as any)?.data)
    ? (rawNotifications as any).data
    : localNotifications;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      try {
        await apiClient.patch(`/notifications/${id}/read`);
      } catch {
        // local update
      }
      return id;
    },
    onSuccess: (id) => {
      setLocalNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      queryClient.setQueryData<NotificationItem[]>(['notifications'], (old) =>
        Array.isArray(old) ? old.map((n) => (n.id === id ? { ...n, isRead: true } : n)) : []
      );
      setUnreadNotificationsCount(Math.max(0, unreadCount - 1));
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      try {
        await apiClient.post('/notifications/mark-all-read');
      } catch {
        // local update
      }
    },
    onSuccess: () => {
      setLocalNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      queryClient.setQueryData<NotificationItem[]>(['notifications'], (old) =>
        Array.isArray(old) ? old.map((n) => ({ ...n, isRead: true })) : []
      );
      setUnreadNotificationsCount(0);
    },
  });

  return {
    notifications,
    unreadCount,
    isLoading: query.isLoading,
    markAsRead: markAsReadMutation.mutate,
    markAllAsRead: markAllAsReadMutation.mutate,
  };
}
