import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getSafeReturnPath,
  buildCustomerAuthPath,
  appendResumeCheckoutParam,
} from './utils/customerNavigation.js';

test('getSafeReturnPath rejects external origins, protocol-relative URLs, and auth/admin loops', () => {
  assert.equal(getSafeReturnPath('https://evil.com/phish', '/'), '/');
  assert.equal(getSafeReturnPath('//evil.com/phish', '/'), '/');
  assert.equal(getSafeReturnPath('javascript:alert(1)', '/'), '/');
  assert.equal(getSafeReturnPath('/admin/orders', '/'), '/');
  assert.equal(getSafeReturnPath('/login', '/'), '/');
  assert.equal(getSafeReturnPath('/customer/login', '/'), '/');
});

test('getSafeReturnPath preserves valid shop path and staff referral query', () => {
  assert.equal(
    getSafeReturnPath('/shop-a?staff_reff=abc123', '/'),
    '/shop-a?staff_reff=abc123'
  );
  assert.equal(
    getSafeReturnPath('/shop-a/products/42?staff_reff=abc123', '/'),
    '/shop-a/products/42?staff_reff=abc123'
  );
});

test('buildCustomerAuthPath and appendResumeCheckoutParam preserve shop and referral', () => {
  const loginUrl = buildCustomerAuthPath('/customer/login', {
    returnTo: '/shop-a?staff_reff=xyz',
    resumeCheckout: true,
  });
  assert.equal(
    loginUrl,
    '/customer/login?returnTo=%2Fshop-a%3Fstaff_reff%3Dxyz&resumeCheckout=1'
  );

  const resumed = appendResumeCheckoutParam('/shop-a?staff_reff=xyz');
  assert.equal(resumed, '/shop-a?staff_reff=xyz&resumeCheckout=1');
});
