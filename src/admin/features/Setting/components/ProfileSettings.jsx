import React from "react";
import {
  User,
  ShieldAlert,
  ShieldCheck,
  Mail,
  Lock,
  Upload,
  Trash2,
  Store,
  Calendar,
} from "lucide-react";
import Button from "../../../components/common/Button";
import { DotCircleWithLabelDemo } from "../../../components/common/Loading.jsx";
import { useProfileSetting } from "../hooks/useProfileSetting";
import { useTranslation } from "react-i18next";
import { normalizeRole } from "../../../../routes/adminRouteAccess";
import SectionHeader from "./common/SectionHeader";
import StatusBadge from "../../../components/common/StatusBadge";

export default function ProfileSettings({ showHeader = true }) {
  const { t } = useTranslation();
  const {
    isLoading,
    isError,
    error,
    refetch,
    isSaving,
    register,
    handleSubmit,
    handleReset,
    errors,
    onSubmit,
    profilePreview,
    handleProfileImageChange,
    handleRemoveProfileImage,
    displayName,
    displayRole,
    displayStatus,
    displayShop,
    displayCreatedAt,
  } = useProfileSetting();

  if (isLoading) {
    return (
      <div className="w-full animate-pulse space-y-6">
        <div className="h-10 bg-slate-200 rounded w-48"></div>
        <div className="h-[400px] bg-white border border-slate-100 shadow-sm rounded"></div>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="w-full bg-white border border-red-200 rounded p-6 space-y-3"
      >
        <p className="text-sm font-medium text-red-600">
          {error?.response?.data?.error ||
            error?.response?.data?.message ||
            error?.message ||
            t("settings.profileLoadFailed", "Failed to load profile information.")}
        </p>
        <Button variant="outline" type="button" onClick={() => refetch()}>
          {t("common.retry", "Retry")}
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="w-full space-y-6 animate-in fade-in duration-500"
    >
      {/* Header Section */}
      {showHeader && (
        <SectionHeader
          icon={User}
          title={t("settings.profile")}
          description={t("settings.profileDescription")}
          className=""
        />
      )}

      {/* Full Width Card */}
      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
        <div className="p-6 sm:p-8">
          {/* Top Profile Summary + Avatar Upload */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 border-b border-slate-100 pb-6 mb-6">
            <div className="w-20 h-20 rounded bg-gradient-to-tr from-[#870d4c] to-indigo-500 shadow-sm flex items-center justify-center overflow-hidden shrink-0 text-white text-2xl font-bold uppercase border border-slate-200">
              {profilePreview ? (
                <img
                  src={profilePreview}
                  alt={displayName || "Profile avatar"}
                  className="w-full h-full object-cover"
                />
              ) : (
                displayName.charAt(0)
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-lg font-bold text-slate-800">
                  {displayName || "User"}
                </h4>
                <StatusBadge
                  active={displayStatus === 0}
                  activeLabel={t("users.statusActive", "Active")}
                  inactiveLabel={t("users.statusInactive", "Blocked")}
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <ShieldCheck size={14} className="text-emerald-500" />
                  {displayRole}
                </span>

                {normalizeRole(displayRole) !== "User" && displayShop?.name && (
                  <span className="inline-flex items-center gap-1.5">
                    <Store size={14} className="text-slate-400" />
                    {displayShop.name}
                    {displayShop.code ? ` (${displayShop.code})` : ""}
                  </span>
                )}

                {displayCreatedAt && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={14} className="text-slate-400" />
                    {new Date(displayCreatedAt).toLocaleDateString()}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <label
                  htmlFor="profile-avatar-upload"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#870d4c] text-[#870d4c] bg-white hover:bg-[#870d4c]/5 text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Upload size={13} aria-hidden="true" />
                  <span>
                    {profilePreview
                      ? t("common.changeImage", "Change Image")
                      : t("users.uploadProfile", "Upload Photo")}
                  </span>
                </label>

                {profilePreview && (
                  <button
                    type="button"
                    onClick={handleRemoveProfileImage}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-rose-600 hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    <span>{t("common.delete", "Remove")}</span>
                  </button>
                )}

                <input
                  id="profile-avatar-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={handleProfileImageChange}
                />

                <span className="text-[11px] text-slate-400">
                  {t("settings.coverUploadHint", "PNG, JPG, WEBP, GIF · Max 5MB")}
                </span>
              </div>
            </div>
          </div>

          {/* Form Fields Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-0.5">
                {t("settings.name")} <span className="text-red-500">*</span>
              </label>
              <div
                className={`flex items-center w-full bg-white border rounded overflow-hidden focus-within:border-[#870d4c] focus-within:ring-2 focus-within:ring-[#870d4c]/20 transition-colors ${
                  errors.name
                    ? "border-red-500"
                    : "border-slate-300 hover:border-slate-400"
                }`}
              >
                <div className="self-stretch flex items-center px-3.5 text-slate-400 shrink-0 border-r border-slate-300 dark:border-[#23456b]">
                  <User size={18} />
                </div>
                <input
                  type="text"
                  placeholder={t("settings.namePlaceholder")}
                  className="w-full pl-3 pr-4 py-2.5 bg-transparent text-sm focus:outline-none text-slate-800"
                  {...register("name")}
                />
              </div>
              {errors.name && (
                <p className="text-red-500 text-xs mt-1.5">
                  {t(errors.name.message)}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-0.5">
                {t("settings.email")} <span className="text-red-500">*</span>
              </label>
              <div
                className={`flex items-center w-full bg-white border rounded overflow-hidden focus-within:border-[#870d4c] focus-within:ring-2 focus-within:ring-[#870d4c]/20 transition-colors ${
                  errors.email
                    ? "border-red-500"
                    : "border-slate-300 hover:border-slate-400"
                }`}
              >
                <div className="self-stretch flex items-center px-3.5 text-slate-400 shrink-0 border-r border-slate-300 dark:border-[#23456b]">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  placeholder={t("settings.emailPlaceholder")}
                  className="w-full pl-3 pr-4 py-2.5 bg-transparent text-sm focus:outline-none text-slate-800"
                  {...register("email")}
                />
              </div>
              {errors.email && (
                <p className="text-red-500 text-xs mt-1.5">
                  {t(errors.email.message)}
                </p>
              )}
            </div>

            {/* New Password (Optional) */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-0.5">
                {t("settings.newPassword", "New Password")}
              </label>
              <div
                className={`flex items-center w-full bg-white border rounded overflow-hidden focus-within:border-[#870d4c] focus-within:ring-2 focus-within:ring-[#870d4c]/20 transition-colors ${
                  errors.password
                    ? "border-red-500"
                    : "border-slate-300 hover:border-slate-400"
                }`}
              >
                <div className="self-stretch flex items-center px-3.5 text-slate-400 shrink-0 border-r border-slate-300 dark:border-[#23456b]">
                  <Lock size={18} />
                </div>
                <input
                  type="password"
                  placeholder={t(
                    "users.optionalPasswordPlaceholder",
                    "Leave blank to keep current"
                  )}
                  className="w-full pl-3 pr-4 py-2.5 bg-transparent text-sm focus:outline-none text-slate-800"
                  {...register("password")}
                />
              </div>
              {errors.password && (
                <p className="text-red-500 text-xs mt-1.5">
                  {t(errors.password.message)}
                </p>
              )}
            </div>

            {/* Confirm Password (Optional) */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-0.5">
                {t("users.confirmPassword", "Confirm Password")}
              </label>
              <div
                className={`flex items-center w-full bg-white border rounded overflow-hidden focus-within:border-[#870d4c] focus-within:ring-2 focus-within:ring-[#870d4c]/20 transition-colors ${
                  errors.confirmPassword
                    ? "border-red-500"
                    : "border-slate-300 hover:border-slate-400"
                }`}
              >
                <div className="self-stretch flex items-center px-3.5 text-slate-400 shrink-0 border-r border-slate-300 dark:border-[#23456b]">
                  <Lock size={18} />
                </div>
                <input
                  type="password"
                  placeholder={t(
                    "users.optionalConfirmPasswordPlaceholder",
                    "Confirm new password"
                  )}
                  className="w-full pl-3 pr-4 py-2.5 bg-transparent text-sm focus:outline-none text-slate-800"
                  {...register("confirmPassword")}
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-red-500 text-xs mt-1.5">
                  {t(errors.confirmPassword.message)}
                </p>
              )}
            </div>

            {/* Role Info Box - Spans both columns */}
            <div className="md:col-span-2 bg-slate-50 rounded p-4 border border-slate-100 flex items-start gap-3">
              <ShieldAlert
                size={18}
                className="text-slate-400 mt-0.5 shrink-0"
              />
              <div>
                <p className="text-sm font-medium text-slate-700">
                  {t("settings.accountRole", "Account Role")}: {displayRole}
                </p>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {t("settings.roleCannotChange")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex items-center justify-end px-6 py-4 bg-slate-50/50 border-t border-slate-100 gap-3">
          <Button
            variant="outline"
            type="button"
            className="px-5 py-2 text-sm rounded font-medium"
            onClick={handleReset}
            disabled={isSaving}
          >
            {t("common.cancel")}
          </Button>
          <Button
            variant="primary"
            type="submit"
            className="px-6 py-2 text-sm rounded font-medium shadow-sm hover:shadow-md transition-all disabled:opacity-60 min-w-[140px]"
            disabled={isSaving}
          >
            {isSaving ? (
              <DotCircleWithLabelDemo
                size="sm"
                label={t("common.saving", "Saving...")}
                className="flex-row gap-2"
              />
            ) : (
              t("settings.saveProfile")
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
