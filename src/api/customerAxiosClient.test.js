import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCustomerAxiosClient,
  setCustomerCsrfToken,
  getCustomerCsrfToken,
  clearCustomerCsrfToken,
  isTrustedApiTarget,
  parseRetryAfterSeconds,
} from './customerAxiosClient.js';

test('isTrustedApiTarget allows relative URLs and same-origin URLs only', () => {
  assert.equal(isTrustedApiTarget('api/customer/orders', 'http://localhost:3000'), true);
  assert.equal(
    isTrustedApiTarget('http://localhost:3000/api/customer/orders', 'http://localhost:3000'),
    true
  );
  assert.equal(
    isTrustedApiTarget('https://evil.example/api/customer/orders', 'http://localhost:3000'),
    false
  );
});

test('parseRetryAfterSeconds handles numeric seconds cleanly', () => {
  assert.equal(parseRetryAfterSeconds({ 'retry-after': '45' }), 45);
  assert.equal(parseRetryAfterSeconds({ 'Retry-After': '12.2' }), 13);
  assert.equal(parseRetryAfterSeconds({}), null);
});

test('customerAxiosClient uses withCredentials, attaches CSRF only on protected mutations, and strips Authorization', async () => {
  const captured = [];
  const client = createCustomerAxiosClient({
    baseURL: 'http://localhost:3000',
    adapter: async (config) => {
      captured.push({
        method: config.method,
        url: config.url,
        withCredentials: config.withCredentials,
        headers: { ...config.headers },
      });
      return {
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    },
  });

  setCustomerCsrfToken('csrf-secret-123');
  assert.equal(getCustomerCsrfToken(), 'csrf-secret-123');

  // Protected POST must include X-CSRF-Token and strip Authorization
  await client.post(
    'api/customer/orders',
    { shopCode: 'shop-a' },
    { headers: { Authorization: 'Bearer staff-token-should-never-leak' } }
  );

  // GET must NOT attach X-CSRF-Token
  await client.get('api/customer/orders');

  // Public login POST must NOT attach X-CSRF-Token
  await client.post('api/customer/auth/login', { email: 'a@b.com', password: 'x' });

  assert.equal(captured[0].withCredentials, true);
  assert.equal(captured[0].headers['X-CSRF-Token'], 'csrf-secret-123');
  assert.equal(captured[0].headers.Authorization, undefined);

  assert.equal(captured[1].headers['X-CSRF-Token'], undefined);
  assert.equal(captured[2].headers['X-CSRF-Token'], undefined);

  clearCustomerCsrfToken();
  assert.equal(getCustomerCsrfToken(), null);
});

test('customerAxiosClient clears CSRF on 401 and attaches retryAfterSeconds on 429', async () => {
  setCustomerCsrfToken('csrf-to-clear');

  const client401 = createCustomerAxiosClient({
    baseURL: 'http://localhost:3000',
    adapter: async (config) => {
      const err = new Error('Unauthorized');
      err.config = config;
      err.response = {
        status: 401,
        data: { code: 'INVALID_CUSTOMER_SESSION' },
        headers: {},
      };
      throw err;
    },
  });

  await assert.rejects(() => client401.get('api/customer/auth/me'));
  assert.equal(getCustomerCsrfToken(), null);

  const client429 = createCustomerAxiosClient({
    baseURL: 'http://localhost:3000',
    adapter: async (config) => {
      const err = new Error('Too Many Requests');
      err.config = config;
      err.response = {
        status: 429,
        data: { code: 'RATE_LIMITED' },
        headers: { 'retry-after': '30' },
      };
      throw err;
    },
  });

  try {
    await client429.post('api/customer/auth/login', {});
    assert.fail('Expected 429 rejection');
  } catch (err) {
    assert.equal(err.retryAfterSeconds, 30);
  }
});
