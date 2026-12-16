import React, { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  FileWarning,
  Loader2,
  Minus,
  Plus,
  Printer,
  RotateCw,
  Share2,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import Swal from "../../../../lib/alert";
import { createCardPng } from "../../../../utils/createCardPng";
import { useProductsQuery } from "../../../../queries/products/useProductQueries";
import { useSettingsQuery } from "../../../../queries/settings/useSettingQueries";
import { useAuth } from "@/hooks/useAuth";
import { usePrintReadyAssets } from "../../../../hooks/usePrintReadyAssets";
import { useDynamicShopBranding } from "../../../../hooks/useDynamicShopBranding";
import ProductBarcodeLabel from "../components/ProductBarcodeLabel";
import { getProductBarcodeValue } from "../utils/productBarcode";

export default function AdminProductBarcodePage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    data: products = [],
    isLoading: productsLoading,
    isError: productsError,
    error: productsErr,
    refetch: refetchProducts,
  } = useProductsQuery();

  const product = useMemo(() => {
    if (!id) return null;
    const target = String(id).trim().toLowerCase();
    return (
      products.find(
        (p) =>
          String(p.id) === String(id) ||
          (p.sku && String(p.sku).trim().toLowerCase() === target) ||
          getProductBarcodeValue(p).toLowerCase() === target
      ) || null
    );
  }, [id, products]);

  const shopCode = user?.shop?.code;
  const { data: settingData, isLoading: settingsLoading } =
    useSettingsQuery(shopCode);

  const settings = useMemo(() => {
    if (Array.isArray(settingData)) return settingData[0] || {};
    return settingData?.data ?? settingData ?? {};
  }, [settingData]);

  useDynamicShopBranding(shopCode, settings);

  const printRef = useRef(null);
  const [loading, setLoading] = useState(null);
  const [copies, setCopies] = useState(1);

  const isInitialLoading = Boolean(productsLoading && !product);
  const isDataReady = Boolean(product && !isInitialLoading && !settingsLoading);
  const { isReady: isPrintReady, statusMessage } = usePrintReadyAssets(
    printRef,
    isDataReady
  );

  const barcodeValue = product ? getProductBarcodeValue(product) : "";

  const handlePrint = () => {
    if (!isPrintReady) return;
    window.print();
  };

  const handleSaveImage = async () => {
    if (!printRef.current || !product) return;
    setLoading("img");
    try {
      const dataUrl = await createCardPng(printRef.current, 2);
      const link = document.createElement("a");
      link.download = `Product-Barcode-${barcodeValue}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Export barcode failed:", err);
      Swal.fire({
        icon: "error",
        title: t("common.failed"),
        text: t("order.downloadImgError") || "Download failed",
        confirmButtonColor: "#0f172a",
      });
    } finally {
      setLoading(null);
    }
  };

  const handleShare = async () => {
    if (!printRef.current || !product) return;
    setLoading("share");
    try {
      const dataUrl = await createCardPng(printRef.current, 2);
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const fileName = `Product-Barcode-${barcodeValue}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${product.name} (${barcodeValue})`,
        });
      } else {
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        await Swal.fire({
          icon: "success",
          title: t("common.success") || "Saved",
          text:
            t("products.barcodeDownloaded") ||
            "Barcode image downloaded successfully.",
          confirmButtonColor: "#0f172a",
        });
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error(err);
        Swal.fire({
          icon: "error",
          title: t("common.failed"),
          text: err.message || t("common.error") || "Share failed",
          confirmButtonColor: "#0f172a",
        });
      }
    } finally {
      setLoading(null);
    }
  };

  const decreaseCopies = () => setCopies((prev) => Math.max(1, prev - 1));
  const increaseCopies = () => setCopies((prev) => Math.min(50, prev + 1));

  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-[#fcfafb] flex flex-col items-center py-8 px-4 font-sans text-slate-800">
        <div className="w-full max-w-md flex items-center justify-between mb-5">
          <div className="h-8 w-28 bg-slate-200 rounded-lg animate-pulse" />
          <div className="h-6 w-32 bg-[#870d4c]/10 rounded-lg animate-pulse" />
        </div>
        <div className="bg-white border border-slate-200 p-6 w-full max-w-md h-52 mb-6 animate-pulse flex flex-col items-center justify-center gap-3">
          <div className="h-5 w-40 bg-slate-200 rounded" />
          <div className="h-5 w-20 bg-slate-200 rounded" />
          <div className="h-20 w-64 bg-slate-100 rounded" />
        </div>
      </div>
    );
  }

  if (productsError && !product) {
    return (
      <div className="min-h-screen bg-[#fcfafb] flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-3 border border-rose-200">
          <AlertTriangle size={28} />
        </div>
        <h2 className="text-lg font-bold text-slate-800 mb-1">
          {t("common.error") || "Error Loading Barcode"}
        </h2>
        <p className="text-sm text-slate-500 max-w-sm mb-5">
          {productsErr?.message || "Failed to load product data from server."}
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => refetchProducts()}
            className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCw size={15} />
            <span>{t("common.retry") || "Retry"}</span>
          </button>
          <Link
            to="/admin/products"
            className="flex items-center gap-2 bg-white text-slate-700 border border-slate-300 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft size={15} />
            <span>{t("products.backToProducts") || "Back to Products"}</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#fcfafb] flex flex-col items-center justify-center py-20 font-sans">
        <FileWarning size={48} className="text-slate-300 mb-4" />
        <p className="text-base font-semibold text-slate-600 mb-4">
          {t("products.barcodeNotFound") || "Product Barcode Not Found"}
        </p>
        <button
          type="button"
          onClick={() => navigate("/admin/products")}
          className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 hover:bg-slate-50 rounded-lg transition-colors font-medium text-sm shadow-sm border border-slate-200 cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>{t("products.backToProducts") || "Back to Products"}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      id="barcode-print-page-root"
      className="min-h-screen bg-[#fcfafb] flex flex-col items-center py-6 px-4 font-sans text-slate-800"
    >
      <style>{`
        @page {
          margin: 8mm;
        }
        .barcode-print-only {
          display: none;
        }
        @media print {
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #000000 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #barcode-print-page-root {
            min-height: 0 !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
            display: block !important;
          }
          .no-print {
            display: none !important;
            visibility: hidden !important;
            height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
          }
          .barcode-print-only {
            display: grid !important;
            grid-template-columns: repeat(3, 1fr) !important;
            gap: 8mm !important;
            width: 100% !important;
            align-content: start !important;
          }
          .barcode-print-only.single-copy {
            display: flex !important;
            justify-content: flex-start !important;
          }
          .barcode-print-item {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          .barcode-print-only.single-copy .barcode-print-item {
            width: 65mm !important;
          }
        }
      `}</style>

      {/* Top Navigation Bar (Screen only) */}
      <div className="no-print w-full max-w-md flex items-center justify-between gap-3 mb-6">
        <Link
          to="/admin/products"
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-white text-slate-700 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors shadow-xs"
        >
          <ArrowLeft size={16} />
          <span>{t("products.backToProducts") || "Back to Products"}</span>
        </Link>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#870d4c]/10 text-[#870d4c] rounded-lg text-xs font-bold font-mono">
          {barcodeValue}
        </span>
      </div>

      {/* Screen Preview */}
      <div className="no-print w-full max-w-md mb-6">
        <div ref={printRef}>
          <ProductBarcodeLabel product={product} className="w-full" />
        </div>
      </div>

      {/* Print-Only Labels (matches the clean minimal barcode UI) */}
      <div
        className={`barcode-print-only ${copies === 1 ? "single-copy" : ""}`}
        aria-hidden="true"
      >
        {Array.from({ length: copies }).map((_, idx) => (
          <div key={idx} className="barcode-print-item">
            <ProductBarcodeLabel product={product} compact className="w-full" />
          </div>
        ))}
      </div>

      {/* Copies Selector & Action Buttons (Screen only) */}
      <div className="no-print flex flex-col items-center gap-3 w-full max-w-md">
        <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-2 shadow-xs">
          <span className="text-xs font-semibold text-slate-600">
            {t("products.barcodeCopies") || "Copies"}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={decreaseCopies}
              disabled={copies <= 1}
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              aria-label="Decrease copies"
            >
              <Minus size={14} />
            </button>
            <span className="w-8 text-center text-sm font-bold tabular-nums text-slate-900">
              {copies}
            </span>
            <button
              type="button"
              onClick={increaseCopies}
              disabled={copies >= 50}
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              aria-label="Increase copies"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 w-full">
          <button
            type="button"
            onClick={handlePrint}
            disabled={!isPrintReady}
            title={
              isPrintReady
                ? t("products.printBarcode") || "Print Barcode"
                : statusMessage
            }
            className={`w-[104px] px-3 py-2 flex items-center justify-center rounded-lg shadow-sm transition-all cursor-pointer group ${
              isPrintReady
                ? "bg-[#0f1525] text-white hover:bg-slate-800 active:scale-95"
                : "bg-slate-300 text-slate-500 cursor-not-allowed opacity-70"
            }`}
          >
            {!isPrintReady ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Printer
                size={18}
                strokeWidth={1.5}
                className="transition-transform group-hover:scale-110"
              />
            )}
          </button>

          <button
            type="button"
            onClick={handleSaveImage}
            disabled={loading === "img" || !isPrintReady}
            title={t("order.downloadImage") || "Download"}
            className="w-[104px] px-3 py-2 flex items-center justify-center bg-white text-slate-500 border border-slate-200 rounded-lg hover:bg-slate-50 active:scale-95 transition-all cursor-pointer group shadow-sm disabled:opacity-60"
          >
            {loading === "img" ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Download
                size={18}
                strokeWidth={1.5}
                className="transition-transform group-hover:scale-110"
              />
            )}
          </button>

          <button
            type="button"
            onClick={handleShare}
            disabled={loading === "share" || !isPrintReady}
            title={t("order.share") || "Share"}
            className="w-[104px] px-3 py-2 flex items-center justify-center bg-[#831843] text-white rounded-lg hover:bg-[#6c1236] active:scale-95 transition-all cursor-pointer group shadow-sm disabled:opacity-60"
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
      </div>
    </div>
  );
}
