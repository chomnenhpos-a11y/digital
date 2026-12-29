import customerAxiosClient, {
  clearCustomerCsrfToken,
  setCustomerCsrfToken,
} from '../api/customerAxiosClient.js';
import { API_ENDPOINTS } from '../api/endpoints.js';

export function normalizeCustomerEmail(email) {
  if (typeof email !== 'string') return '';
  return email.trim().toLowerCase();
}

export function extractCustomerErrorMessage(error, fallback = 'Request failed') {
  const data = error?.response?.data;
  if (typeof data?.error === 'string' && data.error.trim()) return data.error;
  if (typeof data?.message === 'string' && data.message.trim()) return data.message;
  if (typeof error?.message === 'string' && error.message.trim()) return error.message;
  return fallback;
}

export const customerAuthService = {
  register: async ({ name, email, phone, password, address }) => {
    const payload = {
      name: String(name || '').trim(),
      email: normalizeCustomerEmail(email),
      password: String(password || ''),
    };

    const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';
    if (trimmedPhone) {
      payload.phone = trimmedPhone;
    }

    const trimmedAddress = typeof address === 'string' ? address.trim() : '';
    if (trimmedAddress) {
      payload.address = trimmedAddress;
    }

    const response = await customerAxiosClient.post(API_ENDPOINTS.CUSTOMER.REGISTER, payload);
    return response.data;
  },

  login: async ({ email, password }) => {
    const payload = {
      email: normalizeCustomerEmail(email),
      password: String(password || ''),
    };

    const response = await customerAxiosClient.post(API_ENDPOINTS.CUSTOMER.LOGIN, payload);
    const body = response.data || {};
    if (body.csrfToken) {
      setCustomerCsrfToken(body.csrfToken);
    }
    return {
      customer: body.data || null,
      csrfToken: body.csrfToken || null,
      expiresAt: body.expiresAt || null,
      message: body.message || '',
    };
  },

  me: async (config = {}) => {
    const response = await customerAxiosClient.get(API_ENDPOINTS.CUSTOMER.ME, config);
    const body = response.data || {};
    if (body.csrfToken) {
      setCustomerCsrfToken(body.csrfToken);
    }
    return {
      customer: body.data || null,
      csrfToken: body.csrfToken || null,
    };
  },

  logout: async () => {
    try {
      const response = await customerAxiosClient.post(API_ENDPOINTS.CUSTOMER.LOGOUT, {});
      return response.data;
    } finally {
      clearCustomerCsrfToken();
    }
  },

  getProfile: async (config = {}) => {
    const response = await customerAxiosClient.get(API_ENDPOINTS.CUSTOMER.PROFILE, config);
    return response.data?.data ?? response.data;
  },

  updateProfile: async ({ name, phone, address, profile, profileFile }) => {
    if (profileFile instanceof File || profileFile instanceof Blob) {
      const formData = new FormData();
      if (name !== undefined) formData.append('name', String(name).trim());
      if (phone !== undefined) formData.append('phone', String(phone).trim());
      if (address !== undefined) {
        formData.append('address', typeof address === 'string' ? address.trim() : '');
      }
      formData.append('profile', profileFile);

      const response = await customerAxiosClient.patch(API_ENDPOINTS.CUSTOMER.PROFILE, formData);
      return response.data?.data ?? response.data;
    }

    const payload = {};
    if (name !== undefined) payload.name = String(name).trim();
    if (phone !== undefined) payload.phone = String(phone).trim();
    if (address !== undefined) {
      const trimmed = typeof address === 'string' ? address.trim() : '';
      payload.address = trimmed || null;
    }
    if (profile !== undefined) {
      const trimmed = typeof profile === 'string' ? profile.trim() : '';
      payload.profile = trimmed || null;
    }

    const response = await customerAxiosClient.patch(API_ENDPOINTS.CUSTOMER.PROFILE, payload);
    return response.data?.data ?? response.data;
  },

  changePassword: async ({ currentPassword, newPassword }) => {
    const payload = {
      currentPassword: String(currentPassword || ''),
      newPassword: String(newPassword || ''),
    };
    const response = await customerAxiosClient.patch(
      API_ENDPOINTS.CUSTOMER.CHANGE_PASSWORD,
      payload
    );
    clearCustomerCsrfToken();
    return response.data;
  },
};
