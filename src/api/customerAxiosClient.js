import axios from 'axios';

const axiosInstance = axios.create ? axios : (axios.default || axios);

const viteEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
const DEFAULT_API_URL = viteEnv.VITE_API_URL || '';
const DEFAULT_TIMEOUT = Number(viteEnv.VITE_TIMEOUT) || 10000;

const PROTECTED_METHODS = new Set(['post', 'put', 'patch', 'delete']);
const PUBLIC_CUSTOMER_AUTH_PATHS = new Set([
  'api/customer/auth/login',
  'api/customer/auth/register',
]);

let inMemoryCsrfToken = null;

export function setCustomerCsrfToken(token) {
  inMemoryCsrfToken = typeof token === 'string' && token.trim() ? token.trim() : null;
}

export function getCustomerCsrfToken() {
  return inMemoryCsrfToken;
}

export function clearCustomerCsrfToken() {
  inMemoryCsrfToken = null;
}

function getNormalizedPath(url) {
  if (!url || typeof url !== 'string') return '';
  return url.replace(/^\/+/, '').split('?')[0];
}

export function isTrustedApiTarget(requestUrl, baseURL) {
  if (!requestUrl || typeof requestUrl !== 'string') return true;
  if (!/^https?:\/\//i.test(requestUrl)) {
    return true;
  }
  if (!baseURL || typeof baseURL !== 'string') return false;
  try {
    return new URL(requestUrl).origin === new URL(baseURL).origin;
  } catch {
    return false;
  }
}

export function parseRetryAfterSeconds(headers) {
  if (!headers) return null;
  const raw =
    typeof headers.get === 'function'
      ? headers.get('retry-after')
      : headers['retry-after'] ?? headers['Retry-After'];
  if (raw == null || raw === '') return null;
  const asNum = Number(raw);
  if (Number.isFinite(asNum) && asNum >= 0) return Math.ceil(asNum);
  const asDate = Date.parse(String(raw));
  if (Number.isFinite(asDate)) {
    return Math.max(0, Math.ceil((asDate - Date.now()) / 1000));
  }
  return null;
}

export function createCustomerAxiosClient(customConfig = {}) {
  const client = axiosInstance.create({
    baseURL: DEFAULT_API_URL,
    timeout: DEFAULT_TIMEOUT,
    withCredentials: true,
    headers: {
      Accept: 'application/json',
    },
    ...customConfig,
  });

  client.interceptors.request.use(
    (config) => {
      // Never leak staff Bearer tokens into customer requests
      if (config.headers) {
        delete config.headers.Authorization;
        delete config.headers.authorization;
      }

      if (config.data instanceof FormData && config.headers) {
        delete config.headers['Content-Type'];
      }

      const method = String(config.method || 'get').toLowerCase();
      const normalizedPath = getNormalizedPath(config.url);
      const isPublicAuth = PUBLIC_CUSTOMER_AUTH_PATHS.has(normalizedPath);

      if (
        PROTECTED_METHODS.has(method) &&
        !isPublicAuth &&
        inMemoryCsrfToken &&
        isTrustedApiTarget(config.url, config.baseURL || DEFAULT_API_URL)
      ) {
        config.headers = config.headers || {};
        config.headers['X-CSRF-Token'] = inMemoryCsrfToken;
      }

      return config;
    },
    (error) => Promise.reject(error)
  );

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error?.response?.status;

      if (status === 401) {
        clearCustomerCsrfToken();
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          window.dispatchEvent(
            new CustomEvent('customer:unauthorized', {
              detail: {
                code: error?.response?.data?.code || 'CUSTOMER_UNAUTHORIZED',
                url: error?.config?.url || '',
              },
            })
          );
        }
      }

      if (status === 429) {
        const retryAfterSeconds = parseRetryAfterSeconds(error?.response?.headers);
        if (retryAfterSeconds !== null) {
          error.retryAfterSeconds = retryAfterSeconds;
        }
      }

      return Promise.reject(error);
    }
  );

  return client;
}

const customerAxiosClient = createCustomerAxiosClient();

export default customerAxiosClient;
