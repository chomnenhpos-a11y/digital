import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Save, ImagePlus, Palette, X, Link as LinkIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { slideSchema } from "../schemas/slideSchema";
import GradientPicker from "./GradientPicker";
import { DotCircleWithLabelDemo } from "../../../components/common/Loading.jsx";
import {
  normalizeBannerImage,
  resolveBannerImageUrl,
} from "../../../../services/slideService";
import { compressImage } from "../../../../utils/imageCompressor";

const DEFAULT_BACKGROUND =
  "linear-gradient(90deg, #FF5733 0%, #FFC300 100%)";

export default function SlideForm({
  onSubmit,
  initialData,
  isSubmitting: isSubmittingProp = false,
}) {
  const { t } = useTranslation();
  const fileInputRef = useRef(null);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isCompressing, setIsCompressing] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    clearErrors,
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
      backgroundType: "color",
      backgroundColor: DEFAULT_BACKGROUND,
      banner_image: "",
      status: "Active",
    },
  });

  const isEditing = !!initialData;
  const isSubmitting = Boolean(
    isSubmittingProp || formIsSubmitting || isCompressing
  );
  const backgroundType = watch("backgroundType") || "color";
  const backgroundColor = watch("backgroundColor") || "";
  const bannerImage = watch("banner_image");
  const isSlideActive = watch("status") === "Active";

  const previewRaw =
    typeof bannerImage === "string"
      ? bannerImage
      : bannerImage?.preview || bannerImage?.url || "";
  const bannerPreviewUrl = resolveBannerImageUrl(previewRaw);

  useEffect(() => {
    const initialBannerImage = normalizeBannerImage(
      initialData?.banner_image
    );
    const hasBannerImage =
      initialData?.backgroundType === "image" || Boolean(initialBannerImage);

    reset({
      tag: initialData?.tag || "",
      title: initialData?.title || "",
      description: initialData?.description || "",
      discountPercentage: initialData?.discountPercentage ?? "",
      ctaText: initialData?.ctaText || "",
      backgroundType: hasBannerImage ? "image" : "color",
      backgroundColor: hasBannerImage
        ? ""
        : initialData?.backgroundColor || DEFAULT_BACKGROUND,
      banner_image: hasBannerImage ? initialBannerImage : "",
      status: initialData?.status || "Active",
    });
    setImageUrlInput(hasBannerImage ? initialBannerImage : "");
  }, [initialData, reset]);

  const handleBackgroundTypeChange = (nextType) => {
    setValue("backgroundType", nextType, {
      shouldValidate: false,
      shouldDirty: true,
    });

    if (nextType === "image") {
      setValue("backgroundColor", "", {
        shouldValidate: false,
        shouldDirty: true,
      });
      clearErrors("backgroundColor");
    } else {
      if (bannerImage?.preview?.startsWith("blob:")) {
        URL.revokeObjectURL(bannerImage.preview);
      }
      setValue("banner_image", "", {
        shouldValidate: false,
        shouldDirty: true,
      });
      setImageUrlInput("");
      clearErrors("banner_image");
      if (!backgroundColor) {
        setValue("backgroundColor", DEFAULT_BACKGROUND, {
          shouldValidate: false,
          shouldDirty: true,
        });
      }
    }
  };

  const handleBannerFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;

    setIsCompressing(true);
    try {
      const compressedFile = await compressImage(file);
      if (bannerImage?.preview?.startsWith("blob:")) {
        URL.revokeObjectURL(bannerImage.preview);
      }
      setValue(
        "banner_image",
        {
          file: compressedFile,
          preview: URL.createObjectURL(compressedFile),
        },
        {
          shouldValidate: true,
          shouldDirty: true,
        }
      );
      setImageUrlInput("");
    } finally {
      setIsCompressing(false);
    }
  };

  const handleUrlChange = (e) => {
    const nextUrl = e.target.value;
    setImageUrlInput(nextUrl);
    if (bannerImage?.preview?.startsWith("blob:")) {
      URL.revokeObjectURL(bannerImage.preview);
    }
    setValue("banner_image", nextUrl.trim(), {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const handleRemoveBannerImage = () => {
    if (bannerImage?.preview?.startsWith("blob:")) {
      URL.revokeObjectURL(bannerImage.preview);
    }
    setValue("banner_image", "", {
      shouldValidate: true,
      shouldDirty: true,
    });
    setImageUrlInput("");
  };

  const handleFormSubmit = async (data) => {
    const baseData = {
      tag: data.tag,
      title: data.title,
      description: data.description,
      discountPercentage: data.discountPercentage,
      ctaText: data.ctaText,
      status: data.status,
      backgroundType: data.backgroundType,
    };

    if (data.backgroundType === "image") {
      await onSubmit({
        ...baseData,
        banner_image: data.banner_image,
      });
    } else {
      await onSubmit({
        ...baseData,
        backgroundColor: data.backgroundColor,
      });
    }
  };

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="space-y-6 bg-white p-6 rounded shadow-sm border border-slate-100"
    >
      {/* Section 1: Core Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-0.5">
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
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-0.5">
            {t("promotions.titleLabel")}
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

      {/* Section 2: Discount & CTA */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-0.5">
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
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-0.5">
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

      {/* Section 3: Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-0.5">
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
                {isSlideActive
                  ? t("promotions.active")
                  : t("promotions.inactive")}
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

      {/* Section 4: Mutually Exclusive Background Mode (color vs image) */}
      <div className="p-4 bg-[#fcfafb] border border-slate-200/80 rounded space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
            {t("promotions.backgroundTypeLabel", "Banner Style")}{" "}
            <span className="text-red-500">*</span>
          </label>

          <div
            role="radiogroup"
            aria-label={t("promotions.backgroundTypeLabel", "Banner Style")}
            className="inline-flex rounded border border-slate-200 bg-white p-0.5 w-fit"
          >
            <label
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded cursor-pointer transition-colors ${
                backgroundType === "color"
                  ? "bg-[#9d1159] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <input
                type="radio"
                name="backgroundType"
                value="color"
                checked={backgroundType === "color"}
                onChange={() => handleBackgroundTypeChange("color")}
                className="sr-only"
              />
              <Palette size={14} />
              {t("promotions.bgColorLabel")}
            </label>

            <label
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded cursor-pointer transition-colors ${
                backgroundType === "image"
                  ? "bg-[#9d1159] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <input
                type="radio"
                name="backgroundType"
                value="image"
                checked={backgroundType === "image"}
                onChange={() => handleBackgroundTypeChange("image")}
                className="sr-only"
              />
              <ImagePlus size={14} />
              {t("promotions.bannerImagesLabel", "Banner Image")}
            </label>
          </div>
        </div>

        {backgroundType === "color" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">
                {t("promotions.bgColorLabel")}{" "}
                <span className="text-red-500">*</span>
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Preview:</span>
                <div
                  className="w-8 h-4 rounded shadow-inner border border-slate-200"
                  style={{ background: backgroundColor || "#f1f5f9" }}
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
        ) : (
          <div className="space-y-3">
            <span className="block text-xs font-medium text-slate-600">
              {t("promotions.bannerImagesLabel", "Banner Image")}{" "}
              <span className="text-red-500">*</span>
            </span>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isCompressing}
                className="flex items-center justify-center gap-2 px-4 h-10 text-xs font-medium rounded border border-dashed border-[#9d1159] text-[#9d1159] bg-white hover:bg-[#9d1159]/5 transition-colors whitespace-nowrap"
              >
                <ImagePlus size={16} />
                {isCompressing
                  ? t("common.loading", "Loading...")
                  : t("promotions.uploadBannerBtn", "Upload Image")}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleBannerFileChange}
                className="hidden"
              />

              <div className="relative flex-1">
                <LinkIcon
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={imageUrlInput}
                  onChange={handleUrlChange}
                  placeholder={t(
                    "promotions.bannerUrlPlaceholder",
                    "Or paste image URL (/uploads/... or https://...)"
                  )}
                  className="w-full h-10 pl-8 pr-3 text-sm bg-white text-slate-800 border border-slate-300 rounded outline-none placeholder:text-slate-400 focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20"
                />
              </div>
            </div>

            {bannerPreviewUrl ? (
              <div className="relative rounded border border-slate-200 bg-white overflow-hidden h-36">
                <img
                  src={bannerPreviewUrl}
                  alt="Banner preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={handleRemoveBannerImage}
                  className="absolute top-2 right-2 p-1 rounded bg-slate-900/70 text-white hover:bg-red-600 transition-colors"
                  title={t("common.delete", "Remove")}
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                {t(
                  "promotions.noBannerImages",
                  "No banner image selected yet."
                )}
              </p>
            )}

            {errors.banner_image && (
              <p className="text-xs text-red-500 mt-1">
                {errors.banner_image?.message
                  ? t(errors.banner_image.message)
                  : ""}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Section 5: Description */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-0.5">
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
                  ? t("common.updating", "Updating...")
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
