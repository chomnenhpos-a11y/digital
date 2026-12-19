import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Save } from "lucide-react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { userSchema, updateUserSchema } from "../schemas/userSchema";
import { DotCircleWithLabelDemo } from "../../../components/common/Loading.jsx";

export default function UserForm({ onSubmit, initialData, isSubmitting: isSubmittingProp = false }) {
  const { t } = useTranslation();
  const isEditing = !!initialData;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting: formIsSubmitting },
  } = useForm({
    resolver: zodResolver(isEditing ? updateUserSchema : userSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "User",
      status: "0",
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    reset({
      name: initialData?.name || "",
      email: initialData?.email || "",
      role: initialData?.role || "User",
      status: String(initialData?.status ?? "0"),
      password: "",
      confirmPassword: "",
    });
  }, [initialData, reset]);

  const handleFormSubmit = async (data) => {
    await onSubmit(data);
  };

  const isSubmitting = Boolean(isSubmittingProp || formIsSubmitting);
  const isUserActive = String(watch("status")) === "0";

  const getFieldClass = (hasError) =>
    `w-full h-10 px-3 text-sm bg-white text-slate-800 border rounded outline-none placeholder:text-slate-400 transition-colors focus:ring-2 ${
      hasError
        ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
        : "border-slate-300 hover:border-slate-400 focus:border-[#870d4c] focus:ring-[#870d4c]/20"
    }`;

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="space-y-5"
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('users.name')} <span className="text-red-500">*</span>
          </label>

          <input
            type="text"
            {...register("name")}
            placeholder={t('users.namePlaceholder')}
            className={getFieldClass(errors.name)}
          />

          {errors.name && (
            <p className="mt-1 text-xs text-red-500">
              {errors.name?.message ? t(errors.name.message) : ""}
            </p>
          )}
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('users.role')} <span className="text-red-500">*</span>
          </label>

          <select
            {...register("role")}
            className={getFieldClass(errors.role)}
          >
            <option value="Admin">{t('users.adminRoleLabel')}</option>
            <option value="User">{t('users.userRoleLabel')}</option>
          </select>

          {errors.role && (
            <p className="mt-1 text-xs text-red-500">
              {errors.role?.message ? t(errors.role.message) : ""}
            </p>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('users.email')} <span className="text-red-500">*</span>
          </label>

          <input
            type="email"
            {...register("email")}
            placeholder={t('users.emailPlaceholder')}
            className={getFieldClass(errors.email)}
          />

          {errors.email && (
            <p className="mt-1 text-xs text-red-500">
              {errors.email?.message ? t(errors.email.message) : ""}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('users.status')} <span className="text-red-500">*</span>
          </label>

          <div className="h-10 flex items-center">
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={isUserActive}
                onChange={(e) =>
                  setValue("status", e.target.checked ? "0" : "1", {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#870d4c]/20 rounded peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded after:h-5 after:w-5 after:transition-all peer-checked:bg-[#9d1159]"></div>
              <span
                className={`ml-3 text-sm font-medium ${
                  isUserActive ? "text-[#870d4c]" : "text-slate-500"
                }`}
              >
                {isUserActive ? t('users.statusActive') : t('users.statusInactive')}
              </span>
            </label>
          </div>

          {errors.status && (
            <p className="mt-1 text-xs text-red-500">
              {errors.status?.message ? t(errors.status.message) : ""}
            </p>
          )}
        </div>
      </div>

      {!isEditing && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t('users.password')} <span className="text-red-500">*</span>
            </label>

            <input
              type="password"
              {...register("password")}
              placeholder={t('users.passwordPlaceholder')}
              className={getFieldClass(errors.password)}
            />

            {errors.password && (
              <p className="mt-1 text-xs text-red-500">
                {errors.password?.message ? t(errors.password.message) : ""}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t('users.confirmPassword')}{" "}
              <span className="text-red-500">*</span>
            </label>

            <input
              type="password"
              {...register("confirmPassword")}
              placeholder={t('users.confirmPasswordPlaceholder')}
              className={getFieldClass(errors.confirmPassword)}
            />

            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-500">
                {errors.confirmPassword?.message ? t(errors.confirmPassword.message) : ""}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded bg-[#9d1159] text-white hover:bg-[#850b4a] transition disabled:opacity-60 disabled:cursor-not-allowed min-w-[140px]"
        >
          {isSubmitting ? (
            <DotCircleWithLabelDemo
              size="sm"
              label={
                isEditing
                  ? t("products.updatingProduct", "Updating...")
                  : t("common.saving", "Saving...")
              }
              className="flex-row gap-2"
            />
          ) : (
            <>
              <Save size={16} />
              {isEditing ? t('users.updateUserBtn') : t('users.saveUserBtn')}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
