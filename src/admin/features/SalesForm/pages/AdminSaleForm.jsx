import React, { useState, useEffect, useRef } from "react";
import { useOutletContext } from "react-router-dom";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PackageOpen, X, ShoppingCart, ScanBarcode } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useShopCurrency } from "../../../../hooks/useShopCurrency";

import { saleFormSchema, posSaleFormSchema } from "../schemas/saleFormSchema";

import OrderCartTable from "../../Order/components/OrderCartTable";
import OrderFormFields from "../../Order/components/OrderFormFields";
import OrderSummaryBox from "../../Order/components/OrderSummaryBox";
import OrderPaymentDialog from "../../Order/components/OrderPaymentDialog";

import ProductSelectCard from "../components/ProductSelectCard";

import SearchBar from "../../../components/common/SearchBar";
import FilterBar from "../../../components/common/FilterBar";
import DataCardSkeletonGrid from "../../../components/common/DataCardSkeleton";

import useSalesForm from "../hooks/useSalesForm";
import { useBarcodeScanner } from "../../../../hooks/useBarcodeScanner";
import { printReceiptInBackground } from "../../../../utils/printerSettings";
import { generateIdempotencyKey } from "../../../../services/customerOrderService";
import Swal from "../../../../lib/alert";
import {
  ADMIN_ZOOM_CHANGE_EVENT,
  getSavedAdminZoom,
} from "../../../components/common/AdminZoomControl";

export default function AdminSaleForm() {
  const { t } = useTranslation();
  const { formatDual } = useShopCurrency();
  const { sidebarState, saleMode = "online" } = useOutletContext() || {};
  const isSidebarCollapsed = sidebarState !== 2;
  const isPosMode = saleMode === "pos";

  const {
    search,
    setSearch,
    filters,
    handleFilterChange,
    filterOptions,
    filterProducts,
    cart,
    handleAddToCart,
    handleBarcodeScan,
    handleUpdateQuantity,
    handleRemoveItem,
    handleSetSpecialDiscount,
    handleCheckout,
    subtotal,
    INITIAL_CUSTOMER,
    isLoading,
    isCheckoutPending,
    shopCode,
  } = useSalesForm();

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(8);
  const [checkoutAction, setCheckoutAction] = useState(null);
  const [adminZoom, setAdminZoom] = useState(getSavedAdminZoom);
  const [pendingCheckout, setPendingCheckout] = useState(null);
  const idempotencyKeyRef = useRef(null);

  useEffect(() => {
    const handleZoomChange = (event) => {
      const nextZoom = Number(event?.detail?.zoom);
      if (Number.isFinite(nextZoom)) {
        setAdminZoom(nextZoom);
      }
    };

    window.addEventListener(ADMIN_ZOOM_CHANGE_EVENT, handleZoomChange);
    return () => {
      window.removeEventListener(ADMIN_ZOOM_CHANGE_EVENT, handleZoomChange);
    };
  }, []);

  const useFiveColumns = isSidebarCollapsed && adminZoom < 105;
  


  const loadMoreRef = useRef(null);
  const productContainerRef = useRef(null);
  const searchInputRef = useRef(null);

  useBarcodeScanner({
    onScan: handleBarcodeScan,
    enabled: !isLoading && !isCheckoutPending,
    allowedInputRef: searchInputRef,
  });

  const isPosModeRef = useRef(isPosMode);
  isPosModeRef.current = isPosMode;

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    clearErrors,
  } = useForm({
    resolver: (values, context, options) =>
      zodResolver(isPosModeRef.current ? posSaleFormSchema : saleFormSchema)(
        values,
        context,
        options
      ),
    defaultValues: INITIAL_CUSTOMER,
  });

  // Clear irrelevant delivery values when switching modes (POS omits delivery fields)
  useEffect(() => {
    clearErrors();
    setPendingCheckout(null);
    idempotencyKeyRef.current = null;
    if (isPosMode) {
      setValue("address", "");
      setValue("deliveryProviderId", null);
      setValue("deliveryFee", 0);
    }
  }, [isPosMode, clearErrors, setValue]);

  const deliveryFee = isPosMode ? 0 : Number(watch("deliveryFee") || 0);
  const estimatedTotal = Number(subtotal || 0) + deliveryFee;

  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = "hidden";
      window.dispatchEvent(
        new CustomEvent("admin-hide-header-mobile", { detail: { hide: true } })
      );
    } else {
      document.body.style.overflow = "unset";
      window.dispatchEvent(
        new CustomEvent("admin-hide-header-mobile", { detail: { hide: false } })
      );
    }

    return () => {
      document.body.style.overflow = "unset";
      window.dispatchEvent(
        new CustomEvent("admin-hide-header-mobile", { detail: { hide: false } })
      );
    };
  }, [isCartOpen]);

  useEffect(() => {
    setVisibleCount(10);
  }, [search, filters]);

  const visibleProducts = filterProducts.slice(0, visibleCount);

  const hasMoreProducts = visibleCount < filterProducts.length;

  useEffect(() => {
    if (!hasMoreProducts || isLoading) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreProducts) {
          setVisibleCount((prev) => Math.min(prev + 8, filterProducts.length));
        }
      },
      {
        root: productContainerRef.current,
        rootMargin: "200px",
        threshold: 0,
      },
    );

    const currentRef = loadMoreRef.current;

    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }

      observer.disconnect();
    };
  }, [hasMoreProducts, isLoading, filterProducts.length]);

  const openPaymentDialog = (data, { shouldPrint = false } = {}) => {
    idempotencyKeyRef.current = generateIdempotencyKey(isPosMode ? "pos" : "online");
    setPendingCheckout({
      saleMode: isPosMode ? "pos" : "online",
      customerInfo: isPosMode
        ? {
            phone: data?.phone || "",
            name: data?.name || "",
          }
        : {
            phone: data?.phone || "",
            address: data?.address || "",
            deliveryProviderId: data?.deliveryProviderId,
            deliveryFee: Number(data?.deliveryFee || 0),
          },
      shouldPrint,
    });
  };

  const handleConfirmPayment = async (payment) => {
    if (!pendingCheckout || isCheckoutPending) return;
    setCheckoutAction(pendingCheckout.shouldPrint ? "checkoutAndPrint" : "checkout");

    try {
      const result = await handleCheckout({
        saleMode: pendingCheckout.saleMode,
        customerInfo: pendingCheckout.customerInfo,
        payment,
        idempotencyKey: idempotencyKeyRef.current,
      });

      if (!result) {
        return;
      }

      const shouldPrint = pendingCheckout.shouldPrint;
      setPendingCheckout(null);
      idempotencyKeyRef.current = null;
      reset(INITIAL_CUSTOMER);
      setIsCartOpen(false);

      if (shouldPrint) {
        const receiptNo = result.orderNo || result.orderNumber || result.id;
        try {
          printReceiptInBackground(receiptNo);
        } catch (printError) {
          console.error("Receipt print failed:", printError);
          const reprintChoice = await Swal.fire({
            icon: "warning",
            title: t("payment.printFailedTitle", "Order saved, but printing failed"),
            text: t(
              "payment.printFailedText",
              "Order {{orderNo}} was saved. Would you like to reprint the receipt?",
              { orderNo: receiptNo }
            ),
            showCancelButton: true,
            confirmButtonText: t("payment.reprintBtn", "Reprint Receipt"),
            cancelButtonText: t("common.close", "Close"),
            confirmButtonColor: "#9d1159",
          });
          if (reprintChoice.isConfirmed) {
            window.open(`/print/receipt/${receiptNo}`, "_blank", "noopener,noreferrer");
          }
        }
      }
    } finally {
      setCheckoutAction(null);
    }
  };

  const triggerCheckout = (shouldPrint = false) => {
    if (isSubmitting || isCheckoutPending || cart.length === 0) return;
    handleSubmit(
      (data) => openPaymentDialog(data, { shouldPrint }),
      () => setCheckoutAction(null)
    )();
  };

  return (
    <div className="keep-scrollbar flex flex-col lg:h-[calc(100vh-7.5rem)] h-auto">
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-0">
        <div className="lg:col-span-8 flex flex-col min-h-0 gap-3 pb-24 lg:pb-0">
          <div className="w-full flex flex-row items-center gap-2 lg:gap-3 bg-white p-2 rounded border border-slate-200 shadow-sm shrink-0">
            <div className="flex-1 min-w-0">
              <SearchBar
                inputRef={searchInputRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("sales.searchProduct")}
                className="w-full"
              />
            </div>

            <div
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold shrink-0"
              title={t("sales.scannerReadyHint")}
            >
              <ScanBarcode size={16} className="shrink-0" />
              <span className="hidden xl:inline">{t("sales.scannerReady")}</span>
            </div>

            <div className="flex-shrink-0">
              <FilterBar
                filters={filterOptions}
                values={filters}
                onChange={handleFilterChange}
              />
            </div>
          </div>

          {isLoading ? ( 
            <div className={`flex-1 grid grid-cols-2 ${useFiveColumns ? "xl:grid-cols-5" : "xl:grid-cols-4"} gap-3 lg:overflow-y-auto pr-2 content-start auto-rows-max lg:will-change-scroll lg:overscroll-contain transform-gpu`}>
              <DataCardSkeletonGrid count={useFiveColumns ? 10 : 8} />
            </div>
          ) : filterProducts.length > 0 ? (
            <div
              ref={productContainerRef}
              className={`flex-1 grid grid-cols-2 ${useFiveColumns ? "xl:grid-cols-5" : "xl:grid-cols-4"} gap-2 lg:overflow-y-auto pr-2 content-start auto-rows-max lg:will-change-scroll lg:overscroll-contain transform-gpu`}
            >
              {visibleProducts.map((p) => (
                <ProductSelectCard
                  key={p.id}
                  product={p}
                  onSelect={handleAddToCart}
                />
              ))}

              {hasMoreProducts && (
                <div
                  ref={loadMoreRef}
                  className={`col-span-2 ${useFiveColumns ? "xl:col-span-5" : "xl:col-span-4"} flex justify-center items-center py-5`}
                >
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <span className="w-4 h-4 border-2 border-slate-300 border-t-[#9d1159] rounded animate-spin" />
                    {t("common.loading")}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 bg-white rounded border border-slate-200 border-dashed h-full min-h-[300px] py-8">
              <PackageOpen
                size={64}
                className="mb-4 text-slate-300"
                strokeWidth={1.5}
              />

              <h3 className="text-lg font-medium text-slate-600 mb-1">
                {t("sales.noProductFound")}
              </h3>

              <p className="text-sm">{t("sales.changeSearchOrFilter")}</p>
            </div>
          )}
        </div>

        <div
          className={`
            fixed inset-0 z-10 bg-[#fcfafb] flex flex-col p-4 pb-8 overflow-y-auto transition-transform duration-300
            ${isCartOpen ? "translate-y-0 pointer-events-auto" : "translate-y-full pointer-events-none"}
            lg:static lg:inset-auto lg:translate-y-0 lg:pointer-events-auto lg:z-auto lg:p-0 lg:pb-0 lg:bg-transparent lg:col-span-4 lg:flex lg:flex-col lg:h-full lg:min-h-0 ${
              isPosMode
                ? "lg:overflow-hidden"
                : "lg:gap-4 gap-2 lg:overflow-y-auto lg:will-change-scroll lg:overscroll-contain transform-gpu"
            }
          `}
        >
          <div className="lg:hidden flex items-center justify-between mb-4 bg-white p-3 rounded border border-slate-200 shadow-sm top-0 z-10 flex-shrink-0">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <ShoppingCart size={20} className="text-[#870d4c]" />

              {t("sales.reviewOrder")}
            </h2>

            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {isPosMode ? (
            <div className="flex flex-col flex-1 min-h-0 bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
              <div className="flex-1 min-h-0">
                <OrderCartTable
                  cart={cart}
                  onUpdateQuantity={handleUpdateQuantity}
                  onRemoveItem={handleRemoveItem}
                  onSetSpecialDiscount={handleSetSpecialDiscount}
                  embedded
                />
              </div>

              <OrderSummaryBox
                subtotal={subtotal}
                delivery={0}
                onCheckout={() => triggerCheckout(false)}
                onCheckoutAndPrint={() => triggerCheckout(true)}
                disabled={cart.length === 0 || isSubmitting || isCheckoutPending}
                isSubmitting={isSubmitting || isCheckoutPending}
                submittingAction={checkoutAction}
                compact
              />
            </div>
          ) : (
            <>
              <div className="h-64 flex-shrink-0">
                <OrderCartTable
                  cart={cart}
                  onUpdateQuantity={handleUpdateQuantity}
                  onRemoveItem={handleRemoveItem}
                  onSetSpecialDiscount={handleSetSpecialDiscount}
                />
              </div>

              <OrderFormFields
                register={register}
                errors={errors}
                setValue={setValue}
                watch={watch}
              />

              <OrderSummaryBox
                subtotal={subtotal}
                delivery={watch("deliveryFee")}
                onCheckout={() => triggerCheckout(false)}
                onCheckoutAndPrint={() => triggerCheckout(true)}
                disabled={cart.length === 0 || isSubmitting || isCheckoutPending}
                isSubmitting={isSubmitting || isCheckoutPending}
                submittingAction={checkoutAction}
              />
            </>
          )}
        </div>
      </div>

      {cart.length > 0 && !isCartOpen && (
        <div className="lg:hidden fixed bottom-3 left-0 right-0 z-40 px-4 max-w-5xl mx-auto pointer-events-none">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="pointer-events-auto cursor-pointer flex items-center justify-between bg-[#9d1159] hover:bg-[#850b4a] active:bg-[#44092e] text-white rounded p-2 px-3 shadow-2xl transition-all duration-300 mx-auto w-full gap-2"
          >
            <div className="flex-1 flex items-center justify-start gap-2 min-w-0">
              <span className="bg-white/20 px-2 py-1.5 rounded text-xs sm:text-sm font-semibold whitespace-nowrap">
                {cart.length} {t("sales.items")}
              </span>
            </div>

            <div className="shrink-0 text-center font-bold text-sm sm:text-base tracking-wide px-1">
              {t("sales.reviewOrder")}
            </div>

            <div className="flex-1 flex items-center justify-end gap-2 min-w-0">
              <span className="bg-white/20 px-2 py-1.5 rounded text-xs sm:text-sm font-semibold whitespace-nowrap truncate">
                {(() => {
                  const totalFmt = formatDual(subtotal);
                  return `${totalFmt.primary}${totalFmt.secondary ? ` · ${totalFmt.secondary}` : ""}`;
                })()}
              </span>
            </div>
          </button>
        </div>
      )}


      <OrderPaymentDialog
        isOpen={Boolean(pendingCheckout)}
        onClose={() => {
          if (!isCheckoutPending) {
            setPendingCheckout(null);
          }
        }}
        onConfirm={handleConfirmPayment}
        mode="checkout"
        totalAmount={estimatedTotal}
        allowUnpaid
        isSubmitting={isCheckoutPending}
        confirmButtonLabel={
          pendingCheckout?.shouldPrint
            ? t("order.checkoutAndPrint", "Checkout & Print")
            : t("order.checkout", "Checkout")
        }
      />
    </div>
  );
}
