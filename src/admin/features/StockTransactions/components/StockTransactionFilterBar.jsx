import React, { useMemo, useState } from "react";
import { Search, ChevronDown, SlidersHorizontal, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import SearchSelectFilter from "../../../components/common/SearchSelectFilter";

export default function StockTransactionFilterBar({
  search,
  onSearchChange,
  transactionType,
  onTransactionTypeChange,
  productId,
  onProductIdChange,
  products = [],
  fromDate,
  onFromDateChange,
  toDate,
  onToDateChange,
  onReset,
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const { t } = useTranslation();

  const productOptions = useMemo(
    () =>
      products.map((product) => ({
        value: String(product.id),
        label: product.name,
        subtitle: product.sku || "",
        image: product.image || "",
        keywords: `${product.name} ${product.sku || ""}`,
      })),
    [products]
  );

  return (
    <div className="flex flex-col xl:flex-row gap-3 w-full bg-white p-3 rounded border border-slate-100 shadow-sm items-start xl:items-center">
      {/* Top Row: Search + Mobile Filter Toggle */}
      <div className="flex items-center gap-2 w-full xl:w-auto xl:flex-1">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-400" />
          </div>
          <input
            type="text"
            value={search}
            onChange={onSearchChange}
            className="block w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded bg-[#fcfafb] text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870d4c]/30 focus:bg-white text-xs sm:text-sm transition-all"
            placeholder={t("stockTransactions.placeholders.search")}
          />
        </div>

        {/* Mobile Filter Toggle Button */}
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className={`xl:hidden p-2.5 rounded border transition-colors flex items-center justify-center ${
            showAdvanced || transactionType || productId || fromDate || toDate
              ? "bg-[#870d4c]/5 border-[#870d4c]/20 text-[#870d4c]"
              : "bg-[#fcfafb] border-slate-200 text-slate-600 hover:bg-slate-100"
          }`}
          title={t("order.filter")}
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Expandable Filters (matches OrderFilterBar UI) */}
      <div
        className={`grid transition-all duration-300 ease-in-out xl:!grid-rows-[1fr] xl:!opacity-100 ${
          showAdvanced ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        } w-full xl:w-auto`}
      >
        <div className="overflow-hidden">
          <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-3 pt-3 border-t border-slate-100 xl:border-t-0 xl:pt-0 mt-3 xl:mt-0 h-full w-full">
            <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto">
              {/* Transaction Type Dropdown */}
              <div className="w-full sm:flex-1 xl:w-44 flex-shrink-0 relative">
                <select
                  value={transactionType}
                  onChange={onTransactionTypeChange}
                  className="appearance-none block w-full pl-3 pr-8 py-2.5 border border-slate-200 dark:border-[#3A6899] rounded bg-[#fcfafb] dark:bg-[#0C1D31] text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#870d4c]/30 dark:focus:ring-[#5092D5]/40 text-xs sm:text-sm cursor-pointer transition-all"
                >
                  <option value="" className="bg-white dark:bg-[#0C1D31] text-slate-800 dark:text-slate-100">
                    {t("stockTransactions.filters.allTypes")}
                  </option>
                  <option value="STOCK_IN" className="bg-white dark:bg-[#0C1D31] text-slate-800 dark:text-slate-100">
                    {t("stockTransactions.types.STOCK_IN")}
                  </option>
                  <option value="STOCK_OUT" className="bg-white dark:bg-[#0C1D31] text-slate-800 dark:text-slate-100">
                    {t("stockTransactions.types.STOCK_OUT")}
                  </option>
                  <option value="RETURN" className="bg-white dark:bg-[#0C1D31] text-slate-800 dark:text-slate-100">
                    {t("stockTransactions.types.RETURN")}
                  </option>
                  <option value="WASTE" className="bg-white dark:bg-[#0C1D31] text-slate-800 dark:text-slate-100">
                    {t("stockTransactions.types.WASTE")}
                  </option>
                </select>
                <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none">
                  <ChevronDown className="h-4 w-4 text-slate-400 dark:text-slate-300" />
                </div>
              </div>

              {/* Product Searchable Dropdown */}
              <div className="w-full sm:flex-1 xl:w-56 flex-shrink-0">
                <SearchSelectFilter
                  options={productOptions}
                  value={productId}
                  onChange={(val) => onProductIdChange({ target: { value: val } })}
                  allOptionLabel={t("stockTransactions.filters.allProducts")}
                  placeholder={t("stockTransactions.placeholders.selectProduct")}
                  showImage
                  clearable
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full xl:w-auto">
              {/* From Date */}
              <div className="w-full sm:flex-1 xl:w-32 relative">
                <label className="block xl:hidden text-[11px] font-medium text-slate-500 mb-0.5 pl-1">
                  {t("stockTransactions.filters.startDate")}
                </label>
                <input
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={onFromDateChange}
                  className="block w-full px-3 py-2.5 border border-slate-200 rounded bg-[#fcfafb] text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#870d4c]/30 text-xs sm:text-sm transition-all"
                  title={t("stockTransactions.filters.startDate")}
                />
              </div>

              {/* To Date */}
              <div className="w-full sm:flex-1 xl:w-32 relative">
                <label className="block xl:hidden text-[11px] font-medium text-slate-500 mb-0.5 pl-1">
                  {t("stockTransactions.filters.endDate")}
                </label>
                <input
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={onToDateChange}
                  className="block w-full px-3 py-2.5 border border-slate-200 rounded bg-[#fcfafb] text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#870d4c]/30 text-xs sm:text-sm transition-all"
                  title={t("stockTransactions.filters.endDate")}
                />
              </div>

              {/* Reset Button */}
              <div className="w-full sm:w-auto mt-2 sm:mt-0 xl:mt-0">
                <button
                  type="button"
                  onClick={onReset}
                  className="w-full sm:w-auto px-4 py-2.5 border border-slate-200 rounded bg-[#fcfafb] hover:bg-slate-100 text-slate-600 flex items-center justify-center gap-2 text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="sm:hidden xl:inline">{t("common.reset")}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
