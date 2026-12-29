import Swal from "../../../../lib/alert";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { LogIn, ShieldCheck } from "lucide-react";

import { useCart } from "../../../../context/CartContext";
import { useCustomerAuth } from "../../../../context/CustomerAuthContext";
import { useCreateCustomerOrderMutation } from "../../../../queries/customer/useCustomerOrderQueries";
import { useProductsQuery } from "../../../../queries/products/useProductQueries";
import { generateIdempotencyKey } from "../../../../services/customerOrderService";
import { extractCustomerErrorMessage } from "../../../../services/customerAuthService";
import { buildCustomerAuthPath } from "../../customer/utils/customerNavigation";

import CartHeader from "./CartHeader";
import CartItemList from "./CartItemList";
import CartSummary from "./CartSummary";
import EmptyCart from "./EmptyCart";
import DeliveryForm from "./DeliveryForm";

import useClientOrder from "../hooks/useClientOrder";
import { useTranslation } from "react-i18next";
import { useShopCurrency } from "../../../../hooks/useShopCurrency";

function stripCambodiaPrefixForInput(rawPhone) {
  if (!rawPhone || typeof rawPhone !== "string") return "";
  const cleaned = rawPhone.replace(/\s+/g, "");
  if (cleaned.startsWith("+855")) return cleaned.slice(4);
  if (cleaned.startsWith("855") && cleaned.length >= 11) return cleaned.slice(3);
  return cleaned;
}

export default function CartDrawer() {
  const { t } = useTranslation();
  const { formatDual } = useShopCurrency();
  const { shop_code } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [settingId, setSettingId] = useState(null);
  const [deliveryProviderId, setDeliveryProviderId] = useState(null);
  const [, setChatId] = useState(null);

  const {
    cartItems,
    isCartOpen,
    setIsCartOpen,
    cartTotal,
    clearCart,
    isScanningProcessing,
    reconcileCartWithProducts,
    syncCartOwner,
  } = useCart();

  const { customer, isAuthenticated, isLoading: isCustomerAuthLoading } = useCustomerAuth();
  const { data: liveProducts = [] } = useProductsQuery({ shop_code });
  const createCustomerOrderMutation = useCreateCustomerOrderMutation();

  const isSubmittingRef = useRef(false);
  const idempotencyKeyRef = useRef(null);
  const hasPrefilledProfileRef = useRef(null);

  const {
    customerName,
    setCustomerName,
    phone,
    setPhone,
    address,
    setAddress,
    note,
    setNote,
    deliveryMethod,
    setDeliveryMethod,
    deliveryFee,
    setDeliveryFee,
    errors,
    validateOrderForm,
    resetForm,
  } = useClientOrder({ shopCode: shop_code });

  // Keep cart isolated by customer account
  useEffect(() => {
    syncCartOwner(isAuthenticated ? customer?.id : null);
  }, [isAuthenticated, customer?.id, syncCartOwner]);

  // Revalidate cart prices & stock against live shop products
  useEffect(() => {
    if (liveProducts.length > 0 && cartItems.length > 0) {
      reconcileCartWithProducts(liveProducts);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveProducts]);

  // Reset idempotency key whenever cart contents or delivery provider change
  const cartSignature = useMemo(
    () =>
      JSON.stringify({
        shop_code,
        deliveryProviderId,
        items: cartItems.map((i) => [Number(i.id), Number(i.quantity)]),
      }),
    [shop_code, deliveryProviderId, cartItems]
  );

  useEffect(() => {
    idempotencyKeyRef.current = null;
  }, [cartSignature]);

  // Reopen the same shop cart after returning from customer login (never auto-submit!)
  useEffect(() => {
    if (searchParams.get("resumeCheckout") === "1" && isAuthenticated) {
      setIsCartOpen(true);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("resumeCheckout");
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, isAuthenticated, setIsCartOpen, setSearchParams]);

  // Prefill delivery info from signed-in customer profile without silently mutating their profile
  useEffect(() => {
    if (!isAuthenticated || !customer?.id) {
      hasPrefilledProfileRef.current = null;
      return;
    }
    if (hasPrefilledProfileRef.current === customer.id) return;
    hasPrefilledProfileRef.current = customer.id;

    if (!customerName && customer.name) {
      setCustomerName(customer.name);
    }
    if (!phone && customer.phone) {
      setPhone(stripCambodiaPrefixForInput(customer.phone));
    }
    if (!address && customer.address) {
      setAddress(customer.address);
    }
  }, [
    isAuthenticated,
    customer,
    customerName,
    phone,
    address,
    setCustomerName,
    setPhone,
    setAddress,
  ]);

  const hasItems = cartItems.length > 0;
  const grandTotal = cartTotal + (hasItems ? deliveryFee : 0);

  const resetCheckoutForm = () => {
    resetForm();
    setSettingId(null);
    setDeliveryProviderId(null);
    setChatId(null);
    idempotencyKeyRef.current = null;
    hasPrefilledProfileRef.current = null;
    clearCart();
  };

  // Toggle-unselect handler: clears all delivery state without clearing the cart
  const handleDeliveryClear = () => {
    setDeliveryMethod(null);
    setDeliveryProviderId(null);
    setSettingId(null);
    setChatId(null);
    setDeliveryFee(0);
  };

  const redirectToCustomerLogin = () => {
    setIsCartOpen(false);
    const currentShopUrl = `${location.pathname}${location.search}`;
    const loginUrl = buildCustomerAuthPath("/customer/login", {
      returnTo: currentShopUrl,
      resumeCheckout: true,
    });
    navigate(loginUrl);
  };

  const handleOrder = async () => {
    if (isSubmittingRef.current || createCustomerOrderMutation.isPending) return;

    // Storefront checkout requires an authenticated customer session (POST /api/customer/orders)
    if (!isAuthenticated) {
      redirectToCustomerLogin();
      return;
    }

    const { isValid, formattedPhone, saleBy: validatedSaleBy } = validateOrderForm();
    if (!isValid) return;

    if (!settingId || !deliveryProviderId) {
      await Swal.fire({
        icon: "warning",
        title: t("cart.pleaseSelectDeliveryProvider"),
        text: t("cart.pleaseSelectDeliveryBefore"),
        confirmButtonColor: "#7f1d1d",
      });
      return;
    }

    isSubmittingRef.current = true;
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey("cust");
    }

    try {
      const orderData = await createCustomerOrderMutation.mutateAsync({
        orderInput: {
          shopCode: shop_code,
          deliveryProviderId: Number(deliveryProviderId),
          customerPhone: formattedPhone,
          customerAddress: address,
          customerName: customerName || customer?.name || undefined,
          saleBy: validatedSaleBy ?? undefined,
          items: cartItems.map((item) => ({
            productId: Number(item.productId ?? item.id),
            quantity: Number(item.quantity),
          })),
        },
        idempotencyKey: idempotencyKeyRef.current,
      });

      if (!orderData?.id || !orderData?.orderNo) {
        await Swal.fire({
          icon: "error",
          title: t("cart.orderNumberNotFound"),
          text: t("cart.orderCreatedCannotOpenReceipt"),
          confirmButtonColor: "#7f1d1d",
        });
        return;
      }

      // Always trust server-confirmed totals and payment status
      const confirmedTotal = Number(orderData.totalAmount ?? grandTotal);
      const confirmedTotalFmt = formatDual(confirmedTotal);
      const confirmedPaymentStatus = orderData.paymentStatus || "Unpaid";

      resetCheckoutForm();

      await Swal.fire({
        icon: "success",
        title: t("cart.orderSuccessTitle"),
        html: `
          <p>${t("cart.orderSuccessText")}</p>
          <p style="margin-top: 8px; font-weight: 600;">
            ${t("order.noLabel", "Order No")}: ${orderData.orderNo}
          </p>
          <p style="margin-top: 4px; font-weight: 600;">
            ${t("cart.totalProductPrice")}: ${confirmedTotalFmt.primary}${confirmedTotalFmt.secondary ? ` (${confirmedTotalFmt.secondary})` : ""}
          </p>
          <p style="margin-top: 4px; font-size: 12px; color: #64748b;">
            ${t("common.paymentStatus", "Payment Status")}: ${confirmedPaymentStatus}
          </p>
        `,
        confirmButtonText: t("cart.ok"),
        confirmButtonColor: "#7f1d1d",
        allowOutsideClick: false,
      });

      const result = await Swal.fire({
        icon: "question",
        title: t("cart.printReceiptPrompt"),
        showCancelButton: true,
        confirmButtonText: t("cart.printReceipt"),
        cancelButtonText: t("cart.skip"),
        confirmButtonColor: "#7f1d1d",
        cancelButtonColor: "#64748b",
      });

      setIsCartOpen(false);
      if (result.isConfirmed) {
        const receiptUrl = `/print-receipt/${orderData.id}${shop_code ? `?shop_code=${encodeURIComponent(shop_code)}` : ""}`;
        window.open(receiptUrl, "_blank", "noopener,noreferrer");
      }
    } catch (error) {
      const httpStatus = error?.response?.status;
      const isAmbiguousNetworkError = !error?.response;

      if (httpStatus === 401) {
        await Swal.fire({
          icon: "warning",
          title: t("customerAuth.sessionExpiredTitle", "Session expired"),
          text: t(
            "customerAuth.sessionExpiredCheckout",
            "Please sign in again to place your order. Your cart items have been kept."
          ),
          confirmButtonColor: "#7f1d1d",
        });
        redirectToCustomerLogin();
        return;
      }

      if (httpStatus === 429) {
        const waitSeconds = Number(error?.retryAfterSeconds) || 60;
        await Swal.fire({
          icon: "warning",
          title: t("cart.failed"),
          text: t("customerAuth.rateLimited", {
            seconds: waitSeconds,
            defaultValue: `Too many requests. Please wait ${waitSeconds} seconds before trying again.`,
          }),
          confirmButtonColor: "#7f1d1d",
        });
        return;
      }

      if (isAmbiguousNetworkError) {
        await Swal.fire({
          icon: "warning",
          title: t("customerAuth.connectionUncertainTitle", "Connection interrupted"),
          text: t(
            "customerAuth.connectionUncertainText",
            "We could not confirm whether your order was received. Please check My Orders before placing another order."
          ),
          confirmButtonColor: "#7f1d1d",
        });
        return;
      }

      await Swal.fire({
        icon: "error",
        title: t("cart.failed"),
        text: extractCustomerErrorMessage(error, t("cart.problemCreatingOrder")),
        confirmButtonColor: "#7f1d1d",
      });
    } finally {
      isSubmittingRef.current = false;
    }
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-50 bg-black/40 transition-opacity duration-300 ${
          isCartOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setIsCartOpen(false)}
      />

      <div
        className={`fixed right-0 top-0 bottom-0 z-50 w-full sm:w-[420px] md:w-[480px] bg-white flex flex-col shadow-2xl md:rounded overflow-hidden transition-transform duration-300 ease-in-out ${
          isCartOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <CartHeader />

        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-6">
          {hasItems ? (
            <>
              {!isCustomerAuthLoading && !isAuthenticated && (
                <div className="rounded border border-amber-200 bg-amber-50 p-3 flex items-start gap-2.5 text-xs text-amber-800">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {t("customerAuth.signInRequiredCheckout", "Customer sign-in required to place orders")}
                    </p>
                    <p className="text-amber-700">
                      {t(
                        "customerAuth.signInCartPreservedHint",
                        "Your cart items for this shop will stay saved when you sign in."
                      )}
                    </p>
                  </div>
                </div>
              )}

              <CartItemList />

              <DeliveryForm
                customerName={customerName}
                setCustomerName={setCustomerName}
                phone={phone}
                setPhone={setPhone}
                address={address}
                setAddress={setAddress}
                note={note}
                setNote={setNote}
                deliveryMethod={deliveryMethod}
                setDeliveryMethod={setDeliveryMethod}
                setSettingId={setSettingId}
                setDeliveryProviderId={setDeliveryProviderId}
                setChatId={setChatId}
                deliveryFee={deliveryFee}
                setDeliveryFee={setDeliveryFee}
                onDeliveryClear={handleDeliveryClear}
                errors={errors}
              />
            </>
          ) : (
            <EmptyCart />
          )}
        </div>

        <div className="shrink-0 border-t border-slate-200 bg-white p-5 space-y-4">
          <CartSummary
            cartTotal={cartTotal}
            deliveryFee={deliveryFee}
            grandTotal={grandTotal}
            hasItems={hasItems}
          />

          <button
            type="button"
            onClick={handleOrder}
            disabled={
              !hasItems ||
              createCustomerOrderMutation.isPending ||
              isScanningProcessing ||
              isCustomerAuthLoading
            }
            className={`w-full py-2.5 rounded font-semibold transition flex items-center justify-center gap-2 ${
              hasItems &&
              !createCustomerOrderMutation.isPending &&
              !isScanningProcessing &&
              !isCustomerAuthLoading
                ? "bg-red-900 text-white hover:bg-red-800 cursor-pointer"
                : "bg-slate-300 text-slate-500 cursor-not-allowed"
            }`}
          >
            {createCustomerOrderMutation.isPending || isScanningProcessing ? (
              t("cart.processing")
            ) : !isAuthenticated ? (
              <>
                <LogIn className="w-4 h-4" />
                <span>{t("customerAuth.loginToCheckout", "Login to Checkout")}</span>
              </>
            ) : (
              t("cart.proceedToCheckout")
            )}
          </button>
        </div>
      </div>
    </>
  );
}
