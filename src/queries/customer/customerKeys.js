export const customerKeys = {
  all: ['customer'],
  session: () => [...customerKeys.all, 'session'],
  profile: (customerId) => [...customerKeys.all, 'profile', customerId ?? 'anonymous'],
  orders: (customerId) => [...customerKeys.all, 'orders', customerId ?? 'anonymous'],
  orderList: (customerId, params = {}) => [
    ...customerKeys.orders(customerId),
    'list',
    {
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 10,
      ...(params.shopCode ? { shopCode: String(params.shopCode) } : {}),
    },
  ],
  orderDetail: (customerId, orderId) => [
    ...customerKeys.orders(customerId),
    'detail',
    String(orderId ?? ''),
  ],
};
