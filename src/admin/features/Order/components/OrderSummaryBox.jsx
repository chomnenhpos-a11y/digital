import React from "react";
import { Printer } from "lucide-react";
import { useTranslation } from 'react-i18next';
import { DotCircleWithLabelDemo } from "../../../components/common/Loading.jsx";
import { useShopCurrency } from "../../../../hooks/useShopCurrency";

export default function OrderSummaryBox({
  subtotal = 0,
  discount = 0,
  delivery = 0,
  onCheckout,
  onCheckoutAndPrint,
  disabled,
  isSubmitting = false,
  submittingAction = null,
  compact = false,
}) {
  const { t } = useTranslation();
  const { formatDual, formatDualText } = useShopCurrency();
  const safeSubtotal = Number(subtotal) || 0;
  const safeDiscount = Number(discount) || 0;
  const safeDelivery = Number(delivery) || 0;
  const total = safeSubtotal - safeDiscount + safeDelivery;

  const isDisabled = disabled || isSubmitting;
  const isCheckoutLoading =
    isSubmitting && (!submittingAction || submittingAction === "checkout");
  const isCheckoutAndPrintLoading =
    isSubmitting && submittingAction === "checkoutAndPrint";

  const actionButtons = (
    <div className={onCheckoutAndPrint ? "grid grid-cols-2 gap-2" : "w-full"}>
      <button
        type="button"
        onClick={onCheckout}
        disabled={isDisabled}
        className={`w-full flex items-center justify-center gap-1.5 py-3 px-3 font-bold text-sm rounded transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
          onCheckoutAndPrint
            ? "bg-green-500 border-green-500 text-white hover:bg-green-600"
            : "bg-[#9d1159] hover:bg-[#850b4a] text-white"
        }`}
      >
        {isCheckoutLoading ? (
          <DotCircleWithLabelDemo
            size="sm"
            label={t("order.checkingOut", "Checking out...")}
            className="flex-row gap-2"
          />
        ) : (
          t('order.checkout')
        )}
      </button>

      {onCheckoutAndPrint && (
        <button
          type="button"
          onClick={onCheckoutAndPrint}
          disabled={isDisabled}
          className="w-full flex items-center justify-center gap-1.5 py-3 px-3 bg-[#9d1159] hover:bg-[#850b4a] text-white font-bold text-sm rounded transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {isCheckoutAndPrintLoading ? (
            <DotCircleWithLabelDemo
              size="sm"
              label={t("order.checkingOut", "Checking out...")}
              className="flex-row gap-2"
            />
          ) : (
            <>
              <Printer size={16} className="shrink-0" />
              <span className="truncate">
                {t('order.checkoutAndPrint', 'Checkout & Print')}
              </span>
            </>
          )}
        </button>
      )}
    </div>
  );

  if (compact) {
    const totalFmt = formatDual(total);
    return (
      <div className="bg-white border-t border-slate-200 p-4 flex flex-col gap-3 shrink-0">
        {safeDiscount > 0 && (
          <div className="flex justify-between text-sm text-slate-600 bg-red-50 p-1.5 rounded px-2">
            <span className="text-red-600 font-medium">{t('order.discount')}</span>
            <span className="font-bold text-red-600">
              -{formatDualText(safeDiscount)}
            </span>
          </div>
        )}

        <div className="bg-[#fcfafb] border border-slate-200 rounded px-4 py-3 flex justify-between items-center">
          <span className="text-sm font-bold text-slate-700 uppercase">
            {t('order.grandTotal')}
          </span>
          <div className="text-right">
            <div className="text-xl font-black text-green-600">{totalFmt.primary}</div>
            {totalFmt.secondary && (
              <div className="text-xs font-semibold text-slate-500">{totalFmt.secondary}</div>
            )}
          </div>
        </div>

        {actionButtons}
      </div>
    );
  }

  const totalFmt = formatDual(total);

  return (
    <div className="bg-white border border-slate-200 rounded p-5 shadow-xs flex flex-col h-full">
      <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider mb-4">
        {t('order.summary')}
      </h3>

      <div className="space-y-3 flex-1">
        <div className="flex justify-between text-sm text-slate-600">
          <span>{t('order.itemPrice')}</span>
          <span className="font-semibold text-slate-800">
            {formatDualText(safeSubtotal)}
          </span>
        </div>

        {/* Conditional rendering for discount */}
        {safeDiscount > 0 && (
          <div className="flex justify-between text-sm text-slate-600 bg-red-50 p-1.5 -mx-1.5 rounded px-2">
            <span className="text-red-600 font-medium">{t('order.discount')}</span>
            <span className="font-bold text-red-600">
              -{formatDualText(safeDiscount)}
            </span>
          </div>
        )}

        {/* Delivery Row */}
        <div className="flex justify-between text-sm text-slate-600 pb-4 border-b border-slate-100">
          <span>{t('order.deliveryFeeLabel')}</span>
          <span className="font-semibold text-slate-800">
            {formatDualText(safeDelivery)}
          </span>
        </div>
      </div>

      {/* Emphasized Total Box */}
      <div className="bg-[#fcfafb] border border-slate-200 rounded px-4 py-3 my-4 flex justify-between items-center">
        <span className="text-sm font-bold text-slate-700 uppercase">
          {t('order.grandTotal')}
        </span>
        <div className="text-right">
          <div className="text-xl font-black text-green-600">{totalFmt.primary}</div>
          {totalFmt.secondary && (
            <div className="text-xs font-semibold text-slate-500">{totalFmt.secondary}</div>
          )}
        </div>
      </div>

      {/* Checkout Buttons */}
      <div className="mt-4">{actionButtons}</div>
    </div>
  );
}
