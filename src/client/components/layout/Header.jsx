import { useState, useEffect, useRef, useMemo } from "react";
import {
  Search,
  ShoppingBag,
  Store,
  X,
  ArrowUpRight,
  PackageSearch,
  Tag,
  SlidersHorizontal,
  ChevronDown,
  MoreVertical,
} from "lucide-react";
import Container from "./Container";
import { useSearch } from "../../../context/SearchContext";
import { useCart } from "../../../context/CartContext";
import { Link, useNavigate, useLocation, useParams } from "react-router-dom";
import { usePublicSettingsQuery } from "../../../queries/settings/useSettingQueries";
import { useProductsQuery } from "../../../queries/products/useProductQueries";
import { buildPreservedShopPath } from "../../features/cart/utils/staffReferral";
import LanguageSwitcher from "../../../components/LanguageSwitcher";
import ThemeToggle from "../../../components/ThemeToggle";
import { useTheme } from "../../../context/ThemeContext";
import PriceRangeFilter from "../common/PriceRangeFilter";
import { useTranslation } from "react-i18next";
import { getCategoryDisplayName } from "../../../admin/features/Categories/utils/categoryUtils";
import ViewModeSelector from "../common/ViewModeSelector";
import CustomerAccountMenu from "../common/CustomerAccountMenu";
import { useCustomerAuth } from "../../../context/CustomerAuthContext";
import { saveLastShopPath } from "../../features/customer/utils/customerNavigation";
import { useShopCurrency } from "../../../hooks/useShopCurrency";

const VIEW_MODE_STORAGE_KEY = "client-view-mode";

function isMobileDeviceScreen() {
  if (typeof window === "undefined") return false;
  return Math.min(window.screen.width, window.screen.height) < 768;
}

function getSavedViewMode() {
  if (typeof window === "undefined") return "mobile";

  const savedViewMode = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
  return savedViewMode === "desktop" || savedViewMode === "mobile"
    ? savedViewMode
    : "mobile";
}

export default function Header() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { searchItem, setSearchItem, priceRange, setPriceRange } = useSearch();
  const { cartCount, setIsCartOpen } = useCart();
  const { isDark } = useTheme();
  const { isAuthenticated } = useCustomerAuth();
  const { shop_code } = useParams();

  const { data: settingData, isLoading } = usePublicSettingsQuery(shop_code);
  const { formatDual, formatPrimary } = useShopCurrency(settingData);
  const { data: products = [], isPending: isProductsPending } = useProductsQuery({ shop_code });

  const shopRoute = settingData?.shop_code || shop_code;
  const shopPath = shopRoute
    ? buildPreservedShopPath(`/${encodeURIComponent(shopRoute)}`, location.search)
    : "/";

  useEffect(() => {
    if (shopRoute) {
      saveLastShopPath(shopPath);
    }
  }, [shopRoute, shopPath]);
  const [imgError, setImgError] = useState(false);
  const [requestedViewMode, setRequestedViewMode] = useState(getSavedViewMode);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isMobileSearchExpanded, setIsMobileSearchExpanded] = useState(false);
  const [isMobileOptionsOpen, setIsMobileOptionsOpen] = useState(false);
  const desktopSearchRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const mobileSearchToggleRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const mobileOptionsRef = useRef(null);
  const tabletOptionsRef = useRef(null);

  const shopName = settingData?.shop_name || "Shop";
  const rawLogo = settingData?.logo;
  const [showViewportSwitch, setShowViewportSwitch] = useState(isMobileDeviceScreen);

  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';
  const logoUrl = rawLogo
    ? (rawLogo.startsWith('http') ? rawLogo : `${baseUrl}${rawLogo.startsWith('/') ? '' : '/'}${rawLogo}`)
    : "";

  const maxProductPrice = useMemo(() => {
    const highest = products.reduce((max, p) => {
      const val = Number(p?.salePrice ?? p?.price ?? 0);
      return Number.isFinite(val) && val > max ? val : max;
    }, 0);
    return Math.max(200, Math.ceil(highest / 50) * 50);
  }, [products]);

  const suggestions = useMemo(() => {
    const query = searchItem.trim().toLowerCase();
    if (!query) return [];

    return products.filter((product) => {
      const matchName = (product.name || "").toLowerCase().includes(query);
      const matchSku = (product.sku || "").toLowerCase().includes(query);
      const matchCat =
        (product.categoryName || "").toLowerCase().includes(query) ||
        (product.categoryNameLocal || "").toLowerCase().includes(query);
      return matchName || matchSku || matchCat;
    });
  }, [products, searchItem]);

  const visibleSuggestions = useMemo(() => {
    return suggestions.slice(0, 5);
  }, [suggestions]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      const target = event.target;

      if (desktopSearchRef.current && !desktopSearchRef.current.contains(target)) {
        setIsDropdownOpen(false);
      }

      const clickedInsideCompactOptions =
        (mobileOptionsRef.current && mobileOptionsRef.current.contains(target)) ||
        (tabletOptionsRef.current && tabletOptionsRef.current.contains(target));

      if (isMobileOptionsOpen && !clickedInsideCompactOptions) {
        setIsMobileOptionsOpen(false);
      }

      const clickedMobileSearchToggle =
        mobileSearchToggleRef.current && mobileSearchToggleRef.current.contains(target);

      if (
        isMobileSearchOpen &&
        !clickedMobileSearchToggle &&
        mobileSearchRef.current &&
        !mobileSearchRef.current.contains(target)
      ) {
        setIsDropdownOpen(false);
        if (!searchItem.trim()) {
          closeMobileSearch();
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMobileSearchOpen, isMobileOptionsOpen, searchItem]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsDropdownOpen(false);
        setIsMobileOptionsOpen(false);
        if (isMobileSearchOpen && !searchItem.trim()) {
          closeMobileSearch();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobileSearchOpen, searchItem]);

  useEffect(() => {
    if (!shop_code) return;

    let manifestLink = document.querySelector('link[rel="manifest"]');
    if (!manifestLink) {
      manifestLink = document.createElement("link");
      manifestLink.rel = "manifest";
      document.head.appendChild(manifestLink);
    }
    
    const newManifestUrl = `${baseUrl}/api/manifest?shop_code=${shop_code}`;
    if (manifestLink.getAttribute('href') !== newManifestUrl) {
      manifestLink.setAttribute('href', newManifestUrl);
    }
  }, [shop_code, baseUrl]);

  useEffect(() => {
    setRequestedViewMode(getSavedViewMode());

    const handleViewModeChange = (event) => {
      const nextMode = event.detail?.mode;
      if (nextMode === "desktop" || nextMode === "mobile") {
        setRequestedViewMode(nextMode);
      }
    };

    window.addEventListener("client-view-mode-change", handleViewModeChange);
    return () => {
      window.removeEventListener("client-view-mode-change", handleViewModeChange);
    };
  }, []);

  useEffect(() => {
    const syncScreenMode = () => setShowViewportSwitch(isMobileDeviceScreen());

    window.addEventListener("resize", syncScreenMode);
    window.addEventListener("orientationchange", syncScreenMode);
    return () => {
      window.removeEventListener("resize", syncScreenMode);
      window.removeEventListener("orientationchange", syncScreenMode);
    };
  }, []);

  const handleSelectProduct = (productId) => {
    setIsDropdownOpen(false);
    resetMobileSearch();
    navigate(buildPreservedShopPath(`/${shop_code}/products/${productId}`, location.search));
  };

  const handleViewAllResults = () => {
    setIsDropdownOpen(false);
    if (!location.pathname.startsWith(`/${shop_code}`) || location.pathname.includes('/products/')) {
      navigate(buildPreservedShopPath(`/${shop_code}`, location.search));
    } else {
      window.scrollTo({ top: 400, behavior: 'smooth' });
    }
  };

  /* Mobile search reveal/hide: GPU-composited overlay below header (zero page reflow). */
  const openMobileSearch = () => {
    setIsMobileOptionsOpen(false);
    setIsMobileSearchOpen(true);
    setIsMobileSearchExpanded(false);
    setIsDropdownOpen(false);
  };

  const resetMobileSearch = () => {
    mobileSearchInputRef.current?.blur();
    setIsMobileSearchOpen(false);
    setIsMobileSearchExpanded(false);
    setIsDropdownOpen(false);
    setSearchItem("");
  };

  const closeMobileSearch = resetMobileSearch;

  const viewportSwitch = showViewportSwitch ? <ViewModeSelector variant="toggle" /> : null;
  const hideMobilePriceFilter = isMobileSearchExpanded || searchItem.trim().length > 0;

  const renderCompactOptionsMenu = (ref) => (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setIsMobileOptionsOpen((prev) => !prev)}
        aria-label={t('navigation.settings')}
        aria-expanded={isMobileOptionsOpen}
        aria-haspopup="menu"
        className={`w-9 h-9 shrink-0 rounded border flex items-center justify-center transition-all duration-200 cursor-pointer ${
          isMobileOptionsOpen
            ? "border-red-800 bg-red-50 text-red-800 dark:border-[#5092D5] dark:bg-[#193554] dark:text-[#7db9f5]"
            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#3A6899] dark:text-slate-200"
        }`}
      >
        {isMobileOptionsOpen ? (
          <X className="w-5 h-5" />
        ) : (
          <MoreVertical className="w-5 h-5" />
        )}
      </button>

      <div
        role="menu"
        aria-hidden={!isMobileOptionsOpen}
        className={`absolute right-0 top-full mt-2 w-64 rounded border border-slate-200 dark:border-[#3A6899] bg-white shadow-2xl z-50 p-3 space-y-2.5 origin-top-right transition-all duration-200 ease-out ${
          isMobileOptionsOpen
            ? "opacity-100 scale-100 translate-y-0 visible pointer-events-auto"
            : "opacity-0 scale-95 -translate-y-1.5 invisible pointer-events-none"
        }`}
      >
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1 pb-1.5 border-b border-slate-100 dark:border-[#23456b]">
          {t('navigation.settings')}
        </div>

        <CustomerAccountMenu compact onActionComplete={() => setIsMobileOptionsOpen(false)}>
          {/* Language */}
          <div className="flex items-center justify-between gap-3 px-1 py-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-khmer">
              {t('language.label')}
            </span>
            <LanguageSwitcher className="scale-90 origin-right" />
          </div>

          {/* Dark / Light Mode */}
          <div className="flex items-center justify-between gap-3 px-1 py-1 border-t border-slate-100 dark:border-[#23456b] pt-2.5">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-khmer">
              {isDark ? t('common.darkMode') : t('common.lightMode')}
            </span>
            <ThemeToggle className="w-8 h-8" />
          </div>

          {/* Mobile / Desktop View Switch */}
          {showViewportSwitch && (
            <div className="flex items-center justify-between gap-3 px-1 py-1 border-t border-slate-100 dark:border-[#23456b] pt-2.5">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-khmer">
                {t('viewMode.displayMode')}
              </span>
              {viewportSwitch}
            </div>
          )}
        </CustomerAccountMenu>
      </div>
    </div>
  );

  const searchDropdown =
    isDropdownOpen &&
    searchItem.trim().length > 0 && (
      <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded shadow-2xl border border-slate-100 z-50 overflow-hidden">
        <div className="p-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-red-600" />
            {t('home.searchSuggestions')}
          </span>
          <span className="text-[11px] text-slate-400 font-medium">
            {suggestions.length} {t('home.searchResults', { count: suggestions.length })}
          </span>
        </div>

        {isProductsPending ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="w-10 h-10 bg-slate-200 rounded shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : suggestions.length === 0 ? (
          <div className="py-8 px-4 text-center">
            <PackageSearch className="w-10 h-10 text-slate-300 mx-auto mb-2 stroke-[1.5]" />
            <p className="text-sm font-semibold text-slate-600">
              {t('home.noProductsFound')}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              "{searchItem}"
            </p>
          </div>
        ) : (
          <div>
            <div className="divide-y divide-slate-100 max-h-[320px] overflow-y-auto">
              {visibleSuggestions.map((product) => {
                const displayPrice = Number(product.salePrice > 0 ? product.salePrice : product.price || 0);
                const originalPrice = product.salePrice > 0 && product.price > product.salePrice ? Number(product.price) : null;
                const hasStock = (product.stockQuantity ?? product.stock ?? 0) > 0;

                return (
                  <div
                    key={product.id}
                    onClick={() => handleSelectProduct(product.id)}
                    className="group flex items-center gap-3 p-2.5 sm:p-3 hover:bg-red-50/50 transition-colors cursor-pointer"
                  >
                    <div className="relative w-11 h-11 rounded overflow-hidden bg-slate-100 shrink-0 border border-slate-200/60">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <Store className="w-5 h-5" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs sm:text-sm font-semibold text-slate-800 line-clamp-1 group-hover:text-red-700 transition-colors">
                        {product.name}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] sm:text-xs text-slate-400 font-medium truncate">
                          {getCategoryDisplayName(product, i18n.language) || t('product.general')}
                        </span>
                        {!hasStock && (
                          <span className="text-[9px] font-bold text-red-500 bg-red-100 px-1.5 py-0.5 rounded">
                            {t('product.outOfStock')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex items-center gap-2">
                      <div>
                        <div className="text-xs sm:text-sm font-bold text-red-700">
                          {formatDual(displayPrice).primary}
                        </div>
                        {formatDual(displayPrice).secondary && (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                            {formatDual(displayPrice).secondary}
                          </div>
                        )}
                        {originalPrice && (
                          <div className="text-[10px] text-slate-400 line-through">
                            {formatPrimary(originalPrice)}
                          </div>
                        )}
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-red-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>
                  </div>
                );
              })}
            </div>

            {suggestions.length > 0 && (
              <button
                type="button"
                onClick={handleViewAllResults}
                className="w-full py-2.5 px-4 bg-slate-50 hover:bg-red-600 dark:hover:bg-[#5092D5] text-slate-600 hover:text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 border-t border-slate-100"
              >
                {t('home.viewAllResults', { count: suggestions.length })}
              </button>
            )}
          </div>
        )}
      </div>
    );

  return (
    <header className="sticky top-0 z-50 md:shadow-md shadow-lg bg-white md:border-b md:border-slate-100 md:dark:border-[#5092D5] border-b-2 border-red-800">
      <Container className="w-full py-3 md:py-4">
        <div className="flex flex-col md:flex-row md:items-center gap-0 md:gap-4">

          {/* ============ ROW 1: logo + shop name (left) / mobile controls (right) ============ */}
          <div className="flex items-center justify-between gap-2 md:gap-4 md:flex-none">
            <Link to={shopPath} className="flex items-center gap-2 min-w-0 md:overflow-visible">
              {isLoading ? (
                <div className="flex items-center gap-2 animate-pulse">
                  <div className="w-9 h-9 md:w-10 md:h-10 bg-slate-200 rounded shrink-0" />
                  <div className="h-6 w-28 md:w-32 bg-slate-200 rounded " />
                </div>
              ) : (
                <>
                  {logoUrl && !imgError ? (
                    <img
                      src={logoUrl}
                      alt={shopName}
                      className="w-9 h-9 md:w-11 md:h-11 lg:w-14 lg:h-14 object-cover rounded border-[1px] border-red-800 shrink-0"
                      onError={() => setImgError(true)}
                    />
                  ) : (
                    <div className="w-9 h-9 md:w-11 md:h-11 lg:w-14 lg:h-14 bg-red-100 text-red-800 rounded flex items-center justify-center shrink-0">
                      <Store size={18} />
                    </div>
                  )}
                  <span className="font-bold text-lg text-red-900 dark:!text-white truncate md:whitespace-nowrap">
                    {shopName}
                  </span>
                </>
              )}
            </Link>

            <div className="flex items-center gap-2 shrink-0 md:hidden">
              <button
                ref={mobileSearchToggleRef}
                type="button"
                onClick={() => (isMobileSearchOpen ? closeMobileSearch() : openMobileSearch())}
                aria-label={t('common.search')}
                aria-expanded={isMobileSearchOpen}
                className="relative w-9 h-9 shrink-0 rounded bg-red-800 text-white flex items-center justify-center shadow-sm shadow-red-900/20 hover:bg-red-900 active:scale-95 transition-all duration-200 cursor-pointer"
              >
                <Search
                  className={`w-5 h-5 absolute transition-all duration-200 ease-out ${
                    isMobileSearchOpen ? "opacity-0 scale-75 rotate-90" : "opacity-100 scale-100 rotate-0"
                  }`}
                />
                <X
                  className={`w-5 h-5 absolute transition-all duration-200 ease-out ${
                    isMobileSearchOpen ? "opacity-100 scale-100 rotate-0" : "opacity-0 scale-75 -rotate-90"
                  }`}
                />
              </button>

              {renderCompactOptionsMenu(mobileOptionsRef)}
            </div>
          </div>

          {/* ============ TABLET & DESKTOP SEARCH + FILTERS ============ */}
          <div className="hidden md:flex flex-1 items-center gap-3 lg:gap-4 min-w-0">
            <div ref={desktopSearchRef} className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 pointer-events-none z-10" />
              <input
                type="text"
                value={searchItem}
                onChange={(e) => {
                  setSearchItem(e.target.value);
                  setIsDropdownOpen(true);
                }}
                onFocus={() => {
                  if (searchItem.trim()) setIsDropdownOpen(true);
                }}
                placeholder={t('common.search')}
                className="w-full h-10 bg-slate-100 hover:bg-slate-200/70 focus:bg-white border border-slate-200 dark:border-[#3A6899] dark:hover:border-[#5092D5] dark:focus:border-[#5092D5] rounded pl-11 pr-10 text-sm leading-khmer outline-none focus:ring-2 focus:ring-red-400 focus:shadow-lg focus:shadow-red-900/10 placeholder:text-slate-400 transition-all duration-300"
              />

              {searchItem && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchItem("");
                    setIsDropdownOpen(false);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded transition-colors z-10"
                  aria-label={t('home.clearSearch')}
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {searchDropdown}
            </div>

            <PriceRangeFilter
              value={priceRange}
              onChange={setPriceRange}
              maxLimit={maxProductPrice}
              className="min-w-[148px] shrink-0"
              align="right"
            />
          </div>

          {/* ============ TABLET OPTIONS MENU (same compact menu as mobile) ============ */}
          <div className="hidden md:flex lg:hidden items-center gap-2 shrink-0">
            {renderCompactOptionsMenu(tabletOptionsRef)}
          </div>

          {/* ============ DESKTOP CONTROLS ============ */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            {!isAuthenticated && (
              <>
                <div className="h-10 px-2.5 rounded border border-slate-200 dark:border-[#3A6899] bg-slate-50/70 flex items-center">
                  <LanguageSwitcher className="scale-90" />
                </div>

                {viewportSwitch}

                <ThemeToggle className="w-10 h-10 border-slate-200 dark:border-[#3A6899]" />

                <span className="h-6 w-px bg-slate-200 dark:bg-[#23456b] mx-0.5" aria-hidden="true" />
              </>
            )}

            {isAuthenticated && viewportSwitch}

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                aria-label="Open cart"
                className="relative h-10 w-10 rounded border border-slate-200 dark:border-[#3A6899] bg-white text-slate-700 hover:border-red-700 hover:bg-red-50 hover:text-red-700 dark:hover:border-[#5092D5] dark:hover:bg-[#193554] dark:hover:text-[#7db9f5] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ShoppingBag size={19} />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-red-600 text-white text-[10px] font-bold flex items-center justify-center rounded shadow-sm ring-2 ring-white dark:ring-[#0C1D31]">
                    {cartCount}
                  </span>
                )}
              </button>
            )}

            <CustomerAccountMenu />
          </div>

        </div>
      </Container>

      {/* ============ MOBILE SEARCH & PRICE FILTER OVERLAY (GPU transform/opacity, zero page reflow) ============ */}
      <div
        aria-hidden={!isMobileSearchOpen}
        className={`md:hidden absolute top-full left-0 right-0 z-40 bg-white border-b-2 border-red-800 dark:border-[#5092D5] shadow-xl will-change-[transform,opacity] transition-[transform,opacity] duration-200 ease-out ${
          isMobileSearchOpen
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "-translate-y-3 opacity-0 pointer-events-none"
        }`}
      >
        <Container className="w-full py-2.5">
          <div
            className={`flex items-stretch transition-[gap] duration-200 ease-out ${
              hideMobilePriceFilter ? "gap-0" : "gap-2"
            }`}
            ref={mobileSearchRef}
          >
            {/* Search input: expands to full width when user actively searches */}
            <div className="flex-1 min-w-0 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none z-10" />
              <input
                ref={mobileSearchInputRef}
                type="text"
                value={searchItem}
                tabIndex={isMobileSearchOpen ? 0 : -1}
                onPointerDown={() => setIsMobileSearchExpanded(true)}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setSearchItem(nextVal);
                  setIsMobileSearchExpanded(nextVal.trim().length > 0);
                  setIsDropdownOpen(true);
                }}
                onFocus={() => {
                  if (searchItem.trim()) setIsDropdownOpen(true);
                }}
                onBlur={() => {
                  if (!searchItem.trim()) {
                    setIsMobileSearchExpanded(false);
                  }
                }}
                placeholder={t('common.search')}
                autoComplete="off"
                enterKeyHint="search"
                className="w-full h-10 rounded border border-slate-300 dark:border-[#3A6899] dark:hover:border-[#5092D5] bg-white pl-9 pr-9 text-sm leading-khmer text-slate-700 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-red-800/30 focus:border-red-800/40 dark:focus:border-[#5092D5] transition-colors"
              />
              {searchItem && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchItem("");
                    setIsDropdownOpen(false);
                    setIsMobileSearchExpanded(false);
                  }}
                  aria-label={t('home.clearSearch')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors z-10"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {searchDropdown}
            </div>

            {/* Price range filter: smoothly hides when user is searching */}
            <div
              aria-hidden={hideMobilePriceFilter}
              className={`transition-[width,opacity] duration-200 ease-out shrink-0 ${
                hideMobilePriceFilter
                  ? "w-0 min-w-0 opacity-0 pointer-events-none overflow-hidden"
                  : "w-[38%] min-w-[120px] opacity-100 overflow-visible"
              }`}
            >
              <PriceRangeFilter
                value={priceRange}
                onChange={setPriceRange}
                maxLimit={maxProductPrice}
                align="right"
              />
            </div>
          </div>
        </Container>
      </div>
    </header>
  );
}
