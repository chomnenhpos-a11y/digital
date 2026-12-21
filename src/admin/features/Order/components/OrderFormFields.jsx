import React from "react";
import { Check } from "lucide-react";

import { useDeliveryProvidersQuery } from "../../../../queries/deliveryProviders/useDeliveryProviderQueries";

import { useTranslation } from "react-i18next";

function PaymentStatusIcon({ isPaid, isSelected }) {
  const accentColor = isSelected
    ? "#ffffff"
    : isPaid
    ? "#22c55e"
    : "#ef4444";
  const badgeStrokeColor = isSelected
    ? isPaid
      ? "#22c55e"
      : "#ef4444"
    : "#ffffff";

  return (
    <svg
      viewBox="0 0 64 56"
      className="w-11 h-10 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      {/* Top motion / exclamation lines */}
      <line x1="33" y1="6" x2="33" y2="12" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="33" cy="15.5" r="1.3" fill={accentColor} />
      <line x1="39.5" y1="3.5" x2="39.5" y2="11" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="39.5" cy="14.5" r="1.3" fill={accentColor} />
      <line x1="46" y1="6" x2="46" y2="12" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="46" cy="15.5" r="1.3" fill={accentColor} />

      {/* Coin outer & inner ring */}
      <circle cx="39.5" cy="27.5" r="10.5" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="39.5" cy="27.5" r="7.5" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />

      {/* Dollar sign */}
      <text
        x="39.5"
        y="31.5"
        textAnchor="middle"
        fill="currentColor"
        fontSize="12"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        $
      </text>

      {/* Status badge (Check for Paid / X for Unpaid) */}
      <circle cx="27" cy="25.5" r="7.5" fill={accentColor} />
      {isPaid ? (
        <path
          d="M23.8 25.6L26 27.8L30.4 23.2"
          stroke={badgeStrokeColor}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M24.3 22.8L29.7 28.2M29.7 22.8L24.3 28.2"
          stroke={badgeStrokeColor}
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      )}

      {/* Hand sleeve cuff */}
      <path
        d="M5 42.5L10.5 39.8L15.5 49.5L10 52.2Z"
        fill={accentColor}
      />

      {/* Open hand palm */}
      <path
        d="M14.5 41.2C18.2 38.8 23.2 38.2 27.8 39.2L35.2 40.8C36.6 41.1 37.3 42.4 36.8 43.6C36.3 44.8 34.8 45.3 33.4 45L26.5 43.7L26.1 45.5L35 45.5L47.5 39.8C49 39.1 50.8 39.6 51.5 41C52.2 42.3 51.6 44 50.2 44.8L35.8 52.2C33.4 53.4 30.6 53.7 28 53L18.2 50.3L14.5 41.2Z"
        fill="currentColor"
      />
    </svg>
  );
}

const DELIVERY_STATUS_OPTIONS = [
  {
    value: "Pending",
    labelKey: "order.statusPendingTitle",
    selected: "border-amber-700 bg-amber-700 text-white shadow-sm hover:bg-amber-800",
    unselected: "border-amber-200 bg-amber-50 text-amber-800 hover:border-amber-400 hover:bg-amber-100",
    focus: "peer-focus-visible:outline-amber-700",
    indicator: "bg-amber-700",
  },
  {
    value: "Pickup",
    labelKey: "order.statusPickupTitle",
    selected: "border-[#9d1159] bg-[#9d1159] text-white shadow-sm hover:bg-[#870d4c]",
    unselected: "border-[#870d4c]/20 bg-[#870d4c]/5 text-[#9d1159] hover:border-[#870d4c]/40 hover:bg-[#870d4c]/10",
    focus: "peer-focus-visible:outline-[#9d1159]",
    indicator: "bg-[#9d1159]",
  },
  {
    value: "Delivering",
    labelKey: "order.statusDeliveringTitle",
    selected: "border-purple-700 bg-purple-700 text-white shadow-sm hover:bg-purple-800",
    unselected: "border-purple-200 bg-purple-50 text-purple-700 hover:border-purple-400 hover:bg-purple-100",
    focus: "peer-focus-visible:outline-purple-700",
    indicator: "bg-purple-700",
  },
  {
    value: "Completed",
    labelKey: "order.statusCompletedTitle",
    selected: "border-emerald-700 bg-emerald-700 text-white shadow-sm hover:bg-emerald-800",
    unselected: "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-400 hover:bg-emerald-100",
    focus: "peer-focus-visible:outline-emerald-700",
    indicator: "bg-emerald-700",
  },
  {
    value: "Cancelled",
    labelKey: "order.statusCancelledTitle",
    selected: "border-rose-700 bg-rose-700 text-white shadow-sm hover:bg-rose-800",
    unselected: "border-rose-200 bg-rose-50 text-rose-700 hover:border-rose-400 hover:bg-rose-100",
    focus: "peer-focus-visible:outline-rose-700",
    indicator: "bg-rose-700",
  },
];

export default function OrderFormFields({ register, errors, setValue, watch }) {
  const { t } = useTranslation();
  const { data: providers = [] } = useDeliveryProvidersQuery();
  const activeProviders = providers.filter((p) => p.is_active == 1);
  const selectedProviderId = watch ? watch("deliveryProviderId") : null;
  const selectedDeliveryStatus = watch ? watch("status") : null;
  const selectedPaymentStatus = watch ? watch("paymentStatus") : null;

  return (
    <div className="bg-white border border-slate-200 rounded p-5 shadow-xs space-y-4">
      <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">
        {t("order.customerInfo")}
      </h3>

      {/* Phone Number */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t("order.phone")}
        </label>

        <div
          className={`flex items-center w-full bg-white border rounded overflow-hidden focus-within:border-[#870d4c] focus-within:ring-2 focus-within:ring-[#870d4c]/20 transition-colors ${
            errors.phone ? "border-red-500" : "border-slate-300 hover:border-slate-400"
          }`}
        >
          <div className="pl-3.5 pr-2 py-2 text-slate-600 text-sm font-semibold select-none flex items-center bg-slate-50 border-r border-slate-300 h-full">
            +855 <span className="text-slate-300 ml-1.5 text-xs">|</span>
          </div>

          <input
            type="tel"
            placeholder="12 345 678"
            className="flex-1 px-3 py-2 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-hidden"
            {...register("phone", {
              onChange: (e) => {
                const degitsOnly = e.target.value.replace(/\D/g, "");
                if (degitsOnly.length <= 10) {
                  e.target.value = degitsOnly;
                }
              },
            })}
            maxLength={10}
          />
        </div>

        {errors.phone && (
          <p className="text-red-500 text-xs mt-1">{t(errors.phone.message)}</p>
        )}
      </div>

      {/* Address */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t("order.addressLabel")}
        </label>

        <textarea
          {...register("address")}
          placeholder={t("order.enterAddress")}
          rows={3}
          className={`w-full px-3.5 py-2 bg-white border rounded text-sm text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20 transition-colors resize-y ${
            errors.address ? "border-red-500" : "border-slate-300 hover:border-slate-400"
          }`}
        />

        {errors.address && (
          <p className="text-red-500 text-xs mt-1">
            {t(errors.address.message)}
          </p>
        )}
      </div>

      {/* Delivery Provider Cards Grid */}
      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-2">
          {t("order.deliveryProviderLabel")}
        </label>

        <input type="hidden" {...register("deliveryProviderId")} />

        <div className="grid grid-cols-5 gap-1">
          {activeProviders.map((p) => {
            const isSelected =
              selectedProviderId != null &&
              selectedProviderId.toString() === p.id.toString();

            return (
              <div
                key={p.id}
                onClick={() => {
                  if (isSelected) {
                    setValue("deliveryProviderId", null, {
                      shouldValidate: true,
                      shouldDirty: true,
                      shouldTouch: true,
                    });

                    setValue("deliveryFee", 0, {
                      shouldValidate: true,
                      shouldDirty: true,
                      shouldTouch: true,
                    });

                    return;
                  }

                  setValue("deliveryProviderId", p.id.toString(), {
                    shouldValidate: true,
                    shouldDirty: true,
                    shouldTouch: true,
                  });

                  setValue("deliveryFee", Number(p.shipping_fee), {
                    shouldValidate: true,
                    shouldDirty: true,
                    shouldTouch: true,
                  });
                }}
                className={`relative min-w-0 flex flex-col items-center justify-center gap-1 rounded border-[2px] cursor-pointer transition-all text-center p-1.5 ${
                  isSelected
                    ? "border-red-600 bg-red-50 ring-1 ring-red-600 shadow-sm"
                    : "border-slate-200 bg-white hover:border-red-300 hover:bg-slate-50 hover:shadow-xs"
                }`}
              >
                {isSelected && (
                  <div className="absolute top-0.5 right-0.5 bg-red-600 text-white rounded shadow-sm p-0.5">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-2.5 w-2.5"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                )}

                <div
                  className={`w-7 h-7 flex flex-shrink-0 items-center justify-center bg-white rounded overflow-hidden border shadow-sm transition-colors ${
                    isSelected ? "border-red-200" : "border-slate-100"
                  }`}
                >
                  <img
                    src={p.logo}
                    alt={p.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                <span
                  className={`text-[9px] leading-none font-semibold tracking-wide truncate max-w-full ${
                    isSelected ? "text-red-700" : "text-slate-500"
                  }`}
                >
                  {p.name?.slice(0, 6)}
                </span>
              </div>
            );
          })}
        </div>

        {errors.deliveryProviderId && (
          <p className="text-red-500 text-xs mt-1">
            {t(errors.deliveryProviderId.message)}
          </p>
        )}
      </div>
      <fieldset className="min-w-0">
        <legend className="mb-2 text-xs font-semibold text-slate-600">
          {t("order.deliveryStatus")}
        </legend>

        <div className="flex flex-wrap gap-2">
          {DELIVERY_STATUS_OPTIONS.map((option) => {
            const { value, labelKey } = option;
            const isSelected = selectedDeliveryStatus === value;

            return (
              <label
                key={value}
                className="relative min-w-0 max-w-full cursor-pointer"
              >
                <input
                  type="radio"
                  value={value}
                  {...register("status")}
                  aria-invalid={!!errors.status}
                  aria-describedby={
                    errors.status ? "delivery-status-error" : undefined
                  }
                  className="peer sr-only"
                />

                <span
                  className={`relative inline-flex md:min-h-2 md:min-w-5 max-w-full items-center justify-between rounded border px-1.5 md:px-2 py-1 text-center text-[10px] md:text-sm font-semibold transition-colors duration-150 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${option.focus} ${
                    isSelected ? option.selected : option.unselected
                  }`}
                >
                  {isSelected && (
                    <span className={`absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded text-white ring-2 ring-white ${option.indicator}`}>
                      <Check size={10} md:size={12} strokeWidth={3} aria-hidden="true" />
                    </span>
                  )}

                  <span className="min-w-0 break-words">{t(labelKey)}</span>
                </span>
              </label>
            );
          })}
        </div>

        {errors.status && (
          <p id="delivery-status-error" className="mt-1 text-xs text-red-500">
            {t(errors.status.message)}
          </p>
        )}
      </fieldset>
      <fieldset className="min-w-0">
        <legend className="mb-2 text-xs font-semibold text-slate-600">
          {t("common.paymentStatus")}
        </legend>

        <div className="grid grid-cols-2 gap-2.5">
          {[
            { value: "Paid", label: t("common.paid") },
            { value: "Unpaid", label: t("order.unpaid") },
          ].map(({ value, label }) => {
            const isSelected = selectedPaymentStatus === value;
            const isPaid = value === "Paid";

            return (
              <label key={value} className="relative min-w-0 cursor-pointer">
                <input
                  type="radio"
                  value={value}
                  {...register("paymentStatus")}
                  aria-invalid={!!errors.paymentStatus}
                  aria-describedby={
                    errors.paymentStatus ? "payment-status-error" : undefined
                  }
                  className="peer sr-only"
                />

                <span
                  className={`flex min-h-[82px] flex-col items-center justify-center gap-1.5 rounded border-2 px-3 py-2.5 text-xs font-semibold transition-all duration-150 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${
                    isPaid
                      ? "peer-focus-visible:outline-green-500"
                      : "peer-focus-visible:outline-red-500"
                  } ${
                    isSelected
                      ? isPaid
                        ? "border-green-500 bg-green-500 text-white shadow-sm"
                        : "border-red-500 bg-red-500 text-white shadow-sm"
                      : isPaid
                      ? "border-slate-200 bg-white text-slate-700 hover:border-green-500 dark:border-[#2A4E78] dark:bg-[#0C1D31] dark:text-slate-200 dark:hover:border-green-500"
                      : "border-slate-200 bg-white text-slate-700 hover:border-red-500 dark:border-[#2A4E78] dark:bg-[#0C1D31] dark:text-slate-200 dark:hover:border-red-500"
                  }`}
                >
                  <PaymentStatusIcon isPaid={isPaid} isSelected={isSelected} />
                  <span>{label}</span>
                </span>
              </label>
            );
          })}
        </div>

        {errors.paymentStatus && (
          <p id="payment-status-error" className="mt-1 text-xs text-red-500">
            {t(errors.paymentStatus.message)}
          </p>
        )}
      </fieldset>
    </div>
  );
}
