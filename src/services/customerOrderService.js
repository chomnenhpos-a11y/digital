import customerAxiosClient from '../api/customerAxiosClient.js';
import { API_ENDPOINTS } from '../api/endpoints.js';

export function generateIdempotencyKey(prefix = 'ord') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  const rand = Math.random().toString(36).slice(2, 12);
  return `${prefix}-${Date.now()}-${rand}`;
}

/**
 * Builds a strict storefront customer order payload matching POST /api/customer/orders.
 * Allowed fields ONLY: shopCode, deliveryProviderId, customerPhone, customerAddress, customerName?, items[{ productId, quantity }].
 * Never sends client price overrides, totals, deliveryFee, status, paymentStatus, settingId, or saleBy.
 */
export function buildStorefrontOrderPayload({
  shopCode,
  deliveryProviderId,
  customerPhone,
  customerAddress,
  customerName,
  saleBy,
  items,
}) {
  const mergedItems = new Map();
  for (const item of items || []) {
    const productId = Number(item?.productId ?? item?.id);
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(productId) || productId <= 0) continue;
    if (!Number.isInteger(quantity) || quantity <= 0) continue;
    mergedItems.set(productId, (mergedItems.get(productId) || 0) + quantity);
  }

  const normalizedItems = Array.from(mergedItems.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));

  const payload = {
    shopCode: String(shopCode || '').trim(),
    deliveryProviderId: Number(deliveryProviderId),
    customerPhone: String(customerPhone || '').trim(),
    customerAddress: String(customerAddress || '').trim(),
    items: normalizedItems,
  };

  const trimmedName = typeof customerName === 'string' ? customerName.trim() : '';
  if (trimmedName) {
    payload.customerName = trimmedName;
  }

  const resolvedSaleBy = Number(saleBy);
  if (Number.isInteger(resolvedSaleBy) && resolvedSaleBy > 0) {
    payload.saleBy = resolvedSaleBy;
  }

  return payload;
}

export const customerOrderService = {
  createOrder: async (orderInput, { idempotencyKey } = {}) => {
    const payload = buildStorefrontOrderPayload(orderInput);
    const headers = {};
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    const response = await customerAxiosClient.post(API_ENDPOINTS.CUSTOMER.ORDERS, payload, {
      headers,
    });
    return response.data;
  },

  getOrders: async ({ page = 1, limit = 10 } = {}, config = {}) => {
    const response = await customerAxiosClient.get(API_ENDPOINTS.CUSTOMER.ORDERS, {
      params: { page, limit },
      ...config,
    });
    return response.data;
  },

  getOrderById: async (orderId, config = {}) => {
    const response = await customerAxiosClient.get(
      API_ENDPOINTS.CUSTOMER.ORDER_DETAIL(orderId),
      config
    );
    return response.data?.data ?? response.data;
  },

  getOrderByOrderNo: async (orderNo, config = {}) => {
    const response = await customerAxiosClient.get(
      API_ENDPOINTS.CUSTOMER.ORDER_DETAIL_BY_NO(orderNo),
      config
    );
    return response.data?.data ?? response.data;
  },
};
