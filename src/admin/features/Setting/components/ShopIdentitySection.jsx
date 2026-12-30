import React, { useEffect, useMemo, useState } from "react";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  Store,
  Phone,
  MapPin,
  Upload,
  Trash2,
  Pencil,
  Check,
  Image as ImageIcon,
  Clock,
  Coins,
  Camera,
} from "lucide-react";
import FormField from "../../../components/common/FormField";
import SectionHeader from "./common/SectionHeader";
import StatusBadge from "../../../components/common/StatusBadge";

const COMMON_CURRENCIES = [
  { code: "USD", label: "USD ($)" },
  { code: "KHR", label: "KHR (៛)" },
  { code: "THB", label: "THB (฿)" },
  { code: "VND", label: "VND (₫)" },
  { code: "SGD", label: "SGD (S$)" },
  { code: "MYR", label: "MYR (RM)" },
  { code: "EUR", label: "EUR (€)" },
  { code: "GBP", label: "GBP (£)" },
  { code: "CNY", label: "CNY (¥)" },
  { code: "JPY", label: "JPY (¥)" },
  { code: "KRW", label: "KRW (₩)" },
  { code: "AUD", label: "AUD (A$)" },
];

const inputClass =
  "w-full h-10 rounded border border-slate-300 hover:border-slate-400 bg-white px-3.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-colors focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20";

const textareaClass =
  "w-full min-h-[96px] rounded border border-slate-300 hover:border-slate-400 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none resize-none transition-colors focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20";

const formatTime12Hour = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string") return "--:--";
  const parts = timeStr.trim().split(":");
  const hour = Number(parts[0]);
  const minute = Number(parts[1]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return timeStr;
  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`;
};

const PreviewBannerArtwork = () => (
  <svg
    viewBox="0 0 420 120"
    className="w-full h-full object-cover block"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="shop-preview-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#dbeafe" />
        <stop offset="65%" stopColor="#eff6ff" />
        <stop offset="100%" stopColor="#dbeafe" />
      </linearGradient>
    </defs>
    <rect width="420" height="120" fill="url(#shop-preview-sky)" />
    <path
      d="M52 34c0-5 5-9 11-9 2 0 4 1 6 2 2-4 7-7 13-7 8 0 14 6 14 13 0 0 0 1 0 1h-44z"
      fill="#ffffff"
      opacity="0.7"
    />
    <path
      d="M312 28c0-4 4-7 9-7 2 0 4 1 5 2 2-3 6-6 11-6 6 0 11 5 11 11h-36z"
      fill="#ffffff"
      opacity="0.7"
    />
    <rect y="84" width="420" height="36" fill="#bfdbfe" opacity="0.45" />
    <g stroke="#3b82f6" strokeWidth="1.2" fill="#e0f2fe" opacity="0.75">
      <rect x="44" y="42" width="22" height="44" />
      <rect x="72" y="28" width="24" height="58" />
      <rect x="102" y="48" width="18" height="38" />
      <rect x="296" y="40" width="20" height="46" />
      <rect x="322" y="54" width="28" height="32" />
      <path d="M320 54 L336 42 L352 54 Z" />
      <rect x="192" y="42" width="36" height="44" />
      <path d="M188 42 L210 20 L232 42 Z" />
      <path d="M196 28 L210 12 L224 28 Z" />
      <rect x="206" y="6" width="8" height="8" />
    </g>
    <g stroke="#2563eb" strokeWidth="1.3" fill="none" opacity="0.65">
      <path d="M22 86 Q24 62 20 44" />
      <path d="M20 44 Q8 38 4 46 M20 44 Q12 32 10 30 M20 44 Q28 34 34 40 M20 44 Q26 42 32 50" />
      <path d="M394 86 Q392 62 396 44" />
      <path d="M396 44 Q408 38 412 46 M396 44 Q404 32 406 30 M396 44 Q388 34 382 40 M396 44 Q390 42 384 50" />
    </g>
  </svg>
);

const ShopIdentitySection = ({
  logoPreview,
  handleLogoChange,
  handleClearLogo,
  coverPreview,
  handleCoverChange,
  handleClearCover,
  settingData,
}) => {
  const { t } = useTranslation();
  const {
    register,
    watch,
    setValue,
    clearErrors,
    formState: { errors },
  } = useFormContext();

  const shopName = watch("shop_name");
  const phone = watch("phone");
  const bioShop = watch("bio_shop");
  const address = watch("address");
  const openTime = watch("open_time");
  const closeTime = watch("close_time");
  const currencyMode = (watch("currency_mode") || "dual").toLowerCase();
  const isSingleCurrency = currencyMode === "single";
  const primaryCurrency = (watch("primary_currency") || "USD").toUpperCase();
  const secondaryCurrency = (watch("secondary_currency") || "").toUpperCase();
  const exchangeRate = watch("exchange_rate");

  const [isEditingShop, setIsEditingShop] = useState(false);
  const [logoImgError, setLogoImgError] = useState(false);
  const [coverImgError, setCoverImgError] = useState(false);

  useEffect(() => {
    setLogoImgError(false);
  }, [logoPreview]);

  useEffect(() => {
    setCoverImgError(false);
  }, [coverPreview]);

  // Automatically switch to edit mode if any shop identity field has a validation error
  useEffect(() => {
    if (errors.shop_name || errors.phone || errors.bio_shop || errors.address) {
      setIsEditingShop(true);
    }
  }, [errors.shop_name, errors.phone, errors.bio_shop, errors.address]);

  const is24Hours = !openTime && !closeTime;

  const currencyOptions = useMemo(() => {
    const codes = new Set(COMMON_CURRENCIES.map((c) => c.code));
    const extra = [];
    [primaryCurrency, secondaryCurrency].forEach((code) => {
      if (code && /^[A-Z]{3}$/.test(code) && !codes.has(code)) {
        codes.add(code);
        extra.push({ code, label: code });
      }
    });
    return [...COMMON_CURRENCIES, ...extra];
  }, [primaryCurrency, secondaryCurrency]);

  const handleToggle24Hours = (checked) => {
    if (checked) {
      setValue("open_time", "", { shouldValidate: true, shouldDirty: true });
      setValue("close_time", "", { shouldValidate: true, shouldDirty: true });
    } else {
      setValue("open_time", "08:00", { shouldValidate: true, shouldDirty: true });
      setValue("close_time", "22:00", { shouldValidate: true, shouldDirty: true });
    }
  };

  const handleCurrencyModeChange = (nextMode) => {
    if (nextMode === currencyMode) return;
    setValue("currency_mode", nextMode, { shouldValidate: true, shouldDirty: true });

    if (nextMode === "single") {
      setValue("secondary_currency", "", { shouldValidate: false, shouldDirty: true });
      setValue("exchange_rate", "", { shouldValidate: false, shouldDirty: true });
      clearErrors(["secondary_currency", "exchange_rate"]);
    } else {
      const savedSecondary = settingData?.secondary_currency?.toUpperCase();
      const nextSecondary =
        secondaryCurrency && secondaryCurrency !== primaryCurrency
          ? secondaryCurrency
          : savedSecondary && savedSecondary !== primaryCurrency
            ? savedSecondary
            : primaryCurrency === "KHR"
              ? "USD"
              : "KHR";

      setValue("secondary_currency", nextSecondary, {
        shouldValidate: true,
        shouldDirty: true,
      });

      const currentRate = Number(exchangeRate);
      if (!(Number.isFinite(currentRate) && currentRate > 0)) {
        const savedRate = Number(settingData?.exchange_rate);
        const fallbackRate =
          Number.isFinite(savedRate) && savedRate > 0
            ? String(savedRate)
            : primaryCurrency === "USD" && nextSecondary === "KHR"
              ? "4100"
              : "";
        setValue("exchange_rate", fallbackRate, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* ── Left Column: Clean Shop Card (View Mode) / Update Info Form (Edit Mode) ── */}
      <div className="lg:col-span-6">
        {!isEditingShop ? (
          <div className="bg-white dark:bg-[#0C1D31] border border-slate-200 dark:border-[#23456b] rounded-lg shadow-xs overflow-hidden">
            {/* Cover Banner */}
            <div className="relative h-36 sm:h-44 w-full bg-slate-100 dark:bg-[#091728] overflow-hidden">
              {coverPreview && !coverImgError ? (
                <img
                  src={coverPreview}
                  alt={shopName ? `${shopName} cover` : "Shop cover"}
                  onError={() => setCoverImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <PreviewBannerArtwork />
              )}

              {/* Open / Closed Status Badge */}
              {settingData?.is_open !== undefined && (
                <div className="absolute top-3 left-3">
                  <StatusBadge
                    active={!!settingData.is_open}
                    activeLabel={t("settings.shopOpen", "Open Now")}
                    inactiveLabel={t("settings.shopClosed", "Closed")}
                  />
                </div>
              )}

              {/* Edit Shop Info Button */}
              <button
                type="button"
                onClick={() => setIsEditingShop(true)}
                className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/95 dark:bg-[#0C1D31]/90 hover:bg-white dark:hover:bg-[#193554] text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-[#3A6899] shadow-sm text-xs font-semibold cursor-pointer transition-colors backdrop-blur-xs"
              >
                <Pencil size={13} aria-hidden="true" />
                <span>{t("common.edit", "Edit")}</span>
              </button>
            </div>

            {/* Overlapping Centered Logo */}
            <div className="-mt-12 relative z-10 flex justify-center">
              <div className="w-24 h-24 rounded-full border-4 border-white dark:border-[#0C1D31] bg-slate-100 dark:bg-[#122842] overflow-hidden flex items-center justify-center shadow-md ring-1 ring-slate-200 dark:ring-[#23456b]">
                {logoPreview && !logoImgError ? (
                  <img
                    src={logoPreview}
                    alt={shopName || "Shop logo"}
                    onError={() => setLogoImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Store size={32} className="text-slate-400" aria-hidden="true" />
                )}
              </div>
            </div>

            {/* Shop Name & Bio */}
            <div className="px-6 pt-3 pb-5 text-center">
              <h4 className="text-base font-bold text-slate-900 break-words">
                {shopName?.trim() ||
                  t("settings.shopNamePlaceholder", "Enter shop name")}
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed break-words">
                {bioShop?.trim() ||
                  t(
                    "settings.bioShopPlaceholder",
                    "Write a short description about your shop"
                  )}
              </p>
            </div>

            {/* Contact, Hours & Currency Summary */}
            <div className="border-t border-slate-100 dark:border-[#23456b] px-6 py-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded bg-[#870d4c]/10 text-[#870d4c] flex items-center justify-center shrink-0">
                  <Phone size={15} aria-hidden="true" />
                </div>
                <span className="text-sm text-slate-700 font-medium break-all">
                  {phone?.trim() || "—"}
                </span>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded bg-[#870d4c]/10 text-[#870d4c] flex items-center justify-center shrink-0">
                  <MapPin size={15} aria-hidden="true" />
                </div>
                <span className="text-sm text-slate-700 leading-relaxed break-words pt-1">
                  {address?.trim() || "—"}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded bg-[#870d4c]/10 text-[#870d4c] flex items-center justify-center shrink-0">
                  <Clock size={15} aria-hidden="true" />
                </div>
                <span className="text-sm text-slate-700">
                  {is24Hours
                    ? t("settings.open24Hours", "Open 24 Hours")
                    : `${formatTime12Hour(openTime)} – ${formatTime12Hour(closeTime)}`}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded bg-[#870d4c]/10 text-[#870d4c] flex items-center justify-center shrink-0">
                  <Coins size={15} aria-hidden="true" />
                </div>
                <span className="text-sm text-slate-700">
                  {isSingleCurrency
                    ? primaryCurrency
                    : `${primaryCurrency}${secondaryCurrency ? ` / ${secondaryCurrency}` : ""}${
                        Number(exchangeRate) > 0 && secondaryCurrency
                          ? ` (1 ${primaryCurrency} = ${Number(exchangeRate).toLocaleString()} ${secondaryCurrency})`
                          : ""
                      }`}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#0C1D31] border border-slate-200 dark:border-[#23456b] rounded-lg p-5 sm:p-6 shadow-xs space-y-5">
            {/* Header with Done button */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#23456b]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded bg-[#870d4c]/10 text-[#870d4c] flex items-center justify-center shrink-0">
                  <Store size={16} aria-hidden="true" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  {t("settings.tabShopIdentity", "Shop Identity")}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setIsEditingShop(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-200 dark:border-[#3A6899] bg-slate-50 dark:bg-[#193554] hover:bg-slate-100 text-xs font-semibold text-slate-700 dark:text-slate-100 cursor-pointer transition-colors"
              >
                <Check size={13} aria-hidden="true" />
                <span>{t("common.done", "Done")}</span>
              </button>
            </div>

            {/* Unified Cover Banner + Overlapping Centered Logo */}
            <div className="pb-5 border-b border-slate-100 dark:border-[#23456b]">
              {/* Cover Banner */}
              <div className="relative h-36 sm:h-44 w-full rounded-lg overflow-hidden border border-slate-200 dark:border-[#23456b] bg-slate-100 dark:bg-[#091728]">
                {coverPreview && !coverImgError ? (
                  <img
                    src={coverPreview}
                    alt={shopName ? `${shopName} cover` : "Shop cover"}
                    onError={() => setCoverImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full relative">
                    <PreviewBannerArtwork />
                    <div className="absolute inset-0 bg-slate-900/20 flex items-center justify-center pb-6">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 text-white/90 text-xs font-medium backdrop-blur-xs">
                        <ImageIcon size={14} aria-hidden="true" />
                        {t("settings.shopCover", "Shop Cover Banner")}
                      </span>
                    </div>
                  </div>
                )}

                {/* Cover Upload / Remove Controls */}
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  <label
                    htmlFor="cover-upload"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/90 dark:bg-[#0C1D31]/90 hover:bg-white dark:hover:bg-[#193554] text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-[#3A6899] shadow-sm text-xs font-semibold cursor-pointer transition-colors backdrop-blur-xs"
                  >
                    <Upload size={13} aria-hidden="true" />
                    <span>
                      {coverPreview
                        ? t("common.changeImage", "Change Cover")
                        : t("settings.uploadCover", "Upload Cover")}
                    </span>
                  </label>

                  {coverPreview && handleClearCover && (
                    <button
                      type="button"
                      onClick={handleClearCover}
                      title={t("common.delete", "Remove")}
                      aria-label={t("common.delete", "Remove")}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white/90 dark:bg-[#0C1D31]/90 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-slate-200/80 dark:border-[#3A6899] shadow-sm transition-colors cursor-pointer backdrop-blur-xs"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  )}

                  <input
                    id="cover-upload"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={handleCoverChange}
                  />
                </div>
              </div>

              {/* Overlapping Centered Logo */}
              <div className="relative -mt-12 flex flex-col items-center">
                <div className="relative">
                  <div className="w-24 h-24 rounded-full border-4 border-white dark:border-[#0C1D31] bg-slate-100 dark:bg-[#122842] overflow-hidden flex items-center justify-center shadow-md ring-1 ring-slate-200 dark:ring-[#23456b]">
                    {logoPreview && !logoImgError ? (
                      <img
                        src={logoPreview}
                        alt={shopName || "Shop logo"}
                        onError={() => setLogoImgError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Store size={32} className="text-slate-400" aria-hidden="true" />
                    )}
                  </div>

                  <label
                    htmlFor="logo-upload"
                    title={
                      logoPreview
                        ? t("common.changeImage", "Change Image")
                        : t("settings.uploadLogo", "Upload Logo")
                    }
                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#870d4c] dark:bg-[#5092D5] hover:bg-[#9d1159] dark:hover:bg-[#3f7ec0] text-white border-2 border-white dark:border-[#0C1D31] shadow-sm flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Camera size={14} aria-hidden="true" />
                  </label>

                  {logoPreview && handleClearLogo && (
                    <button
                      type="button"
                      onClick={handleClearLogo}
                      title={t("common.delete", "Remove")}
                      aria-label={t("common.delete", "Remove")}
                      className="absolute top-0 right-0 w-6 h-6 rounded-full bg-white dark:bg-[#0C1D31] hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-slate-200 dark:border-[#3A6899] shadow-xs flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Trash2 size={11} aria-hidden="true" />
                    </button>
                  )}

                  <input
                    id="logo-upload"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handleLogoChange}
                  />
                </div>

                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-2">
                  {t("settings.shopLogo", "Shop Logo")}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5 text-center">
                  {t("settings.logoUploadHint", "PNG, JPG, WEBP · Max 1MB")} ·{" "}
                  {t("settings.coverUploadHint", "Cover Max 5MB")}
                </p>
              </div>
            </div>

            {/* Basic Form Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label={t("settings.shopName", "Shop Name")}
                required
                error={errors.shop_name}
              >
                <input
                  id="field-shop_name"
                  type="text"
                  placeholder={t("settings.shopNamePlaceholder", "Enter shop name")}
                  aria-invalid={!!errors.shop_name}
                  aria-describedby={errors.shop_name ? "error-shop_name" : undefined}
                  className={inputClass}
                  {...register("shop_name")}
                />
              </FormField>

              <FormField
                label={t("settings.supportPhone", "Support Phone")}
                required
                error={errors.phone}
              >
                <input
                  id="field-phone"
                  type="text"
                  placeholder={t("settings.phonePlaceholder", "+855 12 345 678")}
                  aria-invalid={!!errors.phone}
                  className={inputClass}
                  {...register("phone")}
                />
              </FormField>

              <FormField
                label={t("settings.bioShop", "Shop Bio")}
                error={errors.bio_shop}
                className="sm:col-span-2"
              >
                <textarea
                  id="field-bio_shop"
                  rows={3}
                  placeholder={t(
                    "settings.bioShopPlaceholder",
                    "Write a short description about your shop"
                  )}
                  aria-invalid={!!errors.bio_shop}
                  className={textareaClass}
                  {...register("bio_shop")}
                />
              </FormField>

              <FormField
                label={t("settings.address", "Address")}
                required
                error={errors.address}
                className="sm:col-span-2"
              >
                <textarea
                  id="field-address"
                  rows={2}
                  placeholder={t(
                    "settings.addressDetailedPlaceholder",
                    "Enter your shop address"
                  )}
                  aria-invalid={!!errors.address}
                  className="w-full min-h-[72px] rounded border border-slate-300 hover:border-slate-400 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none resize-none transition-colors focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20"
                  {...register("address")}
                />
              </FormField>
            </div>
          </div>
        )}
      </div>

      {/* ── Right Column: Opening Hours & Currency Settings ── */}
      <div className="lg:col-span-6 space-y-5">
        {/* ── Opening Hours Section ── */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 shadow-xs space-y-4">
          <SectionHeader
            icon={Clock}
            title={t("settings.openingHours", "Opening Hours")}
            description={t(
              "settings.openingHoursDesc",
              "Set daily opening and closing times (Asia/Phnom_Penh, UTC+7)."
            )}
            className=""
            action={
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={is24Hours}
                  onChange={(e) => handleToggle24Hours(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#870d4c] focus:ring-[#870d4c]"
                />
                <span className="text-xs font-semibold text-slate-700">
                  {t("settings.open24Hours", "Open 24 Hours")}
                </span>
              </label>
            }
          />

          {!is24Hours ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label={t("settings.openTime", "Open Time")}
                error={errors.open_time}
              >
                <input
                  id="field-open_time"
                  type="time"
                  aria-invalid={!!errors.open_time}
                  className={inputClass}
                  {...register("open_time")}
                />
              </FormField>

              <FormField
                label={t("settings.closeTime", "Close Time")}
                error={errors.close_time}
              >
                <input
                  id="field-close_time"
                  type="time"
                  aria-invalid={!!errors.close_time}
                  className={inputClass}
                  {...register("close_time")}
                />
              </FormField>
            </div>
          ) : (
            <div className="rounded bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-700 font-medium">
              {t(
                "settings.open24HoursNotice",
                "Your shop is configured for 24-hour operation."
              )}
            </div>
          )}
        </div>

        {/* ── Currency & Exchange Rate Section ── */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 shadow-xs space-y-4">
          <SectionHeader
            icon={Coins}
            title={t("settings.currencySettings", "Currency & Exchange Rate")}
            description={t(
              "settings.currencySettingsDesc",
              "Configure primary and secondary display currencies and conversion rate."
            )}
            className=""
            action={
              <div
                role="radiogroup"
                aria-label={t("settings.currencyMode", "Currency Mode")}
                className="inline-flex rounded border border-slate-200 bg-slate-50 p-0.5"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSingleCurrency}
                  onClick={() => handleCurrencyModeChange("single")}
                  className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                    isSingleCurrency
                      ? "bg-[#870d4c] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t("settings.singleCurrency", "Single")}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={!isSingleCurrency}
                  onClick={() => handleCurrencyModeChange("dual")}
                  className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                    !isSingleCurrency
                      ? "bg-[#870d4c] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t("settings.dualCurrency", "Dual")}
                </button>
              </div>
            }
          />

          <input type="hidden" {...register("currency_mode")} />

          <div
            className={`grid grid-cols-1 gap-4 ${
              isSingleCurrency ? "sm:grid-cols-1 max-w-xs" : "sm:grid-cols-3"
            }`}
          >
            <FormField
              label={t("settings.primaryCurrency", "Primary Currency")}
              required
              error={errors.primary_currency}
            >
              <select
                id="field-primary_currency"
                aria-invalid={!!errors.primary_currency}
                className={inputClass}
                {...register("primary_currency")}
              >
                {currencyOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </FormField>

            {!isSingleCurrency && (
              <>
                <FormField
                  label={t("settings.secondaryCurrency", "Secondary Currency")}
                  required
                  error={errors.secondary_currency}
                >
                  <select
                    id="field-secondary_currency"
                    aria-invalid={!!errors.secondary_currency}
                    className={inputClass}
                    {...register("secondary_currency")}
                  >
                    {currencyOptions.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField
                  label={t("settings.exchangeRate", "Exchange Rate")}
                  required
                  error={errors.exchange_rate}
                >
                  <input
                    id="field-exchange_rate"
                    type="number"
                    step="any"
                    min="0.0001"
                    placeholder="4100"
                    aria-invalid={!!errors.exchange_rate}
                    className={inputClass}
                    {...register("exchange_rate")}
                  />
                </FormField>
              </>
            )}
          </div>

          {isSingleCurrency ? (
            <div className="rounded bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs text-slate-600">
              {t(
                "settings.singleCurrencyNotice",
                "Single currency mode is active. Prices, orders, and receipts will display only the primary currency."
              )}
            </div>
          ) : (
            Number(exchangeRate) > 0 &&
            secondaryCurrency &&
            primaryCurrency !== secondaryCurrency && (
              <div className="rounded bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs text-slate-600">
                {t("settings.exchangeRatePreview", "Conversion preview")}:{" "}
                <span className="font-semibold text-slate-800">
                  1 {primaryCurrency} = {Number(exchangeRate).toLocaleString()}{" "}
                  {secondaryCurrency}
                </span>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default ShopIdentitySection;
