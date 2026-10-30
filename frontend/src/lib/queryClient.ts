import { QueryClient, QueryCache, MutationCache } from '@tanstack/react-query';
import { toast } from 'sonner';

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error: any, query) => {
      // Don't show toast for silent queries or 401s handled by interceptor
      if (query.meta?.silent || error?.response?.status === 401) {
        return;
      }
      const message = error?.response?.data?.message || error?.message || 'Failed to fetch data';
      toast.error('Query Error', {
        description: message,
      });
    },
  }),
  mutationCache: new MutationCache({
    onError: (error: any, _variables, _context, mutation) => {
      if (mutation.meta?.silent || error?.response?.status === 401) {
        return;
      }
      const message = error?.response?.data?.message || error?.message || 'Action failed';
      toast.error('Operation Failed', {
        description: message,
      });
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 3, // 3 minutes
      gcTime: 1000 * 60 * 15,    // 15 minutes
      refetchOnWindowFocus: false,
      retry: (failureCount, error: any) => {
        if (error?.response?.status === 401 || error?.response?.status === 403 || error?.response?.status === 404) {
          return false;
        }
        return failureCount < 2;
      },
    },
    mutations: {
      retry: false,
    },
  },
});
