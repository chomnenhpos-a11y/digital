import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useThermalLogo } from "../../../../hooks/useThermalLogo";
import {
  DEFAULT_LOGO_THRESHOLD,
  THERMAL_RECEIPT_FONT_STACK,
} from "../../../../utils/thermalPrint";
import {
  extractCurrencyConfig,
  formatPrimaryPrice,
  formatSecondaryPrice,
  formatDualText,
} from "../../../../utils/currency";

export default function ReceiptCard({
  order,
  settings,
  settingsLoading,
  logoThreshold = DEFAULT_LOGO_THRESHOLD,
}) {
  const { t } = useTranslation();
  const [imgError, setImgError] = useState(false);
  const [useCors, setUseCors] = useState(true);

  // Only hide logo while sources are still loading
  const logoLoading = settingsLoading;
  const shopName =
    settings?.shop_name ||
    settings?.shopName ||
    order?.shop?.name ||
    order?.shop?.shop_name ||
    "Store Name";
  const rawLogo = settings?.logo;
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";
  const logoUrl = rawLogo
    ? rawLogo.startsWith("http")
      ? rawLogo
      : `${baseUrl}${rawLogo.startsWith("/") ? "" : "/"}${rawLogo}`
    : "";
  const thermalLogoUrl = useThermalLogo(logoUrl, { threshold: logoThreshold });

  useEffect(() => {
    setImgError(false);
    setUseCors(true);
  }, [logoUrl]);

  const delivery = Number(order?.deliveryFee) || 0;
  const total = Number(order?.totalAmount) || 0;
  const subtotal = total - delivery;
  const discount = Number(order?.discount) || 0;
  const tax = Number(order?.tax) || 0;

  const orderItems = order?.orderDetails || order?.items || [];

  const currencyConfig = extractCurrencyConfig(settings);
  const formatCurrency = (val) => formatPrimaryPrice(val, currencyConfig);
  const formatCurrencyDual = (val) => formatDualText(val, currencyConfig);
  const secondaryTotal = formatSecondaryPrice(total, currencyConfig);

  const formatDateTime = (dateStr, timeStr) => {
    if (!dateStr && !timeStr) return "";
    if (!dateStr) return timeStr;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return `${dateStr} ${timeStr || ""}`;
    return `${d.toLocaleDateString("en-US", {
      month: "numeric",
      day: "numeric",
      year: "numeric",
    })} ${d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    })}`;
  };

  return (
    <div
      id="client-receipt-card"
      style={{
        fontFamily: THERMAL_RECEIPT_FONT_STACK,
        boxSizing: "border-box",
        WebkitFontSmoothing: "antialiased",
        MozOsxFontSmoothing: "grayscale",
        textRendering: "optimizeLegibility",
        lineHeight: "1.4",
      }}
      className="w-[360px] max-w-full bg-white text-slate-900 mx-auto text-xs px-5 py-6 shadow-sm overflow-hidden flex flex-col print:w-[72mm] print:max-w-[72mm] print:px-1.5 print:py-2 print:text-[11px] print:shadow-none print:border-none"
    >
      {/* Header section with Logo & Store Info */}
      <div className="text-center border-b border-dashed border-slate-700 pb-3 mb-3 w-full">
        {logoUrl && !imgError && !logoLoading ? (
          <>
            <img
              src={logoUrl}
              alt={shopName}
              crossOrigin={useCors ? "anonymous" : undefined}
              className="thermal-screen-logo max-h-14 max-w-[140px] w-auto h-auto mx-auto mb-2 object-contain rounded"
              onError={() => {
                if (useCors) {
                  setUseCors(false);
                } else {
                  setImgError(true);
                }
              }}
            />
            <img
              src={thermalLogoUrl || logoUrl}
              alt={shopName}
              crossOrigin={thermalLogoUrl ? undefined : useCors ? "anonymous" : undefined}
              className={`hidden ${
                thermalLogoUrl
                  ? "thermal-print-logo"
                  : "thermal-print-logo-fallback"
              } max-h-14 max-w-[44mm] w-auto h-auto mx-auto mb-2 object-contain bg-white`}
            />
          </>
        ) : null}
        <h2 className="font-black text-lg tracking-wider uppercase text-slate-900 leading-tight">
          {shopName}
        </h2>
        <p className="text-xs text-slate-800 mt-1 leading-normal">
          {t("order.phone")} {settings?.phone || "xxxxxxxxx"}
        </p>
        {settings?.address && (
          <p className="text-xs text-slate-800 mt-0.5 leading-normal">
            {settings.address}
          </p>
        )}
      </div>

      {/* Order Info Section (Table layout prevents text-wrapping & line collision) */}
      <div className="border-b border-dashed border-slate-700 pb-3 mb-3 w-full">
        <table className="w-full text-xs border-collapse">
          <tbody>
            <tr>
              <td className="py-1 pr-2 text-slate-900 font-medium whitespace-nowrap text-left align-middle">
                {t("order.receiptNo")}
              </td>
              <td className="py-1 font-mono font-bold text-slate-900 text-right align-middle break-all">
                {order?.orderNo || order?.orderNumber || `ORD-${order?.id}`}
              </td>
            </tr>
            <tr>
              <td className="py-1 text-slate-900 font-medium whitespace-nowrap text-left align-middle">
                {t("order.date")}:
              </td>
              <td className="py-1 font-mono text-slate-900 text-right align-middle">
                {formatDateTime(order?.createdAt || order?.date, order?.time)}
              </td>
            </tr>
            <tr>
              <td className="py-1 text-slate-900 font-medium whitespace-nowrap text-left align-middle">
                {t("order.seller")}:
              </td>
              <td className="py-1 font-mono text-slate-900 text-right align-middle">
                {order?.seller?.name ||
                  order?.seller?.sellerName ||
                  (order?.saleType === "online" ? "Online" : "—")}
              </td>
            </tr>
            {order?.customerName && (
              <tr>
                <td className="py-1 text-slate-900 font-medium whitespace-nowrap text-left align-middle">
                  {t("order.customer")}
                </td>
                <td className="py-1 font-bold text-slate-900 text-right align-middle break-words">
                  {order.customerName}
                </td>
              </tr>
            )}
            <tr>
              <td className="py-1 text-slate-900 font-medium whitespace-nowrap text-left align-middle">
                {t("order.phone")}
              </td>
              <td className="py-1 font-mono text-slate-900 font-semibold text-right align-middle">
                {order?.customerPhone || order?.phone || "—"}
              </td>
            </tr>
            {(order?.customerAddress || order?.address) && (
              <tr>
                <td className="py-1 text-slate-900 font-medium whitespace-nowrap text-left align-top">
                  {t("order.addressLabel")}
                </td>
                <td className="py-1 text-slate-900 text-right align-top max-w-[190px] leading-snug break-words">
                  {order.customerAddress || order.address}
                </td>
              </tr>
            )}
            <tr>
              <td className="py-1 text-slate-900 font-medium whitespace-nowrap text-left align-middle">
                {t("order.deliveryService")}
              </td>
              <td className="py-1 font-bold text-slate-900 text-right align-middle">
                {order?.deliveryProvider?.name || order?.deliveryMethod || t("order.none")}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Items Table Section */}
      <div className="mb-3 w-full border-b border-dashed border-slate-700 pb-3">
        <table className="w-full text-xs table-fixed border-collapse">
          <thead>
            <tr className="border-b border-slate-900 text-slate-900 font-bold">
              <th className="text-left pb-1.5 font-bold w-[42%]">{t("order.itemCol")}</th>
              <th className="text-center pb-1.5 font-bold w-[12%]">{t("order.qtyCol")}</th>
              <th className="text-right pb-1.5 font-bold w-[23%]">{t("order.priceCol")}</th>
              <th className="text-right pb-1.5 font-bold w-[23%]">{t("order.totalCol")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orderItems.length > 0 ? (
              orderItems.map((item, idx) => {
                const price = Number(item.price) || Number(item.salePrice) || 0;
                const qty = Number(item.quantity) || 0;
                return (
                  <tr key={item.id ?? idx} className="text-slate-900">
                    <td className="py-1.5 pr-1 font-medium break-words text-left align-top leading-snug">
                      {item.product_name || item.name}
                    </td>
                    <td className="py-1.5 text-center tabular-nums text-slate-700 font-medium align-top">
                      {qty}
                    </td>
                    <td className="py-1.5 text-right tabular-nums text-slate-700 align-top">
                      {formatCurrency(price)}
                    </td>
                    <td className="py-1.5 text-right tabular-nums font-bold text-slate-900 align-top">
                      {formatCurrency(price * qty)}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4} className="py-3 text-center text-slate-400">
                  {t("order.noItems")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Summary Totals Section (Table layout prevents text-wrapping & line collision) */}
      <div className="mb-3 border-b border-dashed border-slate-700 pb-3 text-xs text-slate-800 w-full">
        <table className="w-full text-xs border-collapse">
          <tbody>
            <tr>
              <td className="py-1 text-slate-900 font-medium whitespace-nowrap text-left align-middle">
                {t("order.subtotalLabel")}
              </td>
              <td className="py-1 tabular-nums font-medium text-slate-900 text-right align-middle">
                {formatCurrencyDual(subtotal)}
              </td>
            </tr>
            <tr>
              <td className="py-1 text-slate-900 font-medium whitespace-nowrap text-left align-middle">
                {t("order.deliveryFeeLabel")}
              </td>
              <td className="py-1 tabular-nums font-medium text-slate-900 text-right align-middle">
                {formatCurrencyDual(delivery)}
              </td>
            </tr>
            {discount > 0 && (
              <tr>
                <td className="py-1 text-green-600 font-medium whitespace-nowrap text-left align-middle">
                  {t("order.discountLabel") || "Discount"}
                </td>
                <td className="py-1 tabular-nums font-medium text-green-600 text-right align-middle">
                  -{formatCurrencyDual(discount)}
                </td>
              </tr>
            )}
            {tax > 0 && (
              <tr>
                <td className="py-1 text-slate-900 font-medium whitespace-nowrap text-left align-middle">
                  {t("order.taxLabel") || "Tax"}
                </td>
                <td className="py-1 tabular-nums font-medium text-slate-900 text-right align-middle">
                  {formatCurrencyDual(tax)}
                </td>
              </tr>
            )}
            <tr className="border-t border-slate-900">
              <td className="pt-2 text-slate-900 font-black text-sm whitespace-nowrap text-left align-top">
                {t("order.totalLabel")}
              </td>
              <td className="pt-2 tabular-nums font-black text-slate-950 text-base text-right align-top">
                <div>{formatCurrency(total)}</div>
                {secondaryTotal && (
                  <div className="text-xs font-bold text-slate-700 mt-0.5">
                    {secondaryTotal}
                  </div>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Footer Message */}
      <div className="text-center pt-1 pb-1 w-full">
        <p className="text-xs font-bold text-slate-900 leading-normal inline-flex items-center justify-center gap-1">
          <span>{String(t("order.thankYouReceipt") || "").replace(/🙏/g, "").trim()}</span>
          <span className="thermal-screen-emoji" aria-hidden="true">🙏</span>
          <svg
            className="hidden thermal-print-emoji w-3.5 h-3.5 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#000000"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3v11" />
            <path d="M12 4.5c-1.8 1.6-3.2 4.4-4 7.5l-2.8 4.2a1.6 1.6 0 0 0 .4 2.2l1.6 1.1a1.6 1.6 0 0 0 2.2-.4L12 15.5" />
            <path d="M12 4.5c1.8 1.6 3.2 4.4 4 7.5l2.8 4.2a1.6 1.6 0 0 1-.4 2.2l-1.6 1.1a1.6 1.6 0 0 1-2.2-.4L12 15.5" />
          </svg>
        </p>
        <p className="text-[11px] text-slate-800 font-medium leading-normal mt-0.5">
          {t("order.comeAgain")}
        </p>
      </div>
    </div>
  );
}
