import React from "react";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  Store,
  Phone,
  MapPin,
  Upload,
  Trash2,
  Eye,
  Image as ImageIcon,
} from "lucide-react";
import FormField from "./common/SettingFormField";

const inputClass =
  "w-full h-10 rounded border border-slate-300 hover:border-slate-400 bg-white px-3.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-colors focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20";

const textareaClass =
  "w-full min-h-[96px] rounded border border-slate-300 hover:border-slate-400 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none resize-none transition-colors focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20";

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
    {/* Soft clouds */}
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
    {/* Horizon / river band */}
    <rect y="84" width="420" height="36" fill="#bfdbfe" opacity="0.45" />
    {/* Left & right buildings */}
    <g stroke="#3b82f6" strokeWidth="1.2" fill="#e0f2fe" opacity="0.75">
      <rect x="44" y="42" width="22" height="44" />
      <rect x="72" y="28" width="24" height="58" />
      <rect x="102" y="48" width="18" height="38" />
      <rect x="296" y="40" width="20" height="46" />
      <rect x="322" y="54" width="28" height="32" />
      <path d="M320 54 L336 42 L352 54 Z" />
      {/* Center monument silhouette */}
      <rect x="192" y="42" width="36" height="44" />
      <path d="M188 42 L210 20 L232 42 Z" />
      <path d="M196 28 L210 12 L224 28 Z" />
      <rect x="206" y="6" width="8" height="8" />
    </g>
    {/* Palm trees */}
    <g stroke="#2563eb" strokeWidth="1.3" fill="none" opacity="0.65">
      <path d="M22 86 Q24 62 20 44" />
      <path d="M20 44 Q8 38 4 46 M20 44 Q12 32 10 30 M20 44 Q28 34 34 40 M20 44 Q26 42 32 50" />
      <path d="M394 86 Q392 62 396 44" />
      <path d="M396 44 Q408 38 412 46 M396 44 Q404 32 406 30 M396 44 Q388 34 382 40 M396 44 Q390 42 384 50" />
    </g>
  </svg>
);

const ShopIdentitySection = ({ logoPreview, handleLogoChange, handleClearLogo }) => {
  const { t } = useTranslation();
  const {
    register,
    watch,
    formState: { errors },
  } = useFormContext();

  const shopName = watch("shop_name");
  const phone = watch("phone");
  const bioShop = watch("bio_shop");
  const address = watch("address");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* ── Left Column: Logo + Form Fields ── */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded p-5 sm:p-6 shadow-xs space-y-5">
        {/* Top Logo Row */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-slate-100">
          <div className="w-20 h-20 rounded border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center shadow-xs">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt={shopName || "Shop logo"}
                className="w-full h-full object-cover"
              />
            ) : (
              <ImageIcon size={28} className="text-slate-300" aria-hidden="true" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                htmlFor="logo-upload"
                className="inline-flex items-center gap-2 px-2 py-1 rounded border border-[#870d4c] text-[#870d4c] bg-white hover:bg-[#870d4c]/5 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Upload size={15} aria-hidden="true" />
                <span>
                  {logoPreview
                    ? t("common.changeImage", "Change Image")
                    : t("settings.uploadLogo", "Upload Logo")}
                </span>
              </label>

              {logoPreview && handleClearLogo && (
                <button
                  type="button"
                  onClick={handleClearLogo}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-rose-600 hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>{t("common.delete", "Remove")}</span>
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

            <p className="text-xs text-slate-400 mt-2">
              {t("settings.logoUploadHint", "PNG, JPG, WEBP · Max 1MB")}
            </p>
          </div>
        </div>

        {/* Form Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Shop Name */}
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

          {/* Support Phone */}
          <FormField
            label={t("settings.supportPhone", "Support Phone")}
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

          {/* Shop Bio */}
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

          {/* Address */}
          <FormField
            label={t("settings.address", "Address")}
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

      {/* ── Right Column: Live Preview Card ── */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded p-5 shadow-xs space-y-4 lg:sticky lg:top-6">
        <div className="flex items-center gap-2 text-slate-800">
          <Eye size={18} className="text-[#870d4c] shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-bold">
            {t("settings.preview", "Preview")}
          </h3>
        </div>

        <div className="rounded border border-slate-200 bg-white overflow-hidden">
          {/* Banner */}
          <div className="h-28 w-full relative overflow-hidden">
            <PreviewBannerArtwork />
          </div>

          {/* Overlapping Logo */}
          <div className="-mt-10 relative z-10 flex justify-center">
            <div className="w-20 h-20 rounded border-4 border-white shadow-md bg-white overflow-hidden flex items-center justify-center">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt={shopName || "Shop logo preview"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Store size={28} className="text-slate-300" aria-hidden="true" />
              )}
            </div>
          </div>

          {/* Shop Name & Bio */}
          <div className="px-5 pt-3 pb-4 text-center">
            <h4 className="text-base font-bold text-slate-900 break-words">
              {shopName?.trim() || t("settings.shopNamePlaceholder", "Enter shop name")}
            </h4>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed break-words">
              {bioShop?.trim() ||
                t("settings.bioShopPlaceholder", "Write a short description about your shop")}
            </p>
          </div>

          {/* Contact Details */}
          <div className="border-t border-slate-100 px-5 py-4 space-y-3">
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShopIdentitySection;

