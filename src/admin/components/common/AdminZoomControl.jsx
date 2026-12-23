import React, { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

export const ADMIN_ZOOM_STORAGE_KEY = "admin-ui-zoom";
export const ADMIN_ZOOM_CHANGE_EVENT = "admin-ui-zoom-change";
const MIN_ZOOM = 80;
const MAX_ZOOM = 110;
const ZOOM_STEP = 5;
const DEFAULT_ZOOM = 90;
const MD_MEDIA_QUERY = "(min-width: 768px)";

function clampZoom(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return DEFAULT_ZOOM;
  const snapped = Math.round(numeric / ZOOM_STEP) * ZOOM_STEP;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, snapped));
}

export function getSavedAdminZoom() {
  if (typeof window === "undefined") return DEFAULT_ZOOM;
  try {
    const saved = localStorage.getItem(ADMIN_ZOOM_STORAGE_KEY);
    if (saved == null) return DEFAULT_ZOOM;
    return clampZoom(saved);
  } catch {
    return DEFAULT_ZOOM;
  }
}

export default function AdminZoomControl() {
  const { t } = useTranslation();
  const [zoom, setZoom] = useState(getSavedAdminZoom);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const mediaQuery = window.matchMedia(MD_MEDIA_QUERY);

    const applyZoom = () => {
      if (mediaQuery.matches) {
        document.documentElement.style.fontSize = `${zoom}%`;
      } else {
        document.documentElement.style.fontSize = "";
      }
    };

    applyZoom();

    try {
      localStorage.setItem(ADMIN_ZOOM_STORAGE_KEY, String(zoom));
    } catch {
      // ignore storage errors
    }

    window.dispatchEvent(
      new CustomEvent(ADMIN_ZOOM_CHANGE_EVENT, { detail: { zoom } })
    );

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", applyZoom);
    } else if (typeof mediaQuery.addListener === "function") {
      mediaQuery.addListener(applyZoom);
    }

    return () => {
      if (typeof mediaQuery.removeEventListener === "function") {
        mediaQuery.removeEventListener("change", applyZoom);
      } else if (typeof mediaQuery.removeListener === "function") {
        mediaQuery.removeListener(applyZoom);
      }
    };
  }, [zoom]);

  // Reset inline font-size when leaving Admin layout
  useEffect(() => {
    return () => {
      if (typeof document !== "undefined") {
        document.documentElement.style.fontSize = "";
      }
    };
  }, []);

  const handleDecrease = () => {
    setZoom((prev) => clampZoom(prev - ZOOM_STEP));
  };

  const handleIncrease = () => {
    setZoom((prev) => clampZoom(prev + ZOOM_STEP));
  };

  const handleReset = () => {
    setZoom(DEFAULT_ZOOM);
  };

  return (
    <div
      role="group"
      aria-label={t("common.zoom", "Zoom")}
      className="inline-flex h-9 items-center gap-0.5 rounded border border-slate-200 dark:border-[#3A6899] bg-slate-100 dark:bg-[#0C1D31] p-0.5 shrink-0"
    >
      <button
        type="button"
        onClick={handleDecrease}
        disabled={zoom <= MIN_ZOOM}
        aria-label={t("common.zoomOut", "Zoom Out")}
        title={t("common.zoomOut", "Zoom Out")}
        className="inline-flex h-full w-7 items-center justify-center rounded text-white bg-[#9d1159]/90 dark:bg-[#287fdc] hover:bg-[#9d1159] hover:text-white dark:text-white dark:hover:bg-[#193554] dark:hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <Minus size={14} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={handleReset}
        title={t("common.resetZoom", {
          zoom: DEFAULT_ZOOM,
          defaultValue: `Reset Zoom (${DEFAULT_ZOOM}%)`,
        })}
        className="inline-flex h-full min-w-[3rem] items-center justify-center rounded px-1.5 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200 dark:hover:bg-[#193554] dark:hover:text-white transition-colors cursor-pointer"
      >
        {zoom}%
      </button>

      <button
        type="button"
        onClick={handleIncrease}
        disabled={zoom >= MAX_ZOOM}
        aria-label={t("common.zoomIn", "Zoom In")}
        title={t("common.zoomIn", "Zoom In")}
        className="inline-flex h-full w-7 items-center justify-center rounded  text-white bg-[#9d1159]/90 dark:bg-[#287fdc] hover:bg-[#9d1159] hover:text-white dark:text-white dark:hover:bg-[#193554] dark:hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <Plus size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
