import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { discoveryApi, LaunchCampaignDTO } from '../api/discovery.api';

export function useDiscoveryCampaigns(params?: { clientId?: string; status?: string }) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['discovery-campaigns', params],
    queryFn: () => discoveryApi.getCampaigns(params),
    refetchInterval: (query) => {
      // If any campaign is running, poll every 4 seconds
      const list = Array.isArray(query.state.data)
        ? query.state.data
        : (query.state.data as any)?.data && Array.isArray((query.state.data as any).data)
        ? (query.state.data as any).data
        : [];
      const hasRunning = list.some((c: any) => c.status === 'RUNNING' || c.status === 'QUEUED');
      return hasRunning ? 4000 : false;
    },
  });

  const launchMutation = useMutation({
    mutationFn: (data: LaunchCampaignDTO) => discoveryApi.launchCampaign(data),
    onSuccess: (campaign) => {
      queryClient.invalidateQueries({ queryKey: ['discovery-campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      toast.success('Discovery Campaign Launched', {
        description: `Campaign "${campaign.name}" is now running.`,
      });
    },
    onError: (err: any) => {
      toast.error('Failed to launch campaign', {
        description: err.response?.data?.message || err.message,
      });
    },
  });

  const rerunMutation = useMutation({
    mutationFn: (id: string) => discoveryApi.rerunCampaign(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discovery-campaigns'] });
      toast.success('Campaign re-queued for execution');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => discoveryApi.cancelCampaign(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discovery-campaigns'] });
      toast.info('Campaign canceled');
    },
  });

  return {
    campaigns: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    launchCampaign: launchMutation.mutateAsync,
    isLaunching: launchMutation.isPending,
    rerunCampaign: rerunMutation.mutateAsync,
    cancelCampaign: cancelMutation.mutateAsync,
  };
}

export function useDiscoveryDetail(campaignId?: string) {
  const query = useQuery({
    queryKey: ['discovery-campaign', campaignId],
    queryFn: () => (campaignId ? discoveryApi.getCampaignById(campaignId) : null),
    enabled: !!campaignId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'RUNNING' || status === 'QUEUED' ? 3000 : false;
    },
  });

  return {
    campaign: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
