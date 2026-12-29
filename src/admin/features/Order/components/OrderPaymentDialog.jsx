import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  QrCode,
  Landmark,
  X,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Lock,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  calculateAdditionalPayment,
  calculateCheckoutPayment,
} from '../../../../utils/paymentMath';
import { useShopCurrency } from '../../../../hooks/useShopCurrency';

const METHOD_OPTIONS = [
  { id: 'cash', labelKey: 'payment.cash', fallback: 'Cash', icon: Banknote },
  { id: 'khqr', labelKey: 'payment.khqr', fallback: 'KHQR', icon: QrCode },
  { id: 'bank_transfer', labelKey: 'payment.bankTransfer', fallback: 'Bank Transfer', icon: Landmark },
];

export default function OrderPaymentDialog({
  isOpen,
  onClose,
  onConfirm,
  mode = 'checkout', // 'checkout' | 'additional'
  totalAmount = 0,
  alreadyPaidAmount = 0,
  existingPaymentMethod = null,
  orderNo = null,
  allowUnpaid = true,
  isSubmitting = false,
  confirmButtonLabel = null,
}) {
  const { t } = useTranslation();
  const { formatDualText, formatDual } = useShopCurrency();

  const isAdditional = mode === 'additional';
  const isMethodLocked = Boolean(
    isAdditional && Number(alreadyPaidAmount) > 0 && existingPaymentMethod
  );

  const [paymentMethod, setPaymentMethod] = useState(existingPaymentMethod || 'cash');
  const [receivedInput, setReceivedInput] = useState('');
  const [manualConfirmed, setManualConfirmed] = useState(false);
  const [leaveUnpaid, setLeaveUnpaid] = useState(false);

  const amountDue = useMemo(() => {
    if (isAdditional) {
      return Math.max(0, Number(totalAmount || 0) - Number(alreadyPaidAmount || 0));
    }
    return Math.max(0, Number(totalAmount || 0));
  }, [isAdditional, totalAmount, alreadyPaidAmount]);

  useEffect(() => {
    if (!isOpen) return;
    setPaymentMethod(existingPaymentMethod || 'cash');
    setReceivedInput(amountDue > 0 ? amountDue.toFixed(2) : '0.00');
    setManualConfirmed(false);
    setLeaveUnpaid(false);
  }, [isOpen, existingPaymentMethod, amountDue]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const numericReceived = leaveUnpaid ? 0 : Math.max(0, Number(receivedInput) || 0);

  const summary = useMemo(() => {
    if (isAdditional) {
      return calculateAdditionalPayment({
        totalAmount,
        alreadyPaidAmount,
        receivedAmount: numericReceived,
        paymentMethod,
        existingPaymentMethod,
      });
    }
    return calculateCheckoutPayment({
      totalAmount,
      receivedAmount: numericReceived,
      paymentMethod,
    });
  }, [
    isAdditional,
    totalAmount,
    alreadyPaidAmount,
    numericReceived,
    paymentMethod,
    existingPaymentMethod,
  ]);

  const remainingDisplay = isAdditional ? summary.remainingAfter : summary.remainingAmount;
  const requiresConfirmation = summary.appliedAmount > 0;

  const canSubmit = useMemo(() => {
    if (isSubmitting) return false;
    if (summary.isOverpayment) return false;
    if (isAdditional && summary.appliedAmount <= 0) return false;
    if (!isAdditional && !allowUnpaid && summary.appliedAmount <= 0) return false;
    if (requiresConfirmation && !manualConfirmed) return false;
    return true;
  }, [
    isSubmitting,
    summary.isOverpayment,
    summary.appliedAmount,
    isAdditional,
    allowUnpaid,
    requiresConfirmation,
    manualConfirmed,
  ]);

  if (!isOpen) return null;

  const handleExactAmount = () => {
    setLeaveUnpaid(false);
    setReceivedInput(amountDue.toFixed(2));
  };

  const handleLeaveUnpaid = () => {
    setLeaveUnpaid(true);
    setReceivedInput('0.00');
    setManualConfirmed(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    const applied = summary.appliedAmount;
    const method = applied > 0 ? (summary.effectiveMethod || paymentMethod) : null;
    onConfirm({
      paidAmount: applied,
      amount: applied,
      paymentMethod: method,
      receivedAmount: summary.receivedAmount,
      changeAmount: summary.changeAmount,
      remainingAmount: remainingDisplay,
      nextPaymentStatus: summary.nextPaymentStatus,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-dialog-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-lg bg-white dark:bg-[#0C1D31] border border-slate-200 dark:border-[#23456b] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-[#23456b] bg-slate-50 dark:bg-[#091728]">
          <div>
            <h2
              id="payment-dialog-title"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              {isAdditional
                ? t('payment.recordAdditionalPayment', 'Record Additional Payment')
                : t('payment.confirmPaymentTitle', 'Confirm Order & Payment')}
            </h2>
            {orderNo && (
              <p className="text-xs text-slate-500 mt-0.5 font-mono">{orderNo}</p>
            )}
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label={t('common.close', 'Close')}
            className="p-1.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Totals overview */}
          <div className="rounded border border-slate-200 dark:border-[#23456b] bg-slate-50 dark:bg-[#091728] p-3.5 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>{t('order.total', 'Order Total')}</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {formatDualText(Number(totalAmount || 0))}
              </span>
            </div>
            {isAdditional && (
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>{t('payment.alreadyPaid', 'Already Paid')}</span>
                <span className="font-semibold text-emerald-600">
                  {formatDualText(Number(alreadyPaidAmount || 0))}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-[#23456b] font-bold">
              <span className="text-slate-800 dark:text-slate-100">
                {t('payment.amountDue', 'Amount Due')}
              </span>
              <span className="text-[#9d1159] dark:text-[#7db9f5]">
                {formatDualText(amountDue)}
              </span>
            </div>
          </div>

          {/* Payment Method Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t('payment.method', 'Payment Method')}
              </label>
              {isMethodLocked && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                  <Lock className="w-3 h-3" />
                  {t('payment.singleMethodLocked', 'Locked to existing method')}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {METHOD_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const activeMethod = summary.effectiveMethod || paymentMethod;
                const isSelected = !leaveUnpaid && activeMethod === opt.id;
                const isDisabled = isMethodLocked && existingPaymentMethod !== opt.id;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isDisabled || isSubmitting}
                    onClick={() => {
                      setLeaveUnpaid(false);
                      setPaymentMethod(opt.id);
                      // Reset manual confirmation whenever method changes (KHQR never auto-confirms)
                      setManualConfirmed(false);
                    }}
                    className={`flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded border-2 text-xs font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'border-[#9d1159] bg-[#9d1159]/10 text-[#9d1159] dark:border-[#5092D5] dark:bg-[#5092D5]/20 dark:text-[#7db9f5]'
                        : 'border-slate-200 dark:border-[#23456b] bg-white dark:bg-[#071526] text-slate-600 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{t(opt.labelKey, opt.fallback)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Received Amount */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="payment-received-input"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {t('payment.receivedAmount', 'Amount Received ($)')}
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleExactAmount}
                  className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold hover:bg-emerald-100 cursor-pointer"
                >
                  {t('payment.exactAmount', 'Exact')} (${amountDue.toFixed(2)})
                </button>
                {!isAdditional && allowUnpaid && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleLeaveUnpaid}
                    className={`px-2 py-0.5 rounded border text-[11px] font-semibold cursor-pointer ${
                      leaveUnpaid
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    {t('payment.leaveUnpaid', 'Unpaid')}
                  </button>
                )}
              </div>
            </div>

            <input
              id="payment-received-input"
              type="number"
              step="0.01"
              min="0"
              value={leaveUnpaid ? '0.00' : receivedInput}
              disabled={isSubmitting}
              onChange={(e) => {
                setLeaveUnpaid(false);
                setReceivedInput(e.target.value);
              }}
              className="w-full h-10 px-3 rounded border border-slate-300 dark:border-[#3A6899] bg-white dark:bg-[#071526] text-base font-bold text-slate-900 dark:text-white outline-none focus:border-[#9d1159] focus:ring-2 focus:ring-[#9d1159]/20"
            />
          </div>

          {/* Overpayment error for non-cash */}
          {summary.isOverpayment && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {t(
                  'payment.overpaymentNotAllowed',
                  'Amount exceeds the remaining balance. Overpayment is not allowed for KHQR or bank transfer.'
                )}
              </span>
            </div>
          )}

          {/* Live Payment Breakdown */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded border border-slate-200 dark:border-[#23456b] p-2">
              <div className="text-[10px] uppercase text-slate-500 font-semibold">
                {t('payment.applied', 'Applied')}
              </div>
              <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                {formatDual(summary.appliedAmount).primary}
              </div>
              {formatDual(summary.appliedAmount).secondary && (
                <div className="text-[10px] text-slate-500">
                  {formatDual(summary.appliedAmount).secondary}
                </div>
              )}
            </div>
            <div className="rounded border border-slate-200 dark:border-[#23456b] p-2">
              <div className="text-[10px] uppercase text-slate-500 font-semibold">
                {t('payment.remaining', 'Remaining')}
              </div>
              <div className="text-sm font-bold text-amber-700 dark:text-amber-400">
                {formatDual(remainingDisplay).primary}
              </div>
              {formatDual(remainingDisplay).secondary && (
                <div className="text-[10px] text-slate-500">
                  {formatDual(remainingDisplay).secondary}
                </div>
              )}
            </div>
            <div className="rounded border border-slate-200 dark:border-[#23456b] p-2">
              <div className="text-[10px] uppercase text-slate-500 font-semibold">
                {t('payment.change', 'Change')}
              </div>
              <div className="text-sm font-bold text-sky-700 dark:text-sky-400">
                {formatDual(summary.changeAmount).primary}
              </div>
              {formatDual(summary.changeAmount).secondary && (
                <div className="text-[10px] text-slate-500">
                  {formatDual(summary.changeAmount).secondary}
                </div>
              )}
            </div>
          </div>

          {/* Manual confirmation gate — KHQR or any method never auto-confirms */}
          {requiresConfirmation && (
            <label className="flex items-start gap-2.5 rounded border border-slate-200 dark:border-[#23456b] bg-slate-50 dark:bg-[#091728] p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={manualConfirmed}
                onChange={(e) => setManualConfirmed(e.target.checked)}
                disabled={isSubmitting}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#9d1159] focus:ring-[#9d1159]"
              />
              <span className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                {t(
                  'payment.manualConfirmCheck',
                  'I confirm that ${{amount}} has actually been received via {{method}}.',
                  {
                    amount: summary.appliedAmount.toFixed(2),
                    method: (summary.effectiveMethod || paymentMethod || '').toUpperCase(),
                  }
                )}
              </span>
            </label>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded border border-slate-200 dark:border-[#3A6899] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              {t('common.cancel', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded bg-[#9d1159] hover:bg-[#850b4a] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>
                {confirmButtonLabel ||
                  (summary.appliedAmount > 0
                    ? t('payment.confirmPaymentBtn', 'Confirm Payment')
                    : t('payment.createUnpaidOrder', 'Create Unpaid Order'))}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
