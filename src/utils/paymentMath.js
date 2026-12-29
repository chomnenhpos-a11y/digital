export const ALLOWED_PAYMENT_METHODS = ['cash', 'khqr', 'bank_transfer'];

export function toCents(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function fromCents(cents) {
  if (!Number.isFinite(cents)) return 0;
  return Number((cents / 100).toFixed(2));
}

export function normalizeMoneyInput(value) {
  if (value === '' || value === null || value === undefined) return 0;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return fromCents(toCents(num));
}

/**
 * Decimal-safe calculation for initial checkout payment (POS or Online).
 */
export function calculateCheckoutPayment({
  totalAmount = 0,
  receivedAmount = 0,
  paymentMethod = 'cash',
}) {
  const totalCents = Math.max(0, toCents(totalAmount));
  const receivedCents = Math.max(0, toCents(receivedAmount));
  const method = ALLOWED_PAYMENT_METHODS.includes(paymentMethod) ? paymentMethod : 'cash';

  if (receivedCents === 0) {
    return {
      totalAmount: fromCents(totalCents),
      receivedAmount: 0,
      appliedAmount: 0,
      remainingAmount: fromCents(totalCents),
      changeAmount: 0,
      isOverpayment: false,
      nextPaymentStatus: totalCents === 0 ? 'Paid' : 'Unpaid',
    };
  }

  const isCash = method === 'cash';
  const isOverpayment = !isCash && receivedCents > totalCents;
  const appliedCents = Math.min(receivedCents, totalCents);
  const remainingCents = Math.max(0, totalCents - appliedCents);
  const changeCents = isCash ? Math.max(0, receivedCents - totalCents) : 0;

  let nextPaymentStatus = 'Unpaid';
  if (appliedCents > 0 && remainingCents === 0) {
    nextPaymentStatus = 'Paid';
  } else if (appliedCents > 0 && remainingCents > 0) {
    nextPaymentStatus = 'Partial';
  }

  return {
    totalAmount: fromCents(totalCents),
    receivedAmount: fromCents(receivedCents),
    appliedAmount: fromCents(appliedCents),
    remainingAmount: fromCents(remainingCents),
    changeAmount: fromCents(changeCents),
    isOverpayment,
    nextPaymentStatus,
  };
}

/**
 * Decimal-safe calculation for additional payment on an existing order.
 * Enforces single-method rule when order already has a confirmed payment.
 */
export function calculateAdditionalPayment({
  totalAmount = 0,
  alreadyPaidAmount = 0,
  receivedAmount = 0,
  paymentMethod = 'cash',
  existingPaymentMethod = null,
}) {
  const totalCents = Math.max(0, toCents(totalAmount));
  const alreadyPaidCents = Math.max(0, toCents(alreadyPaidAmount));
  const currentRemainingCents = Math.max(0, totalCents - alreadyPaidCents);
  const receivedCents = Math.max(0, toCents(receivedAmount));

  const lockedMethod =
    alreadyPaidCents > 0 &&
    existingPaymentMethod &&
    ALLOWED_PAYMENT_METHODS.includes(existingPaymentMethod)
      ? existingPaymentMethod
      : null;

  const effectiveMethod = lockedMethod || (
    ALLOWED_PAYMENT_METHODS.includes(paymentMethod) ? paymentMethod : 'cash'
  );

  const isCash = effectiveMethod === 'cash';
  const isOverpayment = !isCash && receivedCents > currentRemainingCents;
  const appliedCents = Math.min(receivedCents, currentRemainingCents);
  const remainingAfterCents = Math.max(0, currentRemainingCents - appliedCents);
  const changeCents = isCash ? Math.max(0, receivedCents - currentRemainingCents) : 0;

  let nextPaymentStatus = 'Unpaid';
  if (alreadyPaidCents + appliedCents >= totalCents && totalCents > 0) {
    nextPaymentStatus = 'Paid';
  } else if (alreadyPaidCents + appliedCents > 0) {
    nextPaymentStatus = 'Partial';
  }

  return {
    totalAmount: fromCents(totalCents),
    alreadyPaidAmount: fromCents(alreadyPaidCents),
    currentRemaining: fromCents(currentRemainingCents),
    receivedAmount: fromCents(receivedCents),
    appliedAmount: fromCents(appliedCents),
    remainingAfter: fromCents(remainingAfterCents),
    changeAmount: fromCents(changeCents),
    lockedMethod,
    effectiveMethod,
    isOverpayment,
    nextPaymentStatus,
  };
}

function normalizeOrderItems(items) {
  const merged = new Map();
  for (const item of items || []) {
    const productId = Number(item?.productId ?? item?.id);
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(productId) || productId <= 0) continue;
    if (!Number.isInteger(quantity) || quantity <= 0) continue;
    merged.set(productId, (merged.get(productId) || 0) + quantity);
  }
  return Array.from(merged.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

/**
 * Strict payload builder for POST /api/pos/orders.
 * Allowed fields ONLY: items, paidAmount?, paymentMethod?, customerPhone?, customerName?.
 * Omits paymentMethod when paidAmount === 0 (required by backend validator).
 */
export function buildStaffPosOrderPayload({
  items,
  paidAmount = 0,
  paymentMethod = null,
  customerPhone = null,
  customerName = null,
}) {
  const safePaid = normalizeMoneyInput(paidAmount);
  const payload = {
    items: normalizeOrderItems(items),
    paidAmount: safePaid,
  };

  if (safePaid > 0) {
    payload.paymentMethod = paymentMethod;
  }

  const trimmedPhone = typeof customerPhone === 'string' ? customerPhone.trim() : '';
  if (trimmedPhone) {
    payload.customerPhone = trimmedPhone;
  }

  const trimmedName = typeof customerName === 'string' ? customerName.trim() : '';
  if (trimmedName) {
    payload.customerName = trimmedName;
  }

  return payload;
}

/**
 * Strict payload builder for POST /api/online/orders.
 * Allowed fields ONLY: items, customerPhone, customerAddress, customerName?, deliveryProviderId, paidAmount?, paymentMethod?.
 */
export function buildStaffOnlineOrderPayload({
  items,
  customerPhone,
  customerAddress,
  customerName = null,
  deliveryProviderId,
  paidAmount = 0,
  paymentMethod = null,
}) {
  const safePaid = normalizeMoneyInput(paidAmount);
  const payload = {
    items: normalizeOrderItems(items),
    customerPhone: String(customerPhone || '').trim(),
    customerAddress: String(customerAddress || '').trim(),
    deliveryProviderId: Number(deliveryProviderId),
    paidAmount: safePaid,
  };

  if (safePaid > 0) {
    payload.paymentMethod = paymentMethod;
  }

  const trimmedName = typeof customerName === 'string' ? customerName.trim() : '';
  if (trimmedName) {
    payload.customerName = trimmedName;
  }

  return payload;
}

/**
 * Strict payload builder for POST /api/orders/:id/payments.
 * Allowed fields ONLY: paymentMethod, amount (strictly the new applied amount > 0).
 */
export function buildAdditionalPaymentPayload({ paymentMethod, amount }) {
  return {
    paymentMethod,
    amount: normalizeMoneyInput(amount),
  };
}
