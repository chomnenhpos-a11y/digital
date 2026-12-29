import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customerAuthService } from '../../services/customerAuthService.js';
import { customerKeys } from './customerKeys.js';
import { useCustomerAuth } from '../../context/CustomerAuthContext.jsx';

export function useCustomerProfileQuery() {
  const { customer, isAuthenticated } = useCustomerAuth();
  const customerId = customer?.id ?? null;

  return useQuery({
    queryKey: customerKeys.profile(customerId),
    queryFn: ({ signal }) => customerAuthService.getProfile({ signal }),
    enabled: Boolean(isAuthenticated && customerId),
    placeholderData: customer ?? undefined,
    staleTime: 30_000,
    gcTime: 5 * 60 * 1000,
    retry: (failureCount, error) => {
      const status = error?.response?.status;
      if (status === 401 || status === 403 || status === 429) return false;
      return failureCount < 1;
    },
  });
}

export function useUpdateCustomerProfileMutation() {
  const queryClient = useQueryClient();
  const { updateProfile } = useCustomerAuth();

  return useMutation({
    retry: false,
    mutationFn: (payload) => updateProfile(payload),
    onSuccess: (updated) => {
      if (updated?.id) {
        queryClient.setQueryData(customerKeys.profile(updated.id), updated);
        queryClient.setQueryData(customerKeys.session(), updated);
        queryClient.invalidateQueries({ queryKey: customerKeys.profile(updated.id) });
      }
    },
  });
}
