import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCheckoutPayment,
  calculateAdditionalPayment,
  buildStaffPosOrderPayload,
  buildStaffOnlineOrderPayload,
  buildAdditionalPaymentPayload,
} from './paymentMath.js';

test('Total 40.50, paid 20.00 -> Partial, remaining 20.50', () => {
  const result = calculateCheckoutPayment({
    totalAmount: 40.5,
    receivedAmount: 20.0,
    paymentMethod: 'cash',
  });

  assert.equal(result.appliedAmount, 20.0);
  assert.equal(result.remainingAmount, 20.5);
  assert.equal(result.changeAmount, 0);
  assert.equal(result.nextPaymentStatus, 'Partial');
  assert.equal(result.isOverpayment, false);
});

test('Additional payment 20.50 on total 40.50 with 20.00 already paid -> Paid, remaining 0.00', () => {
  const result = calculateAdditionalPayment({
    totalAmount: 40.5,
    alreadyPaidAmount: 20.0,
    receivedAmount: 20.5,
    paymentMethod: 'cash',
    existingPaymentMethod: 'cash',
  });

  assert.equal(result.appliedAmount, 20.5);
  assert.equal(result.remainingAfter, 0);
  assert.equal(result.changeAmount, 0);
  assert.equal(result.nextPaymentStatus, 'Paid');
  assert.equal(result.lockedMethod, 'cash');
});

test('Cash 50.00 for total 40.50 -> applied 40.50, change 9.50, Paid', () => {
  const result = calculateCheckoutPayment({
    totalAmount: 40.5,
    receivedAmount: 50.0,
    paymentMethod: 'cash',
  });

  assert.equal(result.appliedAmount, 40.5);
  assert.equal(result.changeAmount, 9.5);
  assert.equal(result.remainingAmount, 0);
  assert.equal(result.nextPaymentStatus, 'Paid');
  assert.equal(result.isOverpayment, false);
});

test('KHQR and bank_transfer prevent overpayment', () => {
  const khqr = calculateCheckoutPayment({
    totalAmount: 40.5,
    receivedAmount: 50.0,
    paymentMethod: 'khqr',
  });
  assert.equal(khqr.isOverpayment, true);

  const bank = calculateAdditionalPayment({
    totalAmount: 40.5,
    alreadyPaidAmount: 20.0,
    receivedAmount: 25.0,
    paymentMethod: 'bank_transfer',
    existingPaymentMethod: 'bank_transfer',
  });
  assert.equal(bank.isOverpayment, true);
});

test('Additional payment enforces single-method rule when previously paid', () => {
  const result = calculateAdditionalPayment({
    totalAmount: 40.5,
    alreadyPaidAmount: 20.0,
    receivedAmount: 20.5,
    paymentMethod: 'cash',
    existingPaymentMethod: 'khqr',
  });

  assert.equal(result.lockedMethod, 'khqr');
  assert.equal(result.effectiveMethod, 'khqr');
});

test('buildStaffPosOrderPayload omits delivery fields and paymentMethod when unpaid', () => {
  const unpaid = buildStaffPosOrderPayload({
    items: [{ id: 1, quantity: 2, price: 999 }],
    paidAmount: 0,
    paymentMethod: 'cash',
  });

  assert.deepEqual(unpaid, {
    items: [{ productId: 1, quantity: 2 }],
    paidAmount: 0,
  });
  assert.equal('paymentMethod' in unpaid, false);
  assert.equal('customerAddress' in unpaid, false);
  assert.equal('deliveryProviderId' in unpaid, false);
  assert.equal('deliveryFee' in unpaid, false);
});

test('buildStaffOnlineOrderPayload sends only allowed fields without price or status overrides', () => {
  const payload = buildStaffOnlineOrderPayload({
    items: [
      { id: 10, quantity: 1, price: 5 },
      { id: 10, quantity: 2, price: 5 },
    ],
    customerPhone: '+85512345678',
    customerAddress: 'Phnom Penh',
    deliveryProviderId: '3',
    paidAmount: 20,
    paymentMethod: 'khqr',
  });

  assert.deepEqual(payload, {
    items: [{ productId: 10, quantity: 3 }],
    customerPhone: '+85512345678',
    customerAddress: 'Phnom Penh',
    deliveryProviderId: 3,
    paidAmount: 20,
    paymentMethod: 'khqr',
  });
});

test('buildAdditionalPaymentPayload sends only paymentMethod and new amount', () => {
  const payload = buildAdditionalPaymentPayload({
    paymentMethod: 'cash',
    amount: 20.5,
  });

  assert.deepEqual(payload, {
    paymentMethod: 'cash',
    amount: 20.5,
  });
});
