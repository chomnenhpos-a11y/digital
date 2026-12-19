import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Save, Image as ImageIcon, Upload } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { deliveryProviderSchema } from "../schemas/delivery_providerSchema";
import { DotCircleWithLabelDemo } from "../../../components/common/Loading.jsx";

export default function DeliveryProviderForm({ onSubmit, initialData, isSubmitting: isSubmittingProp = false }) {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting: formIsSubmitting },
  } = useForm({
    resolver: zodResolver(deliveryProviderSchema),
    defaultValues: {
      name: "",
      phone: "",
      shipping_fee: "",
      logo: "",
      is_active: 1,
    },
  });

  const [previewImage, setPreviewImage] = useState(null);
  const isEditing = !!initialData;
  const isSubmitting = Boolean(isSubmittingProp || formIsSubmitting);

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name || "",
        phone: initialData.phone || "",
        shipping_fee: initialData.shipping_fee || "",
        logo: initialData.logo || "",
        is_active: initialData.is_active === undefined ? 1 : initialData.is_active,
      });
      if (initialData.logo) {
        setPreviewImage(initialData.logo);
      }
    } else {
      reset({
        name: "",
        phone: "",
        shipping_fee: "",
        logo: "",
        is_active: 1,
      });
      setPreviewImage(null);
    }
  }, [initialData, reset]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setValue("logo", file, { shouldValidate: true });
      const objectUrl = URL.createObjectURL(file);
      setPreviewImage(objectUrl);
    }
  };

  const handleFormSubmit = async (data) => {
    await onSubmit(data);
  };

  const fieldInputClass =
    "w-full h-10 px-3 text-sm bg-white text-slate-800 border border-slate-300 rounded outline-none placeholder:text-slate-400 hover:border-slate-400 focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20 transition-colors";

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-slate-700 flex items-center justify-between mb-1.5">
            <span>{t('delivery.providerName')} *</span>
            {errors.name && <span className="text-rose-500 text-xs font-medium">{t(errors.name.message)}</span>}
          </label>
          <input
            type="text"
            {...register("name")}
            placeholder="J&T, Vireak Buntham..."
            className={fieldInputClass}
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 flex items-center justify-between mb-1.5">
            <span>{t('delivery.phone')} *</span>
            {errors.phone && <span className="text-rose-500 text-xs font-medium">{t(errors.phone.message)}</span>}
          </label>
          <input
            type="text"
            {...register("phone")}
            placeholder="012345678"
            className={fieldInputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-slate-700 flex items-center justify-between mb-1.5">
            <span>{t('delivery.shippingFee')}</span>
            {errors.shipping_fee && <span className="text-rose-500 text-xs font-medium">{t(errors.shipping_fee.message)}</span>}
          </label>
          <input
            type="number"
            step="0.01"
            {...register("shipping_fee")}
             onKeyDown={(e) => {
              if (["e", "E", "+", "-", "."].includes(e.key)) {
                e.preventDefault();
              }
            }}
            placeholder="2.50"
            className={fieldInputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('common.status')}
          </label>
          <div className="h-10 flex items-center">
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={!!watch("is_active")}
                onChange={(e) => setValue("is_active", e.target.checked ? 1 : 0)}
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#870d4c]/20 rounded peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded after:h-5 after:w-5 after:transition-all peer-checked:bg-[#9d1159]"></div>
              <span className={`ml-3 text-sm font-medium ${watch("is_active") ? 'text-[#870d4c]' : 'text-slate-500'}`}>
                {watch("is_active") ? t('common.statusActive') : t('common.statusInactive')}
              </span>
            </label>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
          {t('delivery.logo')} <span className="text-red-500">*</span>
        </label>
        <div className="flex items-center gap-3">
          <label className="flex-1 flex items-center gap-2 px-3 py-2 text-sm bg-slate-50/70 rounded border border-dashed border-slate-300 cursor-pointer hover:border-[#870d4c]/60 hover:bg-slate-50 transition">
            <Upload size={16} className="text-gray-500" />
            <span className="flex-1 truncate text-left text-slate-600 font-medium group-hover:text-slate-800 transition-colors">
              {watch("logo")?.name ? watch("logo").name : t('common.selectImage')}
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
        {errors.logo && (
          <p className="text-xs text-red-500 mt-1">
            {errors.logo?.message ? t(errors.logo.message) : ""}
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
                  ? t("products.updatingProduct", "Updating...")
                  : t("common.saving", "Saving...")
              }
              className="flex-row gap-2"
            />
          ) : (
            isEditing ? t('common.updateBtn') : t('common.saveBtn')
          )}
        </button>
      </div>
    </form>
  );
}
