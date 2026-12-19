import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { slideSchema } from "../schemas/slideSchema";
import GradientPicker from "./GradientPicker";
import { DotCircleWithLabelDemo } from "../../../components/common/Loading.jsx";

export default function SlideForm({ onSubmit, initialData, isSubmitting: isSubmittingProp = false }) {
  const { t } = useTranslation();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting: formIsSubmitting },
  } = useForm({
    resolver: zodResolver(slideSchema),
    defaultValues: {
      tag: "",
      title: "",
      description: "",
      discountPercentage: "",
      ctaText: "",
      backgroundColor:
        "linear-gradient(90deg, #FF5733 0%, #FFC300 100%)",
      status: "Active",
    },
  });

  const isEditing = !!initialData;
  const isSubmitting = Boolean(isSubmittingProp || formIsSubmitting);
  const backgroundColor = watch("backgroundColor");
  const isSlideActive = watch("status") === "Active";

  useEffect(() => {
    reset({
      tag: initialData?.tag || "",
      title: initialData?.title || "",
      description: initialData?.description || "",
      discountPercentage:
        initialData?.discountPercentage ?? "",
      ctaText: initialData?.ctaText || "",
      backgroundColor:
        initialData?.backgroundColor ||
        "linear-gradient(90deg, #FF5733 0%, #FFC300 100%)",
      status: initialData?.status || "Active",
    });
  }, [initialData, reset]);

  const handleFormSubmit = async (data) => {
    await onSubmit(data);
  };

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="space-y-6 bg-white p-6 rounded shadow-sm border border-slate-100"
    >
      {/* Section 1: Core Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
            {t("promotions.badge")}
          </label>
          <input
            type="text"
            {...register("tag")}
            placeholder={t("promotions.badgePlaceholder")}
            className="w-full h-10 px-3.5 text-sm bg-white text-slate-800 border border-slate-300 rounded outline-none placeholder:text-slate-400 hover:border-slate-400 transition-colors focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20"
          />
          {errors.tag && (
            <p className="text-xs text-red-500 mt-1">
              {errors.tag?.message ? t(errors.tag.message) : ""}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 ">
            {t("promotions.titleLabel")}{" "}
            <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            {...register("title")}
            placeholder={t("promotions.titlePlaceholder")}
            className="w-full h-10 px-3.5 text-sm bg-white text-slate-800 border border-slate-300 rounded outline-none placeholder:text-slate-400 hover:border-slate-400 transition-colors focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20"
          />
          {errors.title && (
            <p className="text-xs text-red-500 mt-1">
              {errors.title?.message ? t(errors.title.message) : ""}
            </p>
          )}
        </div>
      </div>

      {/* Section 2: Discount & Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
            {t("promotions.discount")}
          </label>
          <input
            type="text"
            inputMode="decimal"
            {...register("discountPercentage")}
            placeholder={t("promotions.discountPlaceholder")}
            className="w-full h-10 px-3.5 text-sm bg-white text-slate-800 border border-slate-300 rounded outline-none placeholder:text-slate-400 hover:border-slate-400 transition-colors focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20"
          />
          {errors.discountPercentage && (
            <p className="text-xs text-red-500 mt-1">
              {errors.discountPercentage?.message
                ? t(errors.discountPercentage.message)
                : ""}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
            {t("promotions.ctaLabel")}
          </label>
          <input
            type="text"
            {...register("ctaText")}
            placeholder={t("promotions.ctaPlaceholder")}
            className="w-full h-10 px-3.5 text-sm bg-white text-slate-800 border border-slate-300 rounded outline-none placeholder:text-slate-400 hover:border-slate-400 transition-colors focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20"
          />
          {errors.ctaText && (
            <p className="text-xs text-red-500 mt-1">
              {errors.ctaText?.message ? t(errors.ctaText.message) : ""}
            </p>
          )}
        </div>
      </div>

      {/* Section 3: Action & Description */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
            {t("promotions.status")}
          </label>
          <div className="h-10 flex items-center">
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={isSlideActive}
                onChange={(e) =>
                  setValue("status", e.target.checked ? "Active" : "Inactive", {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#870d4c]/20 rounded peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded after:h-5 after:w-5 after:transition-all peer-checked:bg-[#9d1159]"></div>
              <span
                className={`ml-3 text-sm font-medium ${
                  isSlideActive ? "text-[#870d4c]" : "text-slate-500"
                }`}
              >
                {isSlideActive ? t("promotions.active") : t("promotions.inactive")}
              </span>
            </label>
          </div>
          {errors.status && (
            <p className="text-xs text-red-500 mt-1">
              {errors.status?.message ? t(errors.status.message) : ""}
            </p>
          )}
        </div>
      </div>

      {/* Section 4: Full-width Background Gradient Picker */}
      <div className="p-4 bg-[#fcfafb] border border-slate-200/80 rounded space-y-3">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
            {t("promotions.bgColorLabel")}
          </label>
          {/* Live Preview Swatch */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Preview:</span>
            <div
              className="w-8 h-4 rounded shadow-inner border border-slate-200"
              style={{ background: backgroundColor }}
            />
          </div>
        </div>

        <GradientPicker
          value={backgroundColor}
          onChange={(value) =>
            setValue("backgroundColor", value, {
              shouldValidate: true,
              shouldDirty: true,
            })
          }
        />

        {errors.backgroundColor && (
          <p className="text-xs text-red-500 mt-1">
            {errors.backgroundColor?.message
              ? t(errors.backgroundColor.message)
              : ""}
          </p>
        )}
      </div>

      {/* Section 5: Description */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
          {t("promotions.descriptionLabel")}
        </label>
        <textarea
          {...register("description")}
          rows={3}
          placeholder={t("promotions.descPlaceholder")}
          className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-800 border border-slate-300 rounded outline-none resize-none placeholder:text-slate-400 hover:border-slate-400 transition-colors focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20"
        />
        {errors.description && (
          <p className="text-xs text-red-500 mt-1">
            {errors.description?.message
              ? t(errors.description.message)
              : ""}
          </p>
        )}
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-end pt-4 border-t border-slate-100">
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium rounded bg-[#9d1159] text-white hover:bg-[#850b4a] active:scale-[0.98] transition shadow-sm shadow-[#870d4c]/20 disabled:opacity-60 disabled:cursor-not-allowed min-w-[140px]"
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
              {isEditing ? t("promotions.updateBtn") : t("promotions.saveBtn")}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
