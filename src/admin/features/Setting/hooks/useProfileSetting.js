import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { zodResolver } from "@hookform/resolvers/zod";
import Swal from "../../../../lib/alert";
import { profileSchema } from "../schemas/profileSchema";
import { useAdminAuth } from "../../../../context/AdminAuthContext";
import {
  useUpdateUserMutation,
  useUserQuery,
} from "../../../../queries/users/useUserQueries";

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

export function useProfileSetting() {
  const { t } = useTranslation();
  const { user: authUser, updateUser } = useAdminAuth();

  const userId = authUser?.id;

  const {
    data: profileDetail,
    isLoading,
    isError,
    error,
    refetch,
  } = useUserQuery(userId);

  const updateMutation = useUpdateUserMutation();

  const [profilePreview, setProfilePreview] = useState("");
  const [profileCleared, setProfileCleared] = useState(false);

  const resolvedUser =
    profileDetail && Object.keys(profileDetail).length > 0
      ? profileDetail
      : authUser;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: authUser?.name || "",
      email: authUser?.email || "",
      profile: authUser?.profile || "",
      password: "",
      confirmPassword: "",
    },
  });

  // Sync form with the resolved user data
  useEffect(() => {
    if (resolvedUser) {
      reset({
        name: resolvedUser?.name || "",
        email: resolvedUser?.email || "",
        profile: resolvedUser?.profile || "",
        password: "",
        confirmPassword: "",
      });
      setProfilePreview(getFileUrl(resolvedUser?.profile));
      setProfileCleared(false);
    }
  }, [resolvedUser, reset]);

  useEffect(() => {
    return () => {
      if (profilePreview && profilePreview.startsWith("blob:")) {
        URL.revokeObjectURL(profilePreview);
      }
    };
  }, [profilePreview]);

  const handleProfileImageChange = (event) => {
    const file = event.target.files?.[0];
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
      event.target.value = "";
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
      event.target.value = "";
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

  const handleRemoveProfileImage = () => {
    setValue("profile", "", { shouldValidate: true, shouldDirty: true });
    setProfileCleared(true);
    setProfilePreview((prev) => {
      if (prev && prev.startsWith("blob:")) {
        URL.revokeObjectURL(prev);
      }
      return "";
    });
    const input = document.getElementById("profile-avatar-upload");
    if (input) input.value = "";
  };

  const handleReset = () => {
    if (!resolvedUser) return;
    reset({
      name: resolvedUser?.name || "",
      email: resolvedUser?.email || "",
      profile: resolvedUser?.profile || "",
      password: "",
      confirmPassword: "",
    });
    setProfilePreview(getFileUrl(resolvedUser?.profile));
    setProfileCleared(false);
    const input = document.getElementById("profile-avatar-upload");
    if (input) input.value = "";
  };

  const onSubmit = (data) => {
    const targetId = resolvedUser?.id || userId;
    if (!targetId) return;

    const hasFileUpload = data.profile instanceof File;

    let payload;
    if (hasFileUpload || profileCleared) {
      const formData = new FormData();
      formData.append("name", data.name);
      formData.append("email", data.email);
      if (hasFileUpload) {
        formData.append("profile", data.profile);
      } else if (profileCleared) {
        formData.append("profile", "");
      }
      if (data.password) {
        formData.append("password", data.password);
        formData.append("confirmPassword", data.confirmPassword || "");
      }
      payload = formData;
    } else {
      payload = {
        name: data.name,
        email: data.email,
      };
      if (data.password) {
        payload.password = data.password;
        payload.confirmPassword = data.confirmPassword || "";
      }
    }

    updateMutation.mutate(
      { id: targetId, data: payload },
      {
        onSuccess: (response) => {
          const updatedProfile = response?.data || {};
          const nextUserFields = {
            name: updatedProfile.name ?? data.name,
            email: updatedProfile.email ?? data.email,
            profile:
              updatedProfile.profile !== undefined
                ? updatedProfile.profile
                : profileCleared
                  ? null
                  : resolvedUser?.profile ?? null,
          };

          if (typeof updateUser === "function") {
            updateUser(nextUserFields);
          }

          setProfileCleared(false);
          setProfilePreview(getFileUrl(nextUserFields.profile));
          reset({
            name: nextUserFields.name,
            email: nextUserFields.email,
            profile: nextUserFields.profile || "",
            password: "",
            confirmPassword: "",
          });

          const input = document.getElementById("profile-avatar-upload");
          if (input) input.value = "";

          Swal.fire({
            icon: "success",
            title: t("common.success", "Success"),
            text: t(
              "settings.profileUpdateSuccess",
              "Profile updated successfully."
            ),
            timer: 1500,
            showConfirmButton: false,
          });
        },
        onError: (err) => {
          console.error(err);
          const errorMsg =
            err.response?.data?.message ||
            err.response?.data?.error ||
            err.message ||
            t("settings.profileUpdateFailed", "Failed to update profile.");
          Swal.fire({
            icon: "error",
            title: t("common.error", "Error"),
            text: errorMsg,
          });
        },
      }
    );
  };

  const displayName =
    resolvedUser?.name || authUser?.name || authUser?.email || "A";
  const displayRole = resolvedUser?.role || authUser?.role || "User";
  const displayStatus =
    resolvedUser?.status !== undefined && resolvedUser?.status !== null
      ? Number(resolvedUser.status)
      : 0;
  const displayShop = resolvedUser?.shop || authUser?.shop || null;
  const displayCreatedAt = resolvedUser?.createdAt || null;

  return {
    isLoading,
    isError,
    error,
    refetch,
    isSaving: updateMutation.isPending,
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
  };
}
