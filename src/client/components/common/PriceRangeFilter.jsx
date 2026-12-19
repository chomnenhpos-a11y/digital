import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  DEFAULT_PRICE_RANGE,
  isPriceRangeActive,
  normalizePriceRange,
} from "../../../context/SearchContext";

const QUICK_PRESETS = [
  { key: "all", min: "", max: "", labelKey: "common.allPrices", fallback: "All Prices" },
  { key: "under-20", min: "0", max: "20", labelKey: "common.under20", fallback: "Under $20" },
  { key: "20-50", min: "20", max: "50", labelKey: "common.20to50", fallback: "$20 - $50" },
  { key: "50-100", min: "50", max: "100", labelKey: "common.50to100", fallback: "$50 - $100" },
  { key: "over-100", min: "100", max: "", labelKey: "common.over100", fallback: "Over $100" },
];

export default function PriceRangeFilter({
  value = DEFAULT_PRICE_RANGE,
  onChange,
  maxLimit = 500,
  className = "",
  align = "right",
}) {
  const { t } = useTranslation();
  const containerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);

  const normalizedValue = useMemo(() => normalizePriceRange(value), [value]);
  const [draftMin, setDraftMin] = useState(normalizedValue.min);
  const [draftMax, setDraftMax] = useState(normalizedValue.max);

  const sliderMax = Math.max(100, Math.ceil((Number(maxLimit) || 500) / 50) * 50);
  const active = isPriceRangeActive(normalizedValue);

  useEffect(() => {
    setDraftMin(normalizedValue.min);
    setDraftMax(normalizedValue.max);
  }, [normalizedValue.min, normalizedValue.max]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const numericDraftMin = Math.max(
    0,
    Math.min(sliderMax, draftMin === "" ? 0 : Number(draftMin) || 0)
  );
  const numericDraftMax = Math.max(
    0,
    Math.min(sliderMax, draftMax === "" ? sliderMax : Number(draftMax) || 0)
  );

  const lowSlider = Math.min(numericDraftMin, numericDraftMax);
  const highSlider = Math.max(numericDraftMin, numericDraftMax);
  const leftPercent = (lowSlider / sliderMax) * 100;
  const rightPercent = 100 - (highSlider / sliderMax) * 100;

  const summaryLabel = useMemo(() => {
    if (!active) return t("common.allPrices", "All Prices");
    const { min, max } = normalizedValue;
    if (min !== "" && max !== "") return `$${min} - $${max}`;
    if (min !== "") return `≥ $${min}`;
    return `≤ $${max}`;
  }, [active, normalizedValue, t]);

  const handleApply = (e) => {
    if (e) e.preventDefault();
    let cleanMin = draftMin === "" ? "" : String(Math.max(0, Number(draftMin) || 0));
    let cleanMax = draftMax === "" ? "" : String(Math.max(0, Number(draftMax) || 0));

    if (cleanMin !== "" && cleanMax !== "" && Number(cleanMin) > Number(cleanMax)) {
      const temp = cleanMin;
      cleanMin = cleanMax;
      cleanMax = temp;
    }

    onChange({ min: cleanMin, max: cleanMax });
    setIsOpen(false);
  };

  const handleReset = (e) => {
    if (e) e.stopPropagation();
    setDraftMin("");
    setDraftMax("");
    onChange(DEFAULT_PRICE_RANGE);
    setIsOpen(false);
  };

  const handlePresetClick = (preset) => {
    setDraftMin(preset.min);
    setDraftMax(preset.max);
    onChange({ min: preset.min, max: preset.max });
    setIsOpen(false);
  };

  const isPresetActive = (preset) =>
    normalizedValue.min === preset.min && normalizedValue.max === preset.max;

  const sanitizeNumberInput = (raw) => {
    if (raw === "") return "";
    const cleaned = raw.replace(/[^0-9.]/g, "");
    return cleaned;
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={t("common.priceRange", "Price Range")}
        className={`w-full h-10 inline-flex items-center justify-between gap-2 px-3 rounded border text-xs sm:text-sm font-medium transition-all cursor-pointer select-none ${
          active
            ? "border-red-700 bg-red-50/70 text-red-900 dark:border-[#5092D5] dark:bg-[#1A3556] dark:text-white"
            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-[#3A6899] dark:bg-[#122842] dark:text-slate-100 dark:hover:border-[#5092D5]"
        }`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <SlidersHorizontal
            size={15}
            className={`shrink-0 ${
              active
                ? "text-red-700 dark:text-[#6fb0f0]"
                : "text-red-700 dark:text-[#6fb0f0]"
            }`}
            aria-hidden="true"
          />
          <span className="truncate leading-khmer">{summaryLabel}</span>
        </span>

        <span className="inline-flex items-center gap-1 shrink-0">
          {active && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleReset}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleReset(e);
                }
              }}
              aria-label={t("common.reset", "Reset")}
              title={t("common.reset", "Reset")}
              className="w-4 h-4 rounded flex items-center justify-center hover:bg-red-200/70 dark:hover:bg-[#5092D5]/40 transition-colors"
            >
              <X size={12} />
            </span>
          )}
          <ChevronDown
            size={15}
            className={`text-slate-400 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>

      {/* Popover Panel */}
      <form
        onSubmit={handleApply}
        aria-hidden={!isOpen}
        className={`absolute top-full mt-2 z-50 w-72 sm:w-80 rounded border border-slate-200 bg-white dark:border-[#1F3D61] dark:bg-[#122842] shadow-xl p-4 space-y-4 transition-all duration-200 ease-out ${
          align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left"
        } ${
          isOpen
            ? "opacity-100 scale-100 translate-y-0 visible pointer-events-auto"
            : "opacity-0 scale-95 -translate-y-1.5 invisible pointer-events-none"
        }`}
      >
          {/* Header */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              {t("common.priceRange", "Price Range")}
            </span>
            {(draftMin !== "" || draftMax !== "" || active) && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 dark:text-[#6fb0f0] hover:underline cursor-pointer"
              >
                <RotateCcw size={12} />
                {t("common.reset", "Reset")}
              </button>
            )}
          </div>

          {/* Min & Max Inputs */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-300 mb-1">
                {t("common.minPrice", "Min Price")}
              </label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 pointer-events-none">
                  $
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={draftMin}
                  onChange={(e) => setDraftMin(sanitizeNumberInput(e.target.value))}
                  placeholder="0"
                  className="w-full h-9 pl-6 pr-2.5 text-sm rounded border border-slate-300 bg-white text-slate-800 outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20 dark:border-[#2A4E78] dark:bg-[#0C1D31] dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-300 mb-1">
                {t("common.maxPrice", "Max Price")}
              </label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 pointer-events-none">
                  $
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={draftMax}
                  onChange={(e) => setDraftMax(sanitizeNumberInput(e.target.value))}
                  placeholder={String(sliderMax)}
                  className="w-full h-9 pl-6 pr-2.5 text-sm rounded border border-slate-300 bg-white text-slate-800 outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20 dark:border-[#2A4E78] dark:bg-[#0C1D31] dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          {/* Dual-Handle Range Slider */}
          <div className="pt-1 pb-0.5">
            <div className="relative h-5 flex items-center">
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-[#1A3556] relative">
                <div
                  className="absolute top-0 bottom-0 rounded-full bg-red-700 dark:bg-[#5092D5]"
                  style={{ left: `${leftPercent}%`, right: `${rightPercent}%` }}
                />
              </div>

              <input
                type="range"
                min={0}
                max={sliderMax}
                step={5}
                value={lowSlider}
                onChange={(e) => {
                  const next = Math.min(Number(e.target.value), highSlider);
                  setDraftMin(String(next));
                }}
                aria-label={t("common.minPrice", "Min Price")}
                className="price-range-slider absolute inset-0 w-full appearance-none bg-transparent pointer-events-none"
              />
              <input
                type="range"
                min={0}
                max={sliderMax}
                step={5}
                value={highSlider}
                onChange={(e) => {
                  const next = Math.max(Number(e.target.value), lowSlider);
                  setDraftMax(next >= sliderMax ? "" : String(next));
                }}
                aria-label={t("common.maxPrice", "Max Price")}
                className="price-range-slider absolute inset-0 w-full appearance-none bg-transparent pointer-events-none"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-medium text-slate-400 mt-1">
              <span>$0</span>
              <span>${sliderMax}+</span>
            </div>
          </div>

          {/* Footer Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#1F3D61]">
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 rounded border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-[#2A4E78] dark:bg-[#0C1D31] dark:text-slate-300 dark:hover:bg-[#1A3556] transition-colors cursor-pointer"
            >
              {t("common.reset", "Reset")}
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded bg-red-700 hover:bg-red-800 dark:bg-[#5092D5] dark:hover:bg-[#3d7fc2] text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
            >
              {t("common.apply", "Apply")}
            </button>
          </div>
      </form>
    </div>
  );
}
