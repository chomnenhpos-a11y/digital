import React, { useEffect, useMemo } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, Trash2, AlertTriangle } from "lucide-react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import Button from "../../../components/common/Button";
import SearchSelectFilter from "../../../components/common/SearchSelectFilter";
import Swal from "../../../../lib/alert";
import { useProductsQuery } from "../../../../queries/products/useProductQueries";
import { useCreateStockTransactionMutation } from "../../../../queries/stockTransactions/useStockTransactionQueries";
import { stockTransactionSchema } from "../schemas/stockTransactionSchema";

export default function StockTransactionForm({
  transactionType = "STOCK_IN",
  onTransactionTypeChange,
  onSuccess,
  onCancel,
}) {
  const { t } = useTranslation();
  const { data: products = [], isPending: isLoadingProducts } = useProductsQuery();
  const createMutation = useCreateStockTransactionMutation();

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting: formIsSubmitting },
  } = useForm({
    resolver: zodResolver(stockTransactionSchema),
    defaultValues: {
      transaction_type: transactionType,
      note: "",
      items: [{ product_id: "", quantity: 1 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const activeType = watch("transaction_type");
  const watchedItems = watch("items");
  const watchedNote = watch("note") || "";

  useEffect(() => {
    setValue("transaction_type", transactionType);
  }, [transactionType, setValue]);

  const productById = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      map.set(String(p.id), p);
    }
    return map;
  }, [products]);

  const selectedProductIds = new Set(
    (watchedItems || []).map((r) => String(r?.product_id || "")).filter(Boolean)
  );

  const isStockIn = activeType === "STOCK_IN";
  const isSubmitting = formIsSubmitting || createMutation.isPending;

  const handleTypeSelect = (nextType) => {
    setValue("transaction_type", nextType, { shouldValidate: true });
    onTransactionTypeChange?.(nextType);
    clearErrors("root");
  };

  const onFormSubmit = async (formValues) => {
    clearErrors("root");

    // Check available stock before calling API for STOCK_OUT
    if (formValues.transaction_type === "STOCK_OUT") {
      for (let i = 0; i < formValues.items.length; i += 1) {
        const item = formValues.items[i];
        const prod = productById.get(String(item.product_id));
        const available = Number(prod?.stockQuantity ?? prod?.stock_quantity ?? 0);
        if (item.quantity > available) {
          setError(`items.${i}.quantity`, {
            type: "manual",
            message: t("stockTransactions.validation.insufficientStock", {
              product: prod?.name || `#${item.product_id}`,
              available,
            }),
          });
          return;
        }
      }
    }

    const payload = {
      transaction_type: formValues.transaction_type,
      note: formValues.note?.trim() || undefined,
      items: formValues.items.map((item) => ({
        product_id: Number(item.product_id),
        quantity: Number(item.quantity),
      })),
    };

    const idempotencyKey =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `stk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    try {
      await createMutation.mutateAsync({ payload, idempotencyKey });
      Swal.fire({
        icon: "success",
        title: t("common.success"),
        text: t("stockTransactions.messages.createdSuccess"),
        timer: 1600,
        showConfirmButton: false,
      });
      onSuccess?.();
    } catch (error) {
      const msg =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        error?.message ||
        t("stockTransactions.messages.createFailed");
      setError("root", { type: "server", message: msg });
    }
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-2">
      <input type="hidden" {...register("transaction_type")} />

      {/* Transaction Type Selector */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-0.5">
          {t("stockTransactions.fields.type")}
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleTypeSelect("STOCK_IN")}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded border text-sm font-semibold transition-all cursor-pointer ${
              isStockIn
                ? "border-emerald-600 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600 dark:border-emerald-400 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/50"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[#2B4C73] dark:bg-[#132943] dark:text-slate-300 dark:hover:bg-[#193554]"
            }`}
          >
            <ArrowDownLeft size={16} />
            {t("stockTransactions.types.STOCK_IN")}
          </button>
          <button
            type="button"
            onClick={() => handleTypeSelect("STOCK_OUT")}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded border text-sm font-semibold transition-all cursor-pointer ${
              !isStockIn
                ? "border-rose-600 bg-rose-50 text-rose-700 ring-1 ring-rose-600 dark:border-rose-400 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-400/50"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[#2B4C73] dark:bg-[#132943] dark:text-slate-300 dark:hover:bg-[#193554]"
            }`}
          >
            <ArrowUpRight size={16} />
            {t("stockTransactions.types.STOCK_OUT")}
          </button>
        </div>
      </div>

      {/* Product Items (useFieldArray) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
            {t("stockTransactions.fields.items")}
          </label>
          <button
            type="button"
            onClick={() => append({ product_id: "", quantity: 1 })}
            disabled={fields.length >= products.length && products.length > 0}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#9d1159] hover:text-[#7c0d46] disabled:opacity-40 cursor-pointer"
          >
            <Plus size={14} />
            {t("stockTransactions.addItem")}
          </button>
        </div>

        <div className="space-y-2.5">
          {fields.map((field, index) => {
            const currentRow = watchedItems[index] || {};
            const selectedProduct = productById.get(String(currentRow.product_id || ""));
            const currentStock = Number(
              selectedProduct?.stockQuantity ?? selectedProduct?.stock_quantity ?? 0
            );
            const qtyNum = Number(currentRow.quantity) || 0;
            const afterStock = isStockIn ? currentStock + qtyNum : currentStock - qtyNum;
            const isInsufficient = !isStockIn && selectedProduct && qtyNum > currentStock;
            const rowErrors = errors.items?.[index];

            return (
              <div
                key={field.id}
                className={`p-3 rounded border transition-colors ${
                  isInsufficient || rowErrors
                    ? "border-red-300 bg-red-50/70 dark:border-red-500/50 dark:bg-red-950/30"
                    : "border-slate-200 bg-slate-50 dark:border-[#2B4C73] dark:bg-[#132943]"
                }`}
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start">
                  <div className="sm:col-span-7">
                    <Controller
                      control={control}
                      name={`items.${index}.product_id`}
                      render={({ field: controllerField }) => {
                        const productOptions = products.map((product) => {
                          const pidStr = String(product.id);
                          const isTakenElsewhere =
                            selectedProductIds.has(pidStr) &&
                            String(controllerField.value || "") !== pidStr;
                          const stock = Number(
                            product.stockQuantity ?? product.stock_quantity ?? 0
                          );
                          return {
                            value: pidStr,
                            label: product.name,
                            subtitle: product.sku || "",
                            image: product.image || "",
                            badge: `${t("stockTransactions.currentStock")}: ${stock}`,
                            keywords: `${product.name} ${product.sku || ""}`,
                            disabled: isTakenElsewhere,
                          };
                        });

                        return (
                          <SearchSelectFilter
                            options={productOptions}
                            value={controllerField.value}
                            onChange={controllerField.onChange}
                            disabled={isLoadingProducts}
                            showImage
                            clearable
                            error={Boolean(rowErrors?.product_id)}
                            placeholder={
                              isLoadingProducts
                                ? t("common.loading")
                                : t("stockTransactions.placeholders.selectProduct")
                            }
                          />
                        );
                      }}
                    />
                    {rowErrors?.product_id && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1 font-medium">
                        {t(rowErrors.product_id.message)}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-3">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      {...register(`items.${index}.quantity`)}
                      onKeyDown={(e) => {
                        if (["e", "E", "+", "-", "."].includes(e.key)) {
                          e.preventDefault();
                        }
                      }}
                      placeholder={t("stockTransactions.fields.quantity")}
                      className="w-full px-3 py-2.5 text-sm bg-white dark:bg-[#0C1D31] text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-[#3A6899] rounded focus:outline-none focus:ring-2 focus:ring-[#9d1159]/30 dark:focus:ring-[#5092D5]/40 focus:border-[#9d1159] dark:focus:border-[#5092D5]"
                    />
                    {rowErrors?.quantity && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1 font-medium">
                        {t(rowErrors.quantity.message, {
                          defaultValue: rowErrors.quantity.message,
                        })}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2 flex items-center justify-end gap-2 pt-0.5">
                    {fields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        aria-label="Remove item"
                        className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {selectedProduct && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      {t("stockTransactions.fields.before")}:{" "}
                      <strong className="text-slate-700 dark:text-slate-200">{currentStock}</strong>
                      {" → "}
                      {t("stockTransactions.fields.after")}:{" "}
                      <strong
                        className={
                          isInsufficient
                            ? "text-red-600 dark:text-red-400"
                            : "text-emerald-700 dark:text-emerald-400"
                        }
                      >
                        {afterStock}
                      </strong>
                    </span>
                    {isInsufficient && (
                      <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-medium">
                        <AlertTriangle size={12} />
                        {t("stockTransactions.validation.exceedsStock")}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Note */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-0.5">
          {t("stockTransactions.fields.note")}
        </label>
        <textarea
          rows={3}
          maxLength={500}
          {...register("note")}
          placeholder={
            isStockIn
              ? t("stockTransactions.placeholders.noteIn")
              : t("stockTransactions.placeholders.noteOut")
          }
          className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0C1D31] text-slate-800 dark:text-slate-100 placeholder-slate-400 border border-slate-300 dark:border-[#3A6899] rounded focus:outline-none focus:ring-2 focus:ring-[#9d1159]/30 dark:focus:ring-[#5092D5]/40 focus:border-[#9d1159] dark:focus:border-[#5092D5]"
        />
        <div className="flex items-center justify-between mt-1">
          {errors.note ? (
            <p className="text-xs text-red-600 dark:text-red-400 font-medium">{t(errors.note.message)}</p>
          ) : (
            <span />
          )}
          <p className="text-[11px] text-slate-400">{watchedNote.length}/500</p>
        </div>
      </div>

      {/* Immutability Notice */}
      <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 dark:text-amber-200 dark:bg-amber-950/40 dark:border-amber-500/40 rounded px-3 py-2">
        {t("stockTransactions.immutableNotice")}
      </div>

      {errors.root?.message && (
        <div className="text-xs text-red-700 bg-red-50 border border-red-200 dark:text-red-300 dark:bg-red-950/40 dark:border-red-500/50 rounded px-3 py-2 font-medium">
          {errors.root.message}
        </div>
      )}

      {/* Footer Buttons */}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? t("common.saving")
            : isStockIn
              ? t("stockTransactions.confirmStockIn")
              : t("stockTransactions.confirmStockOut")}
        </Button>
      </div>
    </form>
  );
}
