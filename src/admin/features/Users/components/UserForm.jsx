import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Save, Upload, Trash2, User as UserIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Swal from "../../../../lib/alert";
import { userSchema, updateUserSchema } from "../schemas/userSchema";
import { DotCircleWithLabelDemo } from "../../../components/common/Loading.jsx";
import FormField, { getFormInputClass } from "../../../components/common/FormField";

const MAX_PROFILE_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

const getFileUrl = (file) => {
  if (!file || typeof file !== "string") return "";
  if (file.startsWith("http://") || file.startsWith("https://")) return file;
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";
  return `${baseUrl}${file.startsWith("/") ? "" : "/"}${file}`;
};

export default function UserForm({
  onSubmit,
  initialData,
  isSubmitting: isSubmittingProp = false,
}) {
  const { t } = useTranslation();
  const isEditing = !!initialData;

  const [profilePreview, setProfilePreview] = useState("");
  const [profileCleared, setProfileCleared] = useState(false);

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
      profile: "",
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
      profile: initialData?.profile || "",
      password: "",
      confirmPassword: "",
    });
    setProfilePreview(getFileUrl(initialData?.profile));
    setProfileCleared(false);
  }, [initialData, reset]);

  useEffect(() => {
    return () => {
      if (profilePreview && profilePreview.startsWith("blob:")) {
        URL.revokeObjectURL(profilePreview);
      }
    };
  }, [profilePreview]);

  const handleProfileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      Swal.fire({
        icon: "error",
        title: t("common.error", "Error"),
        text: t(
          "settings.invalidCoverImageType",
          "Only PNG, JPG, WEBP and GIF images are allowed."
        ),
      });
      e.target.value = "";
      return;
    }

    if (file.size > MAX_PROFILE_IMAGE_SIZE) {
      Swal.fire({
        icon: "error",
        title: t("common.error", "Error"),
        text: t(
          "settings.coverTooLarge",
          "Image size must be less than 5MB."
        ),
      });
      e.target.value = "";
      return;
    }

    setValue("profile", file, { shouldValidate: true, shouldDirty: true });
    setProfileCleared(false);

    const previewUrl = URL.createObjectURL(file);
    setProfilePreview((prev) => {
      if (prev && prev.startsWith("blob:")) {
        URL.revokeObjectURL(prev);
      }
      return previewUrl;
    });
  };

  const handleRemoveProfile = () => {
    setValue("profile", "", { shouldValidate: true, shouldDirty: true });
    setProfileCleared(true);
    setProfilePreview((prev) => {
      if (prev && prev.startsWith("blob:")) {
        URL.revokeObjectURL(prev);
      }
      return "";
    });
    const input = document.getElementById("user-profile-upload");
    if (input) input.value = "";
  };

  const handleFormSubmit = async (data) => {
    await onSubmit({ ...data, _profileCleared: profileCleared });
  };

  const isSubmitting = Boolean(isSubmittingProp || formIsSubmitting);
  const isUserActive = String(watch("status")) === "0";
  const watchedRole = watch("role");

  const getFieldClass = (hasError) =>
    `w-full h-10 px-3 text-sm bg-white text-slate-800 border rounded outline-none placeholder:text-slate-400 transition-colors focus:ring-2 ${
      hasError
        ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
        : "border-slate-300 hover:border-slate-400 focus:border-[#870d4c] focus:ring-[#870d4c]/20"
    }`;

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
      {/* Profile Image Upload */}
      <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
        <div className="w-16 h-16 rounded border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
          {profilePreview ? (
            <img
              src={profilePreview}
              alt={watch("name") || "User profile"}
              className="w-full h-full object-cover"
            />
          ) : (
            <UserIcon size={24} className="text-slate-300" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-700 mb-1.5">
            {t("users.profileImage", "Profile Image")}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="user-profile-upload"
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
                onClick={handleRemoveProfile}
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-rose-600 hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Trash2 size={13} aria-hidden="true" />
                <span>{t("common.delete", "Remove")}</span>
              </button>
            )}

            <input
              id="user-profile-upload"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={handleProfileChange}
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {t("settings.coverUploadHint", "PNG, JPG, WEBP, GIF · Max 5MB")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <FormField
          label={t("users.name")}
          required
          error={errors.name}
          placeholder={t("users.namePlaceholder")}
          {...register("name")}
        />
        <FormField label={t("users.role")} required error={errors.role}>
          <select {...register("role")} className={getFormInputClass(errors.role)}>
            <option value="Admin">{t("users.adminRoleLabel")}</option>
            <option value="User">{t("users.userRoleLabel")}</option>
            {watchedRole &&
              watchedRole !== "Admin" &&
              watchedRole !== "User" && (
                <option value={watchedRole}>{watchedRole}</option>
              )}
          </select>
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <FormField
          label={t("users.email")}
          required
          type="email"
          error={errors.email}
          placeholder={t("users.emailPlaceholder")}
          {...register("email")}
        />

        <FormField label={t("users.status")} required error={errors.status}>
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
                {isUserActive
                  ? t("users.statusActive")
                  : t("users.statusInactive")}
              </span>
            </label>
          </div>
        </FormField>
      </div>

      {/* Password fields (required on create, optional on edit) */}
      <div className="grid grid-cols-2 gap-3">
        <FormField
          label={t("users.password")}
          required={!isEditing}
          type="password"
          error={errors.password}
          placeholder={
            isEditing
              ? t("users.optionalPasswordPlaceholder", "Leave blank to keep current")
              : t("users.passwordPlaceholder")
          }
          {...register("password")}
        />

        <FormField
          label={t("users.confirmPassword")}
          required={!isEditing}
          type="password"
          error={errors.confirmPassword}
          placeholder={
            isEditing
              ? t("users.optionalConfirmPasswordPlaceholder", "Confirm new password")
              : t("users.confirmPasswordPlaceholder")
          }
          {...register("confirmPassword")}
        />
      </div>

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
                  ? t("common.updating", "Updating...")
                  : t("common.saving", "Saving...")
              }
              className="flex-row gap-2"
            />
          ) : (
            <>
              <Save size={16} />
              {isEditing ? t("users.updateUserBtn") : t("users.saveUserBtn")}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
