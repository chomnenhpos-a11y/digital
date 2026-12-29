import React from "react";
import { useDeliveryProvidersQuery } from "../../../../queries/deliveryProviders/useDeliveryProviderQueries";
import { useTranslation } from "react-i18next";

export default function OrderFormFields({ register, errors, setValue, watch }) {
  const { t } = useTranslation();
  const { data: providers = [] } = useDeliveryProvidersQuery();
  const activeProviders = providers.filter((p) => p.is_active == 1);
  const selectedProviderId = watch ? watch("deliveryProviderId") : null;

  return (
    <div className="bg-white border border-slate-200 rounded p-5 shadow-xs space-y-4">
      <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">
        {t("order.customerInfo")}
      </h3>

      {/* Phone Number */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-0.5">
          {t("order.phone")} <span className="text-red-500">*</span>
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
                const digitsOnly = e.target.value.replace(/\D/g, "");
                if (digitsOnly.length <= 10) {
                  e.target.value = digitsOnly;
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
        <label className="block text-xs font-semibold text-slate-700 mb-0.5">
          {t("order.addressLabel")} <span className="text-red-500">*</span>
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
        <label className="block text-xs font-semibold text-slate-600 mb-0.5">
          {t("order.deliveryProviderLabel")} <span className="text-red-500">*</span>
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
    </div>
  );
}
