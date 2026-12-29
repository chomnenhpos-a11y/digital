import React, { useEffect, useMemo, useState } from "react";
import { Save, Image as ImageIcon, Upload } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getCategorySchema, categorySchema } from "../schemas/categorySchema";
import { useTranslation } from "react-i18next";
import { DotCircleWithLabelDemo } from "../../../components/common/Loading.jsx";
import FormField, { getFormInputClass } from "../../../components/common/FormField";

export default function CategoryForm({ onSubmit, initialData, isSubmitting: isSubmittingProp = false }) {
  const { t } = useTranslation();
  const schema = useMemo(() => getCategorySchema(t), [t]);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting: formIsSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      name_local: "",
      slug: "",
      image: "",
      description: "",
    },
  });

  const [previewImage, setPreviewImage] = useState(null);
  const isEditing = !!initialData;
  const isSubmitting = Boolean(isSubmittingProp || formIsSubmitting);

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name || "",
        name_local: initialData.name_local || initialData.nameLocal || "",
        slug: initialData.slug || "",
        image: initialData.image || "",
        description: initialData.description || "",
      });
      if (initialData.image) {
        setPreviewImage(initialData.image);
      }
    } else {
      reset({
        name: "",
        name_local: "",
        slug: "",
        image: "",
        description: "",
      });
      setPreviewImage(null);
    }
  }, [initialData, reset]);

  const name = watch("name");
  useEffect(() => {
    if (!isEditing && name) {
      const slug = name
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "");

      setValue("slug", slug, {
        shouldValidate: true,
      });
    }
  }, [name, isEditing, setValue]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setValue("image", file, { shouldValidate: true });
      const objectUrl = URL.createObjectURL(file);
      setPreviewImage(objectUrl);
    }
  };

  const handleFormSubmit = async (data) => {
    await onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <FormField
          label={t("category.nameLabel")}
          required={!isEditing}
          error={errors.name}
          placeholder={t("category.namePlaceholder")}
          {...register("name")}
        />
        <FormField
          label={t("category.nameLocalLabel")}
          required={!isEditing}
          error={errors.name_local}
          placeholder={t("category.name_localPlaceholder")}
          {...register("name_local")}
        />
      </div>

      <FormField
        label="Slug"
        required={!isEditing}
        error={errors.slug}
        placeholder="slug"
        {...register("slug")}
      />

      <FormField label={t("category.descLabel")} error={errors.description}>
        <textarea
          {...register("description")}
          rows={3}
          placeholder={t("category.descPlaceholder")}
          className={getFormInputClass(errors.description, "h-auto py-2 resize-none")}
        />
      </FormField>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
          {t('category.imageLabel')}
        </label>
        <div className="flex items-center gap-3">
          <label className="flex-1 flex items-center gap-2 px-3 py-2 text-sm bg-slate-50/70 rounded border border-dashed border-slate-300 cursor-pointer hover:border-[#870d4c]/60 hover:bg-slate-50 transition">
            <Upload size={16} className="text-gray-500" />
            <span className="flex-1 truncate text-left text-slate-600 font-medium group-hover:text-slate-800 transition-colors">
              {watch("image")?.name ? watch("image").name : t('category.selectImage')}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>

          <div className="w-12 h-12 rounded border border-gray-200 bg-[#fcfafb] flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
            {previewImage ? (
              <img
                src={previewImage}
                alt="Preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <ImageIcon size={20} className="text-gray-400" />
            )}
          </div>
        </div>
        {errors.image && (
          <p className="text-xs text-red-500 mt-1">
            {errors.image.message}
          </p>
        )}
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full flex justify-center items-center gap-2 py-3 px-4 bg-gradient-to-r from-[#870d4c] to-[#9d1159] hover:from-[#9d1159] hover:to-[#44092e] text-white rounded font-semibold shadow-md hover:shadow-lg transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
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
            isEditing ? t('category.updateBtn') : t('category.saveBtn')
          )}
        </button>
      </div>
    </form>
  );
}