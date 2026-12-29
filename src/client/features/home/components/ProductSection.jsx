import { useMemo, useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { Icon } from "@iconify/react";
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";

import FilterTabs from "../../../components/common/FilterTabs";
import SectionHeader from "../../../components/common/SectionHeader";
import ProductGrid from "../../products/components/ProductGrid";
import ProductSkeletonGrid from "../../../components/common/ProductSkeletonGrid";
import FilterTabsSkeleton from "../../../components/common/FilterTabsSkeleton";
import EmptyState from "../../../components/common/EmptyState";

import {
  DEFAULT_PRICE_RANGE,
  isPriceRangeActive,
  matchesPriceRange,
  useSearch,
} from "../../../../context/SearchContext";
import { useBestSellers } from "../../../../hooks/useBestSellers";
import { useProductsQuery } from "../../../../queries/products/useProductQueries";
import { useCategoriesQuery } from "../../../../queries/categories/useCategoryQueries";
import { useTranslation } from "react-i18next";
import { getCategoryDisplayName } from "../../../../admin/features/Categories/utils/categoryUtils";

const PAGE_SIZE = 12;
const ALL_CATEGORIES_ID = "ALL_CATEGORIES";

export default function ProductSection({ allProductsRef, bestSellerRules }) {
  const { t, i18n } = useTranslation();
  const { shop_code } = useParams();

  const productsQuery = useProductsQuery({
    shop_code,
  });
  const { isPending: isProductsPending } = productsQuery;
  const { products: productsWithBadges } = useBestSellers({
    shopCode: shop_code,
    catalog: productsQuery,
    rules: bestSellerRules,
  });

  const { data: categories = [], isPending: isCategoriesPending } =
    useCategoriesQuery({
      shop_code,
    });

  const { searchItem = "", priceRange = DEFAULT_PRICE_RANGE } = useSearch();

  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORIES_ID);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isFilterOpen, setIsFilterOpen] = useState(true);
  const [headerHeight, setHeaderHeight] = useState(72);

  // Measure sticky header height so the category filter stays pinned right below it
  useEffect(() => {
    const updateHeaderHeight = () => {
      const headerEl = document.querySelector("header");
      if (headerEl) {
        setHeaderHeight(Math.round(headerEl.getBoundingClientRect().height));
      }
    };

    updateHeaderHeight();

    const headerEl = document.querySelector("header");
    let resizeObserver;
    if (headerEl && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updateHeaderHeight);
      resizeObserver.observe(headerEl);
    }

    window.addEventListener("resize", updateHeaderHeight);
    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener("resize", updateHeaderHeight);
    };
  }, []);

  const isProductLoading = isProductsPending || isCategoriesPending;
  const isSearching =
    searchItem.trim() !== "" || isPriceRangeActive(priceRange);

  const matchPriceRange = useCallback(
    (price) => matchesPriceRange(price, priceRange),
    [priceRange]
  );

  // Reset active category when switching shops or if the selected category no longer exists
  useEffect(() => {
    if (activeCategory === ALL_CATEGORIES_ID) return;
    const stillExists = categories.some(
      (cat) => String(cat.id) === String(activeCategory)
    );
    if (!stillExists && !isCategoriesPending) {
      setActiveCategory(ALL_CATEGORIES_ID);
    }
  }, [categories, activeCategory, isCategoriesPending]);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeCategory, searchItem, priceRange, shop_code]);

  const tabs = useMemo(() => {
    return [
      {
        id: ALL_CATEGORIES_ID,
        name: t("home.all", "All"),
      },
      ...categories.map((category) => ({
        id: String(category.id),
        name: getCategoryDisplayName(category, i18n.language),
      })),
    ];
  }, [categories, t, i18n.language]);

  const filteredProducts = useMemo(() => {
    if (!productsWithBadges.length) {
      return [];
    }

    const query = searchItem.trim().toLowerCase();

    return productsWithBadges
      .filter((product) => {
        if (activeCategory === ALL_CATEGORIES_ID) return true;
        return String(product.categoryId) === String(activeCategory);
      })
      .filter((product) => {
        if (!query) return true;
        return (
          (product.name || "").toLowerCase().includes(query) ||
          (product.sku || "").toLowerCase().includes(query) ||
          (product.categoryName || "").toLowerCase().includes(query) ||
          (product.categoryNameLocal || "").toLowerCase().includes(query)
        );
      })
      .filter((product) =>
        matchPriceRange(product.salePrice ?? product.price ?? 0)
      );
  }, [productsWithBadges, activeCategory, searchItem, matchPriceRange]);

  const visibleProducts = useMemo(() => {
    return filteredProducts.slice(0, visibleCount);
  }, [filteredProducts, visibleCount]);

  const hasMoreProducts = visibleCount < filteredProducts.length;

  const activeCategoryObj = useMemo(() => {
    if (activeCategory === ALL_CATEGORIES_ID) return null;
    return (
      categories.find((cat) => String(cat.id) === String(activeCategory)) ||
      null
    );
  }, [categories, activeCategory]);

  const sectionTitle = activeCategoryObj
    ? getCategoryDisplayName(activeCategoryObj, i18n.language)
    : t("home.allProducts", "All Products");

  const handleCategoryChange = (tabId) => {
    setActiveCategory(String(tabId));
  };

  const handleLoadMore = () => {
    setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filteredProducts.length));
  };

  return (
    <div className="space-y-5">
      {/* Sticky Category Filter Bar with Hide/Show Toggle */}
      <div
        id="category-sticky-nav"
        style={{ top: `${headerHeight}px` }}
        className="sticky z-30 -mx-3 px-3 sm:-mx-4 sm:px-4 py-0.5 bg-white/95 dark:bg-[#0C1D31]/95 backdrop-blur-md border-b border-slate-100 dark:border-[#1F3D61] transition-all"
      >
        <div className="flex items-center justify-between gap-2 m-1">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal
              size={15}
              className="text-red-800 dark:text-[#5092D5] shrink-0"
              aria-hidden="true"
            />
            <h2 className="text-sm md:text-base font-bold text-slate-800 dark:text-slate-100 leading-khmer truncate">
              {t("home.searchByCategory")}
            </h2>
            {!isFilterOpen && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-red-900 text-white dark:bg-[#5092D5] truncate max-w-[140px]">
                {activeCategoryObj
                  ? getCategoryDisplayName(activeCategoryObj, i18n.language)
                  : t("home.all", "All")}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsFilterOpen((prev) => !prev)}
            aria-expanded={isFilterOpen}
            aria-controls="category-filter-tabs-panel"
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded border border-slate-200 dark:border-[#3A6899] bg-slate-50 dark:bg-[#122842] hover:bg-slate-100 dark:hover:bg-[#193554] text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <span>
              {isFilterOpen
                ? t("common.hide", "Hide")
                : t("common.show", "Show")}
            </span>
            {isFilterOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div
          id="category-filter-tabs-panel"
          className={`grid transition-all duration-200 ease-out ${
            isFilterOpen
              ? "grid-rows-[1fr] opacity-100 mt-2"
              : "grid-rows-[0fr] opacity-0 mt-0"
          }`}
        >
          <div className="overflow-hidden">
            {isCategoriesPending ? (
              <FilterTabsSkeleton count={6} />
            ) : (
              <FilterTabs
                tabs={tabs}
                activeTab={activeCategory}
                onChange={handleCategoryChange}
              />
            )}
          </div>
        </div>
      </div>

      {/* Filtered Products Section */}
      <section ref={allProductsRef} className="space-y-4 scroll-mt-24">
        {isProductLoading ? (
          <ProductSkeletonGrid count={8} />
        ) : filteredProducts.length === 0 ? (
          <div className="py-12 text-center">
            <EmptyState
              title={
                isSearching
                  ? t("home.noProductsFound", "No matching products found")
                  : t("home.noProducts", "No products found")
              }
            />
          </div>
        ) : (
          <>
            <SectionHeader
              icon="ant-design:product-outlined"
              iconHeight="1.35em"
              title={sectionTitle}
              subtitle={`${filteredProducts.length} ${t("navigation.products", "Products")}`}
            />

            <ProductGrid products={visibleProducts} />

            {hasMoreProducts && (
              <div className="flex justify-center pt-3">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  className="inline-flex min-h-10 w-fit min-w-32 items-center justify-center gap-1.5 rounded border border-red-800 bg-red-700 px-4 py-2 text-xs font-medium text-white shadow-sm transition-all hover:border-red-800 hover:bg-red-900 hover:shadow active:scale-[0.98] cursor-pointer"
                >
                  <Icon icon="material-symbols:expand-more" height="1.3em" />
                  {t("home.loadMore")}
                </button>
              </div>
            )}

            {!hasMoreProducts && filteredProducts.length > PAGE_SIZE && (
              <div className="py-3 text-center text-xs text-slate-400">
                {t("home.showingAll")}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
