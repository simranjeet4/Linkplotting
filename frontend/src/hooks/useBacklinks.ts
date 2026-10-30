import { AcquiredBacklink } from '../types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { backlinksApi, CreateBacklinkDTO } from '../api/backlinks.api';
import { BacklinkStatus } from '../types';

export function useBacklinks(params?: { clientId?: string; status?: BacklinkStatus | 'ALL'; search?: string }) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['backlinks', params],
    queryFn: () => backlinksApi.getBacklinks(params),
  });

  const addBacklinkMutation = useMutation({
    mutationFn: (data: CreateBacklinkDTO) => backlinksApi.addBacklink(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backlinks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Backlink added to monitoring');
    },
  });

  const verifyMutation = useMutation({
    mutationFn: (id: string) => backlinksApi.verifyBacklink(id),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['backlinks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`Verification complete: Status is ${updated.status}`);
    },
  });

  const bulkVerifyMutation = useMutation({
    mutationFn: (ids?: string[]) => backlinksApi.bulkVerify(ids),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['backlinks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Bulk verification finished', {
        description: `Verified ${result.verifiedCount} backlinks. ${result.liveCount} live, ${result.lostCount} lost.`,
      });
    },
  });

  const deleteBacklinkMutation = useMutation({
    mutationFn: (id: string) => backlinksApi.deleteBacklink(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backlinks'] });
      toast.success('Backlink removed from monitoring');
    },
  });

  return {
    backlinks: (Array.isArray(query.data)
      ? query.data
      : Array.isArray((query.data as any)?.data)
      ? (query.data as any).data
      : []) as AcquiredBacklink[],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    addBacklink: addBacklinkMutation.mutateAsync,
    isAdding: addBacklinkMutation.isPending,
    verifyBacklink: verifyMutation.mutateAsync,
    isVerifying: verifyMutation.isPending,
    bulkVerify: bulkVerifyMutation.mutateAsync,
    isBulkVerifying: bulkVerifyMutation.isPending,
    deleteBacklink: deleteBacklinkMutation.mutateAsync,
  };
}
