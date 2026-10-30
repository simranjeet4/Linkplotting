import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { authApi, LoginCredentials, RegisterData } from '../api/auth.api';
import { useAuthStore } from '../stores/authStore';

export function useAuth() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {
    user,
    isAuthenticated,
    currentOrganization,
    organizations,
    setAuth,
    setCurrentOrganization,
    logout: clearStore,
  } = useAuthStore();

  const loginMutation = useMutation({
    mutationFn: (credentials: LoginCredentials) => authApi.login(credentials),
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken, data.refreshToken, data.organizations || []);
      toast.success('Welcome back to LinkPlotting', {
        description: `Logged in as ${data.user.email}`,
      });
      navigate('/dashboard');
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message || 'Invalid email or password';
      toast.error('Authentication Failed', { description: msg });
    },
  });

  const registerMutation = useMutation({
    mutationFn: (data: RegisterData) => authApi.register(data),
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken, data.refreshToken, data.organizations || []);
      toast.success('Account Created Successfully', {
        description: 'Welcome to Softdeviser LinkPlotting!',
      });
      navigate('/dashboard');
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message || 'Failed to create account';
      toast.error('Registration Failed', { description: msg });
    },
  });

  const logout = () => {
    authApi.logout().catch(() => {});
    clearStore();
    queryClient.clear();
    toast.info('Logged out successfully');
    navigate('/login');
  };

  const userQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.getCurrentUser,
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 10,
  });

  return {
    user: userQuery.data || user,
    isAuthenticated,
    currentOrganization,
    organizations,
    login: loginMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    register: registerMutation.mutate,
    isRegistering: registerMutation.isPending,
    logout,
    setCurrentOrganization,
  };
}
