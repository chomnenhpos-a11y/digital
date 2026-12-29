export const stockTransactionKeys = {
  all: ['stock-transactions'],
  lists: () => [...stockTransactionKeys.all, 'list'],
  list: (params) => [...stockTransactionKeys.lists(), params],
  details: () => [...stockTransactionKeys.all, 'detail'],
  detail: (id) => [...stockTransactionKeys.details(), id],
};
