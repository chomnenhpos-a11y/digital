import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import Swal from "../../../../lib/alert";
import { createCardPng } from "../../../../utils/createCardPng";
import {
  Printer,
  FileDown,
  Share2,
  ArrowLeft,
  Loader2,
  LogIn,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { usePublicSettingsQuery } from "../../../../queries/settings/useSettingQueries";
import { useCustomerOrderDetailQuery } from "../../../../queries/customer/useCustomerOrderQueries";
import { useCustomerAuth } from "../../../../context/CustomerAuthContext";
import { useDynamicShopBranding } from "../../../../hooks/useDynamicShopBranding";
import { usePrintReadyAssets } from "../../../../hooks/usePrintReadyAssets";
import { getThermalReceiptPrintStyles } from "../../../../utils/thermalPrint";
import { buildCustomerAuthPath } from "../../customer/utils/customerNavigation";

import ReceiptCard from "../components/ReceiptCard";

const RECEIPT_NOT_FOUND_SVG_SRC = "/OrderEmthy.svg";

export default function Receipt() {
  const { t } = useTranslation();
  const { orderId: rawOrderId } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const urlShopCode = searchParams.get("shop_code");
  const shouldAutoPrint =
    searchParams.get("autoPrint") === "true" ||
    searchParams.get("autoPrint") === "1";

  const receiptRef = useRef(null);
  const hasAutoPrintedRef = useRef(false);
  const [loading, setLoading] = useState(null);

  const { isLoading: isAuthLoading, isAuthenticated } = useCustomerAuth();

  const numericOrderId = /^\d+$/.test(String(rawOrderId || "")) ? rawOrderId : null;

  // Fetch receipt strictly from authorized customer endpoint (GET /api/customer/orders?id=<id>)
  const {
    data: order,
    isLoading: orderLoading,
  } = useCustomerOrderDetailQuery(numericOrderId);

  const isLoading = isAuthLoading || (isAuthenticated && orderLoading);

  const orderShopCode =
    order?.shop?.code ||
    order?.shop?.shop_code ||
    order?.shop?.shopCode ||
    order?.shop_code ||
    order?.shopCode ||
    urlShopCode ||
    undefined;

  const { data: settingsData, isLoading: settingsLoading } =
    usePublicSettingsQuery(orderShopCode);

  const settings = useMemo(() => {
    if (Array.isArray(settingsData)) {
      return settingsData[0] || {};
    }
    return settingsData?.data ?? settingsData ?? {};
  }, [settingsData]);

  useDynamicShopBranding(orderShopCode, settings);

  const isDataReady = Boolean(order && !isLoading && !settingsLoading);
  const { isReady: isPrintReady } = usePrintReadyAssets(receiptRef, isDataReady);

  useEffect(() => {
    if (!shouldAutoPrint || !isPrintReady || hasAutoPrintedRef.current) {
      return undefined;
    }
    hasAutoPrintedRef.current = true;
    const frameId = requestAnimationFrame(() => {
      window.print();
    });
    return () => cancelAnimationFrame(frameId);
  }, [shouldAutoPrint, isPrintReady]);

  const handlePrint = () => {
    window.print();
  };

  const handleSaveImage = async () => {
    if (!receiptRef.current) return;
    setLoading("img");
    try {
      const dataUrl = await createCardPng(receiptRef.current, 4);

      const link = document.createElement("a");
      link.download = `Receipt-${order?.orderNo || rawOrderId || "Order"}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Image export failed:", err);
      Swal.fire({
        icon: "error",
        title: t("common.failed"),
        text: t("order.downloadImgError") || "Failed to save image",
        confirmButtonColor: "#0f172a",
      });
    } finally {
      setLoading(null);
    }
  };

  const handleShare = async () => {
    if (!receiptRef.current) return;

    setLoading("share");

    try {
      const image = await createCardPng(receiptRef.current, 2);
      const blob = await fetch(image).then((res) => res.blob());
      const file = new File(
        [blob],
        `receipt-${order?.orderNo || rawOrderId || "order"}.png`,
        { type: "image/png" }
      );

      if (
        navigator.share &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `Receipt ${order?.orderNo || rawOrderId}`,
          text: "Order Receipt",
          files: [file],
        });
      } else {
        const link = document.createElement("a");
        link.href = image;
        link.download = `receipt-${order?.orderNo || rawOrderId || "order"}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        await Swal.fire({
          icon: "success",
          title: t("order.successTitle"),
          text: t("order.receiptDownloaded"),
          confirmButtonColor: "#0f172a",
        });
      }
    } catch (error) {
      console.error("Share receipt error:", error);

      if (error?.name !== "AbortError") {
        await Swal.fire({
          icon: "error",
          title: t("order.errorTitle"),
          text: t("order.cannotShareReceipt"),
          confirmButtonColor: "#0f172a",
        });
      }
    } finally {
      setLoading(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center">
        <Loader2 size={32} className="animate-spin text-slate-400 mb-4" />
        <p className="text-slate-500 font-medium text-sm">
          {t("order.downloadingReceipt")}
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    const loginUrl = buildCustomerAuthPath("/customer/login", {
      returnTo: `${location.pathname}${location.search}`,
    });
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-14 h-14 bg-slate-100 rounded flex items-center justify-center mx-auto mb-3 text-slate-500">
          <LogIn size={26} />
        </div>
        <p className="text-base font-semibold text-slate-800 mb-1">
          {t("customerAuth.loginRequiredReceipt", "Sign in to view your receipt")}
        </p>
        <p className="text-xs text-slate-500 mb-4 max-w-sm">
          {t(
            "customerAuth.loginRequiredReceiptDesc",
            "Receipts are private to the customer account that placed the order."
          )}
        </p>
        <Link
          to={loginUrl}
          className="inline-flex items-center gap-2 bg-red-800 hover:bg-red-900 text-white px-4 py-2 rounded text-sm font-semibold transition-colors"
        >
          <LogIn size={16} />
          <span>{t("customerAuth.login", "Login")}</span>
        </Link>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#071526] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-64 h-64 sm:w-96 sm:h-96 mx-auto mb-2 flex items-center justify-center">
          <img
            src={RECEIPT_NOT_FOUND_SVG_SRC}
            alt={t("order.receiptNotFound") || "Receipt not found"}
            className="w-full h-full object-contain"
          />
        </div>
        <p className="text-lg font-bold text-slate-800 dark:text-white mb-1">
          {t("order.receiptNotFound") || "Receipt not found"}
        </p>
        <button
          type="button"
          onClick={() => window.history.back()}
          className="inline-flex items-center gap-2 px-6 py-1 mt-2 rounded text-sm font-semibold bg-[#870d4c] hover:bg-[#9d1159] dark:bg-[#5092D5] dark:hover:bg-[#3f7ec0] text-white shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>{t("order.goBack") || "Go Back"}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      id="print-page-root"
      className="h-screen overflow-hidden bg-slate-100 flex flex-col items-center py-6 px-4 font-sans text-slate-800"
    >
      <style>{getThermalReceiptPrintStyles()}</style>

      {/* Action Buttons at Top */}
      <div className="no-print print-controls flex items-center justify-center gap-3 max-w-lg w-full mb-4 shrink-0">
        <button
          onClick={handlePrint}
          title={t("order.printReceipt") || "Print"}
          className="w-[104px] px-3 py-2 flex items-center justify-center bg-[#0f1525] text-white rounded hover:bg-slate-800 active:scale-95 transition-all cursor-pointer group shadow-sm"
        >
          <Printer
            size={18}
            strokeWidth={1.5}
            className="transition-transform group-hover:scale-110"
          />
        </button>

        <button
          onClick={handleSaveImage}
          disabled={loading === "img"}
          title={t("order.downloadReceipt") || "Download"}
          className="w-[104px] px-3 py-2 flex items-center justify-center bg-white text-slate-500 border border-slate-180/80 rounded hover:bg-slate-50 active:scale-95 transition-all cursor-pointer group shadow-sm disabled:opacity-60"
        >
          {loading === "img" ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <FileDown
              size={18}
              strokeWidth={1.5}
              className="transition-transform group-hover:scale-110"
            />
          )}
        </button>

        <button
          onClick={handleShare}
          disabled={loading === "share"}
          title={t("order.shareReceipt") || "Share"}
          className="w-[104px] px-3 py-2 flex items-center justify-center bg-[#831843] text-white rounded hover:bg-[#6c1236] active:scale-95 transition-all cursor-pointer group shadow-sm disabled:opacity-60"
        >
          {loading === "share" ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Share2
              size={18}
              strokeWidth={1.5}
              className="transition-transform group-hover:scale-110"
            />
          )}
        </button>
      </div>

      <div
        id="receipt-print-wrapper"
        className="bg-white border border-slate-200 flex items-center justify-center"
      >
        <div ref={receiptRef} className="bg-white inline-block">
          <ReceiptCard
            order={order}
            settings={settings}
            settingsLoading={settingsLoading}
          />
        </div>
      </div>
    </div>
  );
}
