import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Package, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";

/**
 * Reusable searchable select / combobox inspired by rich product-search dropdowns.
 *
 * Option shape:
 * {
 *   value: string | number,
 *   label: string,
 *   subtitle?: string,
 *   image?: string,
 *   badge?: string | number,
 *   keywords?: string,
 *   disabled?: boolean,
 * }
 */
export default function SearchSelectFilter({
  options = [],
  value = "",
  onChange,
  placeholder = "",
  emptyText,
  disabled = false,
  clearable = true,
  showImage = false,
  allOptionLabel = "",
  error = false,
  className = "",
}) {
  const { t } = useTranslation();
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [dropdownStyle, setDropdownStyle] = useState(null);
  const [brokenImages, setBrokenImages] = useState({});

  const normalizedValue = value === null || value === undefined ? "" : String(value);

  const selectedOption = useMemo(
    () => options.find((opt) => String(opt.value) === normalizedValue) || null,
    [options, normalizedValue]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = !q
      ? options
      : options.filter((opt) => {
          const hay = [opt.label, opt.subtitle, opt.keywords]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return hay.includes(q);
        });

    if (allOptionLabel && !q) {
      return [{ value: "", label: allOptionLabel, isAllOption: true }, ...base];
    }
    return base;
  }, [options, query, allOptionLabel]);

  // Update portal dropdown position when open / scrolling / resizing
  useEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpward = spaceBelow < 220 && rect.top > 240;

      setDropdownStyle({
        position: "fixed",
        left: rect.left,
        width: rect.width,
        zIndex: 90,
        ...(openUpward
          ? { bottom: window.innerHeight - rect.top + 4 }
          : { top: rect.bottom + 4 }),
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen]);

  // Close when clicking outside both trigger and portal menu
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event) => {
      const inTrigger = containerRef.current?.contains(event.target);
      const inMenu = dropdownRef.current?.contains(event.target);
      if (!inTrigger && !inMenu) {
        setIsOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const handleOpen = () => {
    if (disabled) return;
    setIsOpen(true);
    setHighlightedIndex(0);
  };

  const handleSelect = (option) => {
    if (option.disabled) return;
    onChange?.(option.value === "" ? "" : String(option.value));
    setIsOpen(false);
    setQuery("");
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange?.("");
    setQuery("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!isOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
      e.preventDefault();
      handleOpen();
      return;
    }
    if (!isOpen) return;

    if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      setQuery("");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredOptions[highlightedIndex];
      if (target && !target.disabled) {
        handleSelect(target);
      }
    }
  };

  const displayInputValue = isOpen ? query : selectedOption?.label || "";

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Trigger / Search Input */}
      <div
        onClick={() => {
          if (!disabled) {
            handleOpen();
            inputRef.current?.focus();
          }
        }}
        className={`flex items-center w-full rounded border transition-all bg-[#fcfafb] dark:bg-[#0C1D31] ${
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-text"
        } ${
          error
            ? "border-red-400 ring-1 ring-red-300 dark:border-red-500/70 dark:ring-red-500/30"
            : isOpen
              ? "border-[#870d4c] ring-2 ring-[#870d4c]/25 bg-white dark:border-[#5092D5] dark:ring-[#5092D5]/30"
              : "border-slate-200 dark:border-[#3A6899] hover:border-slate-300"
        }`}
      >
        <input
          ref={inputRef}
          type="text"
          value={displayInputValue}
          disabled={disabled}
          onFocus={handleOpen}
          onChange={(e) => {
            if (!isOpen) setIsOpen(true);
            setQuery(e.target.value);
            setHighlightedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder={
            isOpen
              ? placeholder || t("common.search")
              : selectedOption?.label || allOptionLabel || placeholder || t("common.search")
          }
          className="w-full pl-3 pr-2 py-2.5 text-xs sm:text-sm bg-transparent text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none truncate"
        />

        <div className="flex items-center gap-1 pr-2.5 shrink-0">
          {clearable && normalizedValue && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear selection"
              className="p-0.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform duration-200 pointer-events-none ${
              isOpen ? "rotate-180 text-[#870d4c]" : ""
            }`}
          />
        </div>
      </div>

      {/* Portal Dropdown Menu */}
      {isOpen &&
        dropdownStyle &&
        createPortal(
          <div
            ref={dropdownRef}
            style={dropdownStyle}
            className="bg-white dark:bg-[#0C1D31] border border-slate-200 dark:border-[#3A6899] rounded shadow-xl max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800"
          >
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs sm:text-sm text-slate-400">
                {emptyText || t("common.noResults", "No matching results")}
              </div>
            ) : (
              filteredOptions.map((option, idx) => {
                const isSelected = String(option.value) === normalizedValue;
                const isHighlighted = idx === highlightedIndex;
                const hasValidImage =
                  showImage && option.image && !brokenImages[option.value] && !option.isAllOption;

                return (
                  <button
                    key={String(option.value)}
                    type="button"
                    disabled={option.disabled}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelect(option)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                      option.disabled
                        ? "opacity-45 cursor-not-allowed bg-slate-50/50 dark:bg-slate-900/30"
                        : isSelected
                          ? "bg-[#870d4c]/8 dark:bg-[#5092D5]/20 cursor-pointer"
                          : isHighlighted
                            ? "bg-slate-100/80 dark:bg-slate-800/70 cursor-pointer"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                    }`}
                  >
                    {showImage && !option.isAllOption && (
                      <div className="w-9 h-9 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 shrink-0 overflow-hidden flex items-center justify-center">
                        {hasValidImage ? (
                          <img
                            src={option.image}
                            alt={option.label}
                            className="w-full h-full object-cover"
                            onError={() =>
                              setBrokenImages((prev) => ({ ...prev, [option.value]: true }))
                            }
                          />
                        ) : (
                          <Package className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {option.label}
                      </div>
                      {option.subtitle && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {option.subtitle}
                        </div>
                      )}
                    </div>

                    {option.badge !== undefined && option.badge !== null && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                        {option.badge}
                      </span>
                    )}

                    {isSelected && (
                      <Check className="h-4 w-4 text-[#870d4c] dark:text-[#5092D5] shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
