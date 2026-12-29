import axiosClient from '../api/axiosClient.js';
import { API_ENDPOINTS } from '../api/endpoints.js';

export const stockTransactionService = {
  getStockTransactions: async (params = {}, config = {}) => {
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
      );
      const response = await axiosClient.get(API_ENDPOINTS.STOCK_TRANSACTIONS.GET_ALL, {
        params: cleanParams,
        ...config,
      });
      return response.data;
    } catch (error) {
      if (error.message !== 'canceled' && error.name !== 'CanceledError') {
        console.error('StockTransaction API Error [getStockTransactions]:', {
          status: error.response?.status,
          data: error.response?.data,
          message: error.message,
        });
      }
      throw error;
    }
  },

  getStockTransactionById: async (id, config = {}) => {
    try {
      const response = await axiosClient.get(
        API_ENDPOINTS.STOCK_TRANSACTIONS.GET_BY_ID(id),
        config
      );
      return response.data;
    } catch (error) {
      if (error.message !== 'canceled' && error.name !== 'CanceledError') {
        console.error('StockTransaction API Error [getStockTransactionById]:', {
          status: error.response?.status,
          data: error.response?.data,
          message: error.message,
        });
      }
      throw error;
    }
  },

  createStockTransaction: async (payload, { idempotencyKey } = {}) => {
    try {
      const headers = {};
      if (idempotencyKey) {
        headers['Idempotency-Key'] = idempotencyKey;
      }
      const response = await axiosClient.post(
        API_ENDPOINTS.STOCK_TRANSACTIONS.CREATE,
        payload,
        { headers }
      );
      return response.data;
    } catch (error) {
      console.error('StockTransaction API Error [createStockTransaction]:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },
};
