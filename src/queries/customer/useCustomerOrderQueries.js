import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customerOrderService } from '../../services/customerOrderService.js';
import { customerKeys } from './customerKeys.js';
import { productKeys } from '../products/productKeys.js';
import { useCustomerAuth } from '../../context/CustomerAuthContext.jsx';

export function useCustomerOrdersQuery({ page = 1, limit = 10, shopCode = null } = {}) {
  const { customer, isAuthenticated } = useCustomerAuth();
  const customerId = customer?.id ?? null;

  return useQuery({
    queryKey: customerKeys.orderList(customerId, { page, limit, shopCode }),
    queryFn: async ({ signal }) => {
      const response = await customerOrderService.getOrders({ page, limit }, { signal });
      const list = Array.isArray(response?.data) ? response.data : [];
      const pagination = response?.pagination || {
        page,
        limit,
        total: list.length,
        totalPages: 1,
      };
      return { orders: list, pagination };
    },
    enabled: Boolean(isAuthenticated && customerId),
    staleTime: 30_000,
    gcTime: 5 * 60 * 1000,
    retry: (failureCount, error) => {
      const status = error?.response?.status;
      if (status === 401 || status === 403 || status === 429) return false;
      return failureCount < 1;
    },
  });
}

export function useCustomerOrderDetailQuery(orderId) {
  const { customer, isAuthenticated } = useCustomerAuth();
  const customerId = customer?.id ?? null;

  return useQuery({
    queryKey: customerKeys.orderDetail(customerId, orderId),
    queryFn: ({ signal }) => customerOrderService.getOrderById(orderId, { signal }),
    enabled: Boolean(isAuthenticated && customerId && orderId),
    staleTime: 30_000,
    gcTime: 5 * 60 * 1000,
    retry: (failureCount, error) => {
      const status = error?.response?.status;
      if (status === 401 || status === 403 || status === 404 || status === 429) return false;
      return failureCount < 1;
    },
  });
}

export function useCustomerOrderByNoQuery(orderNo) {
  const { customer, isAuthenticated } = useCustomerAuth();
  const customerId = customer?.id ?? null;

  return useQuery({
    queryKey: customerKeys.orderDetail(customerId, orderNo),
    queryFn: ({ signal }) => customerOrderService.getOrderByOrderNo(orderNo, { signal }),
    enabled: Boolean(isAuthenticated && customerId && orderNo),
    staleTime: 30_000,
    gcTime: 5 * 60 * 1000,
    retry: (failureCount, error) => {
      const status = error?.response?.status;
      if (status === 401 || status === 403 || status === 404 || status === 429) return false;
      return failureCount < 1;
    },
  });
}

export function useCreateCustomerOrderMutation() {
  const queryClient = useQueryClient();
  const { customer } = useCustomerAuth();

  return useMutation({
    retry: false,
    mutationFn: async ({ orderInput, idempotencyKey }) => {
      const response = await customerOrderService.createOrder(orderInput, { idempotencyKey });
      return response?.data ?? response;
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: customerKeys.orders(customer?.id) }),
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
      ]),
  });
}
