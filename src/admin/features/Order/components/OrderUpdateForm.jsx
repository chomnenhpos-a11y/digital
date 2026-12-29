import React, { useState, useEffect, useRef } from "react";
import { Save, Plus, Trash2, Search, ChevronDown, PackageSearch } from "lucide-react";
import { useTranslation } from 'react-i18next';
import { useProductsQuery } from "../../../../queries/products/useProductQueries";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { orderUpdateSchema } from "../schemas/orderUpdateSchema";
import { DotCircleWithLabelDemo } from "../../../components/common/Loading.jsx";
import { useShopCurrency } from "../../../../hooks/useShopCurrency";

function SearchableProductSelect({ value, onChange, products, hasError }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef(null);

  const selectedProduct = products.find((p) => Number(p.id) === Number(value));
  const displayValue = selectedProduct ? selectedProduct.name : "";

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const availableProducts = products.filter(
    (p) => Number(p.stockQuantity ?? p.stock ?? 0) > 0
  )

  const filteredProducts = availableProducts.filter((p) =>
    p.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative" ref={dropdownRef}>
      <div
        className={`flex items-center justify-between w-full h-10 px-3 text-sm bg-white border rounded cursor-pointer hover:border-slate-400 shadow-xs transition-colors ${hasError ? 'border-red-500' : 'border-slate-300'}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="relative text-xs">
          {displayValue || t('order.selectProductPlaceholder')}
        </div>
        <ChevronDown size={16} className="text-slate-400 shrink-0 ml-1" />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded shadow-lg max-h-56 flex flex-col">
          <div className="p-2 border-b border-slate-100 sticky top-0 bg-white z-10">
            <div className="relative">
              <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                autoFocus
                placeholder={t('common.search')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-6 pr-2 py-1 text-xs bg-white text-slate-800 border border-slate-300 rounded outline-none placeholder:text-slate-400 focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20"
              />
            </div>
          </div>
          <div className="overflow-y-auto max-h-44 divide-y divide-slate-50">
            {filteredProducts.length > 0 ? (
              filteredProducts.map((p) => {
                const isSelected = Number(value) === Number(p.id);
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      onChange(p.id);
                      setIsOpen(false);
                      setSearch("");
                    }}
                    className={`px-3 py-2 text-xs cursor-pointer hover:bg-blue-50 flex items-center justify-between transition-colors ${
                      isSelected ? "bg-[#870d4c]/5 text-[#870d4c]" : "text-slate-700"
                    }`}
                  >
                    <span className="truncate mr-2">{p.name}</span>
                  </div>
                );
              })
            ) : (
              <div className="px-2 py-3 text-xs text-center text-slate-500">{t('order.productNotFound')}</div>
            )}
        </div>
      </div>
    )}
  </div>
);
}

export default function OrderUpdateForm({ onSubmit, initialData, onClose, isSubmitting }) {
  const { t } = useTranslation();
  const {
    primarySymbol,
    secondarySymbol,
    hasSecondary,
    exchangeRate,
    formatDualText,
  } = useShopCurrency();
  const [deliveryCurrency, setDeliveryCurrency] = useState("primary");
  const { data: products = [] } = useProductsQuery();

  const { register, control, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({
    resolver: zodResolver(orderUpdateSchema),
    defaultValues: {
      status: "Pending",
      paymentStatus: "Unpaid",
      customerPhone: "",
      customerAddress: "",
      deliveryFee: 0,
      items: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  useEffect(() => {
    if (initialData && products.length > 0) {
      const initialItems = initialData.orderDetails || initialData.items || [];
      const rawPhone = initialData.customerPhone || initialData.phone || "";
      const formattedPhone = rawPhone.startsWith("+855") ? rawPhone.slice(4) : rawPhone;

      setDeliveryCurrency("primary");
      reset({
        status: initialData.status || "Pending",
        paymentStatus: initialData.paymentStatus || "Unpaid",
        customerPhone: formattedPhone,
        customerAddress: initialData.customerAddress || initialData.address || "",
        deliveryFee: Number(initialData.deliveryFee || initialData.delivery || 0),
        items: initialItems.map((item) => {
          const prodId = Number(item.product_id || item.productId || item.id);
          const matchedProd = products.find((p) => Number(p.id) === prodId);
          const itemPrice = Number(
            item.price ?? item.salePrice ?? (matchedProd ? (matchedProd.salePrice || matchedProd.price) : 0)
          );
          return {
            productId: prodId,
            quantity: Number(item.quantity) || 1,
            price: itemPrice,
          };
        }),
      });
    }
  }, [initialData, products, reset]);

  const watchItems = watch("items") || [];
  const rawDeliveryFee = Number(watch("deliveryFee") || 0);
  const deliveryFee =
    deliveryCurrency === "secondary" && hasSecondary && exchangeRate > 0
      ? rawDeliveryFee / exchangeRate
      : rawDeliveryFee;

  const handleDeliveryCurrencyChange = (nextCurrency) => {
    if (nextCurrency === deliveryCurrency) return;
    if (hasSecondary && exchangeRate > 0 && rawDeliveryFee > 0) {
      const converted =
        nextCurrency === "secondary"
          ? Number((rawDeliveryFee * exchangeRate).toFixed(0))
          : Number((rawDeliveryFee / exchangeRate).toFixed(2));
      setValue("deliveryFee", converted, { shouldValidate: true });
    }
    setDeliveryCurrency(nextCurrency);
  };

  const calcSubtotal = watchItems.reduce((sum, item) => {
    return sum + (Number(item.price || 0) * Number(item.quantity || 0));
  }, 0);
  const calcTotal = calcSubtotal + deliveryFee;

  const onFormSubmit = (data) => {
    const normalizedFee =
      deliveryCurrency === "secondary" && hasSecondary && exchangeRate > 0
        ? Number((Number(data.deliveryFee || 0) / exchangeRate).toFixed(2))
        : Number(data.deliveryFee || 0);
    onSubmit({ ...data, deliveryFee: normalizedFee });
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6 text-slate-800">
      <div className="bg-[#fcfafb] border border-slate-100 p-4 rounded space-y-4 shadow-sm">
        <h3 className="font-bold text-slate-800 text-sm border-b border-slate-200 pb-2 flex items-center gap-2">
          <div className="w-1.5 h-4 bg-[#870d4c] rounded" />
          {t('order.orderInfoTitle')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="flex-1 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              {t('order.statusTitle')} <span className="text-red-500">*</span>
            </label>
            <select
              {...register("status")}
              className="w-full h-10 text-sm rounded border border-slate-300 hover:border-slate-400 px-3 bg-white text-slate-800 outline-none focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20 transition-colors"
            >
              <option value="Pending">{t('order.statusPendingTitle')}</option>
              <option value="Pickup">{t('order.statusPickupTitle')}</option>
              <option value="Delivering">{t('order.statusDeliveringTitle')}</option>
              <option value="Completed">{t('order.statusCompletedTitle')}</option>
              <option value="Cancelled">{t('order.statusCancelledTitle')}</option>
            </select>
            {errors.status && <p className="text-red-500 text-xs mt-1">{errors.status.message}</p>}
          </div>
          <div className="flex-1 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              {t('order.paymentTitle')} <span className="text-red-500">*</span>
            </label>
            <select
              {...register("paymentStatus")}
              className="w-full h-10 text-sm rounded border border-slate-300 hover:border-slate-400 px-3 bg-white text-slate-800 outline-none focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20 transition-colors"
            >
              <option value="Paid">{t('order.paidTitle')}</option>
              <option value="Partial">{t('payment.partial', 'Partial')}</option>
              <option value="Unpaid">{t('order.unpaidTitle')}</option>
            </select>
            {errors.paymentStatus && <p className="text-red-500 text-xs mt-1">{errors.paymentStatus.message}</p>}
          </div>
        </div>
      </div>

      <div className="bg-[#fcfafb] border border-slate-100 p-4 rounded space-y-4 shadow-sm">
        <h3 className="font-bold text-slate-800 text-sm border-b border-slate-200 pb-2 flex items-center gap-2">
          <div className="w-1.5 h-4 bg-indigo-500 rounded" />
          {t('order.customerAndDeliveryInfo')}
        </h3>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              {t('order.phoneTitle')} <span className="text-red-500">*</span>
            </label>
            <div 
              className={`flex items-center w-full h-10 bg-white border rounded overflow-hidden focus-within:border-[#870d4c] focus-within:ring-2 focus-within:ring-[#870d4c]/20 transition-colors ${
                errors.customerPhone ? 'border-red-500' : 'border-slate-300 hover:border-slate-400'
              }`}
            >
              <div className="pl-3.5 pr-2 text-slate-600 text-sm font-semibold select-none flex items-center bg-slate-50 border-r border-slate-300 h-full">
                +855 <span className="text-slate-300 ml-1.5 text-xs">|</span>
              </div>
              <input
                type="tel"
                placeholder="12 345 678"
                className="flex-1 h-full px-3 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 outline-none"
                {...register("customerPhone", {
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, '');
                  }
                })}
              />
            </div>
            {errors.customerPhone && <p className="text-red-500 text-xs mt-1">{errors.customerPhone.message}</p>}
          </div>
          <div className="flex-1 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              {t('order.deliveryFeeTitle')} <span className="text-red-500">*</span>
            </label>
            <div
              className={`flex items-center w-full h-10 bg-white border rounded overflow-hidden focus-within:border-[#870d4c] focus-within:ring-2 focus-within:ring-[#870d4c]/20 transition-colors ${
                errors.deliveryFee ? 'border-red-500' : 'border-slate-300 hover:border-slate-400'
              }`}
            >
              {hasSecondary ? (
                <select
                  aria-label="Delivery fee currency"
                  value={deliveryCurrency}
                  onChange={(e) => handleDeliveryCurrencyChange(e.target.value)}
                  className="h-full px-2.5 bg-slate-50 border-r border-slate-300 text-xs font-bold text-slate-700 outline-none cursor-pointer shrink-0"
                >
                  <option value="primary">{primarySymbol}</option>
                  <option value="secondary">{secondarySymbol}</option>
                </select>
              ) : (
                <span className="px-3 text-slate-500 text-sm font-semibold select-none flex items-center bg-slate-50 border-r border-slate-300 h-full shrink-0">
                  {primarySymbol}
                </span>
              )}
              <input
                type="number"
                step="any"
                {...register("deliveryFee")}
                className="flex-1 h-full px-3 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 min-w-0"
              />
            </div>
            {errors.deliveryFee && <p className="text-red-500 text-xs mt-1">{errors.deliveryFee.message}</p>}
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700">
            {t('order.addressTitle')} <span className="text-red-500">*</span>
          </label>
          <textarea
            rows="2"
            {...register("customerAddress")}
            className={`w-full px-3 py-2.5 text-sm bg-white text-slate-800 border rounded outline-none resize-none placeholder:text-slate-400 focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20 transition-colors ${errors.customerAddress ? 'border-red-500' : 'border-slate-300 hover:border-slate-400'}`}
          />
          {errors.customerAddress && <p className="text-red-500 text-xs mt-1">{errors.customerAddress.message}</p>}
        </div>
      </div>

      <div className="bg-[#fcfafb] border border-slate-100 p-4 rounded space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <div className="w-1.5 h-4 bg-emerald-500 rounded" />
            {t('order.itemsTitle')} <span className="text-red-500">*</span>
          </h3>
          <span className="text-xs bg-slate-200/50 text-slate-600 px-2 py-0.5 rounded font-medium">
            {t('order.totalItems', { count: fields.length })}
          </span>
        </div>
        <div className="space-y-3">
          {fields.map((field, index) => {
            const currentItem = watchItems[index] || {};
            return (
              <div key={field.id} className="flex flex-col sm:flex-row items-center gap-3 bg-white p-3 rounded border border-slate-100">
                <div className="flex-1 w-full">
                  <Controller
                    control={control}
                    name={`items.${index}.productId`}
                    render={({ field: { value, onChange } }) => (
                      <SearchableProductSelect
                        value={value}
                        onChange={(productId) => {
                          onChange(productId);
                          const selectedProduct = products.find((p) => Number(p.id) === Number(productId));
                          setValue(`items.${index}.price`, selectedProduct ? Number(selectedProduct.salePrice || selectedProduct.price || 0) : 0);
                        }}
                        products={products}
                      />
                    )}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input type="number" {...register(`items.${index}.quantity`)} className="w-16 h-10 px-2 text-sm bg-white text-slate-800 border border-slate-300 hover:border-slate-400 focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20 outline-none rounded text-center transition-colors" />
                  <div className="min-w-[5rem] text-sm font-bold text-right">{formatDualText(Number(currentItem.price || 0))}</div>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors border border-transparent hover:border-red-100"
                    title={t('common.delete')}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => append({ productId: "", quantity: 1, price: 0, salePrice: 0 })}
          className="w-full flex items-center justify-center gap-2 py-2 border-2 border-dashed border-slate-300 rounded text-sm font-semibold text-slate-500 hover:border-[#870d4c] hover:text-[#9d1159] hover:bg-blue-50/50 transition-colors"
        >
          <Plus size={16} /> {t('order.addProduct')}
        </button>
      </div>

      <div className="bg-[#870d4c] text-white p-4 rounded space-y-2 shadow-sm">
        <div className="flex justify-between text-sm">
          <span className="text-white">{t('order.subtotalAmount')}</span>
          <span className="font-semibold">{formatDualText(calcSubtotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-white">{t('order.deliveryFeeAmount')}</span>
          <span className="font-semibold">{formatDualText(deliveryFee)}</span>
        </div>
        <div className="flex justify-between items-center pt-2 border-t border-white/25">
          <span className="text-sm font-bold text-white">{t('order.grandTotalAmount')}</span>
          <span className="text-lg font-black text-white">{formatDualText(calcTotal)}</span>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-semibold text-slate-600 bg-[#fcfafb] hover:bg-slate-200 rounded transition-colors"
        >
          {t('common.cancel')}
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-2 text-sm font-semibold text-white bg-[#9d1159] hover:bg-[#850b4a] rounded transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 min-w-[140px]"
        >
          {isSubmitting ? (
            <DotCircleWithLabelDemo
              size="sm"
              label={t("common.updating", "Updating...")}
              className="flex-row gap-2"
            />
          ) : (
            t('order.updateOrderBtn')
          )}
        </button>
      </div>
    </form>
  );
}
