import { BacklinkOpportunity } from '../types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { opportunitiesApi } from '../api/opportunities.api';
import { OpportunityFilterParams, OpportunityStatus } from '../types';

export function useOpportunities(filters: OpportunityFilterParams) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['opportunities', filters],
    queryFn: () => opportunitiesApi.getOpportunities(filters),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: string; status: OpportunityStatus; notes?: string }) =>
      opportunitiesApi.updateStatus(id, status, notes),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['opportunity', updated.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`Opportunity marked as ${updated.status}`);
    },
  });

  const bulkUpdateStatusMutation = useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: OpportunityStatus }) =>
      opportunitiesApi.bulkUpdateStatus(ids, status),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`Updated ${variables.ids.length} opportunities to ${variables.status}`);
    },
  });

  const deleteOpportunityMutation = useMutation({
    mutationFn: (id: string) => opportunitiesApi.deleteOpportunity(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      toast.success('Opportunity removed');
    },
  });

  return {
    opportunities: (Array.isArray(query.data?.data)
      ? query.data!.data
      : Array.isArray(query.data)
      ? (query.data as any)
      : []) as BacklinkOpportunity[],
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    updateStatus: updateStatusMutation.mutateAsync,
    isUpdatingStatus: updateStatusMutation.isPending,
    bulkUpdateStatus: bulkUpdateStatusMutation.mutateAsync,
    isBulkUpdating: bulkUpdateStatusMutation.isPending,
    deleteOpportunity: deleteOpportunityMutation.mutateAsync,
  };
}

export function useOpportunityDetail(id?: string) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['opportunity', id],
    queryFn: () => (id ? opportunitiesApi.getOpportunityById(id) : null),
    enabled: !!id,
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ status, notes }: { status: OpportunityStatus; notes?: string }) =>
      opportunitiesApi.updateStatus(id!, status, notes),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['opportunity', id] });
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      toast.success(`Status updated to ${updated.status}`);
    },
  });

  return {
    opportunity: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    updateStatus: updateStatusMutation.mutateAsync,
    isUpdatingStatus: updateStatusMutation.isPending,
  };
}
