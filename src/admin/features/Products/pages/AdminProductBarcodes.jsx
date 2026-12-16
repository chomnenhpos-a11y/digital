import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Barcode from "react-barcode";
import {
  AlertTriangle,
  ArrowLeft,
  CheckSquare,
  ImageOff,
  PackageOpen,
  Printer,
  RotateCw,
  Square,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { useProductsQuery } from "../../../../queries/products/useProductQueries";
import { useCategoriesQuery } from "../../../../queries/categories/useCategoryQueries";
import { getCategoryDisplayName } from "../../Categories/utils/categoryUtils";
import { getProductBarcodeValue } from "../utils/productBarcode";
import ProductBarcodeLabel from "../components/ProductBarcodeLabel";
import PageHeader from "../../../components/common/PageHeader";
import SearchBar from "../../../components/common/SearchBar";
import FilterBar from "../../../components/common/FilterBar";
import Button from "../../../components/common/Button";
import DataCardSkeletonGrid from "../../../components/common/DataCardSkeleton";

export default function AdminProductBarcodes() {
  const { t, i18n } = useTranslation();

  const {
    data: products = [],
    isPending: isProductsLoading,
    isError: isProductsError,
    error: productsError,
    refetch: refetchProducts,
  } = useProductsQuery();

  const { data: categories = [], isPending: isCategoriesLoading } =
    useCategoriesQuery();

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ category: "" });
  const [selectedIds, setSelectedIds] = useState(() => new Set());

  const isLoading = isProductsLoading || isCategoriesLoading;

  const categoryFilters = useMemo(
    () => [
      {
        key: "category",
        label: t("products.category") || "Category",
        options: [
          t("common.all"),
          ...categories
            .map((c) => getCategoryDisplayName(c, i18n.language))
            .filter(Boolean),
        ],
        searchable: true,
      },
    ],
    [categories, i18n.language, t]
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products
      .filter((product) => {
        const barcodeValue = getProductBarcodeValue(product).toLowerCase();
        const matchSearch =
          !query ||
          String(product.name || "").toLowerCase().includes(query) ||
          String(product.sku || "").toLowerCase().includes(query) ||
          barcodeValue.includes(query);

        const matchCategory =
          !filters.category ||
          filters.category === t("common.all") ||
          product.categoryName === filters.category ||
          product.categoryNameLocal === filters.category ||
          getCategoryDisplayName(product, i18n.language) === filters.category;

        return matchSearch && matchCategory;
      })
      .sort((a, b) => b.id - a.id);
  }, [products, search, filters.category, t, i18n.language]);

  const productsToPrint = useMemo(() => {
    if (selectedIds.size === 0) return filteredProducts;
    return filteredProducts.filter((p) => selectedIds.has(p.id));
  }, [filteredProducts, selectedIds]);

  const allFilteredSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedIds.has(p.id));

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
      return;
    }
    setSelectedIds(new Set(filteredProducts.map((p) => p.id)));
  };

  const handlePrintBatch = () => {
    if (productsToPrint.length === 0) return;
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Print-only stylesheet: hides admin chrome and prints clean barcode sheet */}
      <style>{`
        .barcode-batch-print-only {
          display: none;
        }
        @media print {
          body * {
            visibility: hidden !important;
          }
          .barcode-batch-print-only,
          .barcode-batch-print-only * {
            visibility: visible !important;
          }
          .barcode-batch-print-only {
            display: grid !important;
            grid-template-columns: repeat(3, 1fr) !important;
            gap: 8mm !important;
            position: fixed !important;
            inset: 0 !important;
            width: 100% !important;
            padding: 8mm !important;
            background: #ffffff !important;
            align-content: start !important;
          }
          .barcode-batch-print-card {
            border: 1px solid #cbd5e1 !important;
            padding: 3mm !important;
            background: #ffffff !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      {/* Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          title={t("products.barcodesPageTitle") || "Product Barcodes"}
          description={
            t("products.barcodesPageDescription") ||
            "View, search, and print barcodes for all products."
          }
        />

        <Link
          to="/admin/products"
          className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
        >
          <ArrowLeft size={16} />
          <span>{t("products.backToProducts") || "Back to Products"}</span>
        </Link>
      </div>

      {/* Toolbar */}
      <div className="no-print bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              t("products.searchBarcodePlaceholder") ||
              "Search by product name or SKU..."
            }
            className="w-full sm:max-w-xs"
          />

          <FilterBar
            filters={categoryFilters}
            values={filters}
            onChange={handleFilterChange}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleSelectAll}
            disabled={filteredProducts.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-[#fcfafb] text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {allFilteredSelected ? (
              <CheckSquare size={15} className="text-[#870d4c]" />
            ) : (
              <Square size={15} className="text-slate-400" />
            )}
            <span>
              {allFilteredSelected
                ? t("products.clearSelection") || "Clear Selection"
                : t("products.selectAll") || "Select All"}
            </span>
          </button>

          <Button
            variant="primary"
            onClick={handlePrintBatch}
            disabled={productsToPrint.length === 0 || isLoading}
            className="h-[38px] px-4 text-xs"
          >
            <Printer size={15} className="mr-1.5" />
            <span>
              {selectedIds.size > 0
                ? t("products.printSelectedBarcodes", {
                    count: productsToPrint.length,
                  }) || `Print Selected (${productsToPrint.length})`
                : t("products.printAllBarcodes", {
                    count: productsToPrint.length,
                  }) || `Print All (${productsToPrint.length})`}
            </span>
          </Button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <DataCardSkeletonGrid count={8} />
        </div>
      ) : isProductsError ? (
        <div className="no-print bg-white border border-slate-200 rounded-2xl p-10 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mb-3 border border-rose-200">
            <AlertTriangle size={24} />
          </div>
          <h3 className="text-base font-bold text-slate-800 mb-1">
            {t("common.error") || "Error"}
          </h3>
          <p className="text-sm text-slate-500 mb-4 max-w-sm">
            {productsError?.message || "Failed to load products."}
          </p>
          <button
            type="button"
            onClick={() => refetchProducts()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCw size={15} />
            <span>{t("common.retry") || "Retry"}</span>
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="no-print bg-white border border-slate-200 border-dashed rounded-2xl p-12 text-center flex flex-col items-center text-slate-400">
          <PackageOpen size={52} strokeWidth={1.5} className="mb-3 text-slate-300" />
          <h3 className="text-base font-semibold text-slate-600 mb-1">
            {t("common.noProductsFound") || "Product not found"}
          </h3>
          <p className="text-sm">
            {t("sales.changeSearchOrFilter") ||
              "Please try changing your search or filters."}
          </p>
        </div>
      ) : (
        <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredProducts.map((product) => {
            const barcodeValue = getProductBarcodeValue(product);
            const isSelected = selectedIds.has(product.id);
            const price = Number(product.price || 0);
            const salePrice = Number(product.salePrice ?? price);
            const hasDiscount = salePrice < price;

            return (
              <div
                key={product.id}
                className={`bg-white rounded-2xl border transition-all p-4 flex flex-col justify-between gap-3 shadow-xs ${
                  isSelected
                    ? "border-[#870d4c] ring-2 ring-[#870d4c]/15"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                {/* Card Top: Select + Product Info + Print Icon */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleSelect(product.id)}
                      className="mt-0.5 shrink-0 text-slate-400 hover:text-[#870d4c] transition-colors cursor-pointer"
                      aria-label={`Select ${product.name}`}
                    >
                      {isSelected ? (
                        <CheckSquare size={18} className="text-[#870d4c]" />
                      ) : (
                        <Square size={18} />
                      )}
                    </button>

                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-10 w-10 rounded-lg object-cover shrink-0 border border-slate-100"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-[#fcfafb] border border-slate-100 flex items-center justify-center shrink-0">
                        <ImageOff size={16} className="text-slate-400" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <h3
                        className="text-sm font-bold text-slate-900 truncate"
                        title={product.name}
                      >
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-500 truncate">
                        {getCategoryDisplayName(product, i18n.language) || "—"}
                      </p>
                    </div>
                  </div>

                  <Link
                    to={`/print/barcode/${product.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 shrink-0 bg-[#fcfafb] border border-slate-200 rounded-xl text-violet-600 hover:bg-violet-50 hover:border-violet-200 hover:text-violet-700 transition-all"
                    title={t("products.printBarcode") || "Print Barcode"}
                    aria-label={t("products.printBarcode") || "Print Barcode"}
                  >
                    <Printer size={16} />
                  </Link>
                </div>

                {/* Barcode SVG */}
                <div className="bg-white border border-slate-100 rounded-xl p-2 flex items-center justify-center overflow-hidden [&_svg]:max-w-full [&_svg]:h-auto">
                  <Barcode
                    value={barcodeValue}
                    format="CODE128"
                    renderer="svg"
                    width={1.8}
                    height={56}
                    background="#ffffff"
                    lineColor="#000000"
                    margin={8}
                    displayValue={true}
                    fontSize={13}
                    textMargin={5}
                    font="monospace"
                  />
                </div>

                {/* Card Footer: Price & Stock */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                  <div className="flex items-baseline gap-1.5">
                    {hasDiscount && (
                      <span className="text-slate-400 line-through tabular-nums">
                        ${price.toFixed(2)}
                      </span>
                    )}
                    <span className="font-bold text-emerald-700 tabular-nums">
                      ${salePrice.toFixed(2)}
                    </span>
                  </div>

                  <span className="text-slate-500 font-medium">
                    {t("products.stock")}:{" "}
                    <strong className="text-slate-800">
                      {product.stockQuantity}
                    </strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Batch Print Sheet (Hidden on screen, visible on window.print()) */}
      <div className="barcode-batch-print-only" aria-hidden="true">
        {productsToPrint.map((product) => (
          <ProductBarcodeLabel
            key={product.id}
            product={product}
            compact
            className="barcode-batch-print-card w-full"
          />
        ))}
      </div>
    </div>
  );
}
