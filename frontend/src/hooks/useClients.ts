import { Client } from '../types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { clientsApi, CreateClientDTO, UpdateClientDTO } from '../api/clients.api';
import { useAppStore } from '../stores/appStore';

export function useClients(params?: { search?: string; status?: string; industry?: string }) {
  const queryClient = useQueryClient();
  const { selectedClientId, setSelectedClientId } = useAppStore();

  const clientsQuery = useQuery({
    queryKey: ['clients', params],
    queryFn: () => clientsApi.getClients(params),
  });

  const selectedClient = clientsQuery.data?.find((c) => c.id === selectedClientId) || null;

  const createClientMutation = useMutation({
    mutationFn: (data: CreateClientDTO) => clientsApi.createClient(data),
    onSuccess: (newClient) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      setSelectedClientId(newClient.id);
      toast.success('Client Created', {
        description: `Successfully onboarded ${newClient.name}`,
      });
    },
    onError: (err: any) => {
      toast.error('Failed to create client', {
        description: err.response?.data?.message || err.message,
      });
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateClientDTO }) =>
      clientsApi.updateClient(id, data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['client', updated.id] });
      toast.success('Client updated successfully');
    },
  });

  const deleteClientMutation = useMutation({
    mutationFn: (id: string) => clientsApi.deleteClient(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      if (selectedClientId === id) {
        setSelectedClientId(null);
      }
      toast.success('Client deleted');
    },
  });

  const analyzeWebsiteMutation = useMutation({
    mutationFn: (clientId: string) => clientsApi.analyzeWebsite(clientId),
    onSuccess: (_, clientId) => {
      queryClient.invalidateQueries({ queryKey: ['client', clientId] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast.success('AI Analysis Completed', {
        description: 'Client profile and linkable assets have been refreshed.',
      });
    },
  });

  return {
    clients: (Array.isArray(clientsQuery.data)
      ? clientsQuery.data
      : Array.isArray((clientsQuery.data as any)?.data)
      ? (clientsQuery.data as any).data
      : []) as Client[],
    isLoading: clientsQuery.isLoading,
    isError: clientsQuery.isError,
    error: clientsQuery.error,
    refetch: clientsQuery.refetch,
    selectedClientId,
    selectedClient,
    setSelectedClientId,
    createClient: createClientMutation.mutateAsync,
    isCreating: createClientMutation.isPending,
    updateClient: updateClientMutation.mutateAsync,
    isUpdating: updateClientMutation.isPending,
    deleteClient: deleteClientMutation.mutateAsync,
    isDeleting: deleteClientMutation.isPending,
    analyzeWebsite: analyzeWebsiteMutation.mutateAsync,
    isAnalyzing: analyzeWebsiteMutation.isPending,
  };
}

export function useClientDetail(clientId?: string) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['client', clientId],
    queryFn: () => (clientId ? clientsApi.getClientById(clientId) : null),
    enabled: !!clientId,
  });

  const addKeywordMutation = useMutation({
    mutationFn: ({ keyword, isPrimary }: { keyword: string; isPrimary?: boolean }) =>
      clientsApi.addKeyword(clientId!, keyword, isPrimary),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client', clientId] });
      toast.success('Keyword added');
    },
  });

  const removeKeywordMutation = useMutation({
    mutationFn: (keyword: string) => clientsApi.removeKeyword(clientId!, keyword),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client', clientId] });
      toast.success('Keyword removed');
    },
  });

  const addCompetitorMutation = useMutation({
    mutationFn: (domain: string) => clientsApi.addCompetitor(clientId!, domain),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client', clientId] });
      toast.success('Competitor added');
    },
  });

  const removeCompetitorMutation = useMutation({
    mutationFn: (domain: string) => clientsApi.removeCompetitor(clientId!, domain),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client', clientId] });
      toast.success('Competitor removed');
    },
  });

  const addTargetUrlMutation = useMutation({
    mutationFn: (targetUrl: { url: string; label: string }) =>
      clientsApi.addTargetUrl(clientId!, targetUrl),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client', clientId] });
      toast.success('Target URL added');
    },
  });

  return {
    client: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    addKeyword: addKeywordMutation.mutateAsync,
    removeKeyword: removeKeywordMutation.mutateAsync,
    addCompetitor: addCompetitorMutation.mutateAsync,
    removeCompetitor: removeCompetitorMutation.mutateAsync,
    addTargetUrl: addTargetUrlMutation.mutateAsync,
  };
}
