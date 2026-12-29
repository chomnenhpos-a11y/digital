export const API_ENDPOINTS = {
    USERS: {
        LOGIN: 'api/auth/login',
        REGISTER: 'api/users',
        GET_ALL: 'api/users',
        UPDATE: (id) => `api/users?id=${id}`,
        DELETE: (id) => `api/users?id=${id}`,
        DETAIL: (id) => `api/users?id=${id}`,
    },
    CATEGORIES: {
        GET_ALL: 'api/categories',
        CREATE: 'api/categories',
        UPDATE: (id) => `api/categories?id=${id}`,
        DELETE: (id) => `api/categories?id=${id}`,
    },
    PRODUCTS: {
        GET_ALL: 'api/products',
        CREATE: 'api/products',
        UPDATE: (id) => `api/products?id=${id}`,
        DELETE: 'api/products',
    },
    STOCK_TRANSACTIONS: {
        GET_ALL: 'api/stock-transactions',
        GET_BY_ID: (id) => `api/stock-transactions/${id}`,
        CREATE: 'api/stock-transactions',
    },
    ORDERS: {
        GET_ALL: 'api/orders',
        GET_ONE: (id) => `api/orders?id=${id}`,
        GET_BY_ID: (id) => `api/orders/${id}`,
        CREATE: 'api/orders',
        UPDATE: (id) => `api/orders?id=${id}`,
        UPDATE_BY_ID: (id) => `api/orders/${id}`,
        UPDATE_STATUS: (id) => `api/orders/${id}/status`,
        ADD_PAYMENT: (id) => `api/orders/${id}/payments`,
        DELETE: (id) => `api/orders?id=${id}`,
        GET_PRODUCT_SALES: () => `api/orders?type=product-sales`,
    },
    POS: {
        CREATE: 'api/pos/orders',
    },
    ONLINE: {
        CREATE: 'api/online/orders',
    },
    CUSTOMER: {
        REGISTER: 'api/customer/auth/register',
        LOGIN: 'api/customer/auth/login',
        LOGOUT: 'api/customer/auth/logout',
        ME: 'api/customer/auth/me',
        CHANGE_PASSWORD: 'api/customer/auth/change-password',
        PROFILE: 'api/customer/profile',
        ORDERS: 'api/customer/orders',
        ORDER_DETAIL: (id) => `api/customer/orders?id=${id}`,
    },
    SLIDES: {
        GET_ALL: 'api/promotions',
        CREATE: 'api/promotions',
        UPDATE: (id) => `api/promotions?id=${id}`,
    },
    UPLOAD: 'api/upload',
    SETTINGS: {
        GET_ALL: 'api/settings',
        CREATE: 'api/settings/register',
        UPDATE: (id) => `api/settings?id=${id}`,
        FORGOT_PASSWORD: 'api/settings/forgot-password',
        RESET_PASSWORD: 'api/settings/reset-password',
        SHARE_LINK: 'api/settings/share-link',
    },
    DELIVERY_PROVIDERS: {
        GET_ALL: 'api/delivery-providers',
        CREATE: 'api/delivery-providers',
        UPDATE: (id) => `api/delivery-providers?id=${id}`
    },
    TELEGRAM_SCHEDULES: {
        BASE: 'api/telegram-report-schedules',
        STATUS: 'api/telegram-report-schedules/status',
        TEST: 'api/telegram-report-schedules/test',
    },
};
