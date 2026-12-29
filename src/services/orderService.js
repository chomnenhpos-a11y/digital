import axiosClient from '../api/axiosClient.js';
import { API_ENDPOINTS } from '../api/endpoints.js';
import { canDeleteOrder } from '../utils/orderRules.js';

export const orderService = {
  getOrders: async (params = {}, config = {}) => {
    try {
      const response = await axiosClient.get(API_ENDPOINTS.ORDERS.GET_ALL, { params, ...config });
      return response.data;
    } catch (error) {
      if (error.message !== 'canceled' && error.name !== 'CanceledError') {
        console.error('Order API Error [getOrders]:', {
          status: error.response?.status,
          data: error.response?.data,
          message: error.message,
        });
      }
      throw error;
    }
  },

  getOrder: async (id, config = {}) => {
    try {
      const response = await axiosClient.get(API_ENDPOINTS.ORDERS.GET_ONE(id), config);
      return response.data;
    } catch (error) {
      console.error('Order API Error [getOrder]:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },
  createPOSOrder: async (orderData, { idempotencyKey } = {}) => {
    try {
      const headers = {};
      if (idempotencyKey) {
        headers['Idempotency-Key'] = idempotencyKey;
      }
      const response = await axiosClient.post(API_ENDPOINTS.POS.CREATE, orderData, { headers });
      return response.data;
    } catch (error) {
      console.error('Order API Error [createPOSOrder]:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },
  createOnlineOrder: async (orderData, { idempotencyKey } = {}) => {
    try {
      const headers = {};
      if (idempotencyKey) {
        headers['Idempotency-Key'] = idempotencyKey;
      }
      const response = await axiosClient.post(API_ENDPOINTS.ONLINE.CREATE, orderData, { headers });
      return response.data;
    } catch (error) {
      console.error('Order API Error [createOnlineOrder]:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },
  addOrderPayment: async (id, paymentData, { idempotencyKey } = {}) => {
    try {
      const headers = {};
      if (idempotencyKey) {
        headers['Idempotency-Key'] = idempotencyKey;
      }
      const response = await axiosClient.post(
        API_ENDPOINTS.ORDERS.ADD_PAYMENT(id),
        paymentData,
        { headers }
      );
      return response.data;
    } catch (error) {
      console.error('Order API Error [addOrderPayment]:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },
  updateOrderStatus: async (id, status) => {
    try {
      const response = await axiosClient.patch(API_ENDPOINTS.ORDERS.UPDATE_STATUS(id), { status });
      return response.data;
    } catch (error) {
      console.error('Order API Error [updateOrderStatus]:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },
  createOrder: async (orderData) => {
    try {
      const response = await axiosClient.post(API_ENDPOINTS.ORDERS.CREATE, orderData);
      return response.data;
    } catch (error) {
      console.error('Order API Error [createOrder]:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },

  getProductSales: async ({ startDate, endDate } = {}, config = {}) => {
    try {
      const response = await axiosClient.post(
        API_ENDPOINTS.ORDERS.GET_PRODUCT_SALES(),
        { startDate, endDate },
        config
      );
      return response.data;
    } catch (error) {
      if (error.message !== 'canceled' && error.name !== 'CanceledError') {
        console.error('Order API Error [getProductSales]:', {
          status: error.response?.status,
          data: error.response?.data,
          message: error.message,
        });
      }
      throw error;
    }
  },

  updateOrder: async (id, orderData) => {
    try {
      const response = await axiosClient.put(
        API_ENDPOINTS.ORDERS.UPDATE(id),
        orderData
      );
      return response.data;
    } catch (error) {
      console.error('Order API Error [updateOrder]:', {
        status: error.response?.status,
        data: error.response?.data ? JSON.stringify(error.response?.data) : null,
        message: error.message,
      });
      throw error;
    }
  },

  updateStatuses: async (id, statuses) => {
    await orderService.updateOrder(id, statuses);

    const response = await orderService.getOrder(id);
    const savedOrder = response?.data?.data ?? response?.data ?? response;

    const matchesOrder = String(savedOrder?.id) === String(id);
    if (!matchesOrder || Object.entries(statuses).some(
      ([field, value]) => savedOrder?.[field] !== value,
    )) {
      const error = new Error('The selected delivery or payment status could not be confirmed. Refresh the order and try again.');
      if (matchesOrder) error.savedOrder = savedOrder;
      throw error;
    }

    return savedOrder;
  },

  updatePaymentStatus: (id, paymentStatus) =>
    orderService.updateStatuses(id, { paymentStatus }),

  deleteOrder: async (id) => {
    try {
      if (id == null || String(id).trim() === '') {
        throw new Error('An order ID is required.');
      }

      const currentResponse = await orderService.getOrder(id);
      const currentOrder = currentResponse?.data?.data ?? currentResponse?.data ?? currentResponse;

      if (String(currentOrder?.id) !== String(id) || !canDeleteOrder(currentOrder)) {
        const error = new Error('Only pending, unpaid orders can be deleted.');
        error.code = 'ORDER_DELETE_NOT_ALLOWED';
        throw error;
      }

      const response = await axiosClient.delete(API_ENDPOINTS.ORDERS.DELETE(id));
      if (response.data?.success === false || response.data?.error) {
        throw new Error(response.data?.message || response.data?.error || 'The order could not be deleted.');
      }
      return response.data;
    } catch (error) {
      console.error('Order API Error [deleteOrder]:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },
  sendTelegramNotification: async (message, chatId) => {
    try {
      const targetChatId = chatId || import.meta.env.VITE_TELEGRAM_CHAT_ID;

      if (!targetChatId) {
        console.warn('Telegram Chat ID is not configured');
        return;
      }

      const response = await fetch('/api/telegram/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chatId: String(targetChatId),
          text: message,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      const rawText = await response.text();
      if (!contentType.includes('application/json')) {
        throw new Error(`Telegram service returned an unexpected response (HTTP ${response.status}).`);
      }

      const data = rawText ? JSON.parse(rawText) : {};
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || `Telegram API Error: ${response.statusText}`);
      }

      return data;
    } catch (error) {
      console.error('Order API Error [sendTelegramNotification]:', error);
      throw error;
    }
  },
};
