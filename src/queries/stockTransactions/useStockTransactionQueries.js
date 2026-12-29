import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { stockTransactionService } from '../../services/stockTransactionService.js';
import { stockTransactionKeys } from './stockTransactionKeys.js';
import { productKeys } from '../products/productKeys.js';

export function useStockTransactionsQuery(params = {}) {
  return useQuery({
    queryKey: stockTransactionKeys.list(params),
    queryFn: async ({ signal }) => {
      const response = await stockTransactionService.getStockTransactions(params, { signal });
      return {
        transactions: Array.isArray(response?.data) ? response.data : [],
        pagination: response?.pagination || {
          page: Number(params.page) || 1,
          limit: Number(params.limit) || 20,
          total: 0,
          totalPages: 0,
        },
        count: Number(response?.count || 0),
      };
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useStockTransactionDetailQuery(id) {
  return useQuery({
    queryKey: stockTransactionKeys.detail(id),
    queryFn: async ({ signal }) => {
      const response = await stockTransactionService.getStockTransactionById(id, { signal });
      return response?.data ?? response ?? null;
    },
    enabled: Boolean(id),
    staleTime: 60 * 1000,
  });
}

export function useCreateStockTransactionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: async ({ payload, idempotencyKey }) => {
      const response = await stockTransactionService.createStockTransaction(payload, {
        idempotencyKey,
      });
      return response?.data ?? response;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: stockTransactionKeys.all }),
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
      ]),
  });
}
