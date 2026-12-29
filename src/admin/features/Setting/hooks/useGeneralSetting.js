import { useEffect, useState, useRef } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Swal from "../../../../lib/alert";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { settingSchema } from "../schemas/settingSchema";
import {
  useSettingsQuery,
  useUpdateSettingMutation,
} from "@/queries/settings/useSettingQueries";

const MAX_IMAGE_SIZE = 1024 * 1024;
const MAX_COVER_SIZE = 5 * 1024 * 1024;
const MAX_SUPPORT_SIZE = 5 * 1024 * 1024;

const getFileUrl = (file) => {
  if (!file || typeof file !== "string") {
    return "";
  }

  if (file.startsWith("http://") || file.startsWith("https://")) {
    return file;
  }

  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";

  return `${baseUrl}${file.startsWith("/") ? "" : "/"}${file}`;
};

const getFileName = (file) => {
  if (!file || typeof file !== "string") {
    return "";
  }

  return file.split("/").pop() || "";
};

const toTimeInputValue = (time) => {
  if (!time || typeof time !== "string") return "";
  const trimmed = time.trim();
  return trimmed.length >= 5 ? trimmed.slice(0, 5) : trimmed;
};

const parseSocialMedia = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (typeof data === "string") {
    try {
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const buildFormDefaults = (settingData, fallback = {}) => {
  const rawMode = String(
    settingData?.currency_mode ?? fallback.currency_mode ?? "dual"
  )
    .trim()
    .toLowerCase();
  const currencyMode = rawMode === "single" ? "single" : "dual";
  const isSingle = currencyMode === "single";

  return {
    shop_name: settingData?.shop_name ?? fallback.shop_name ?? "",
    shop_code: settingData?.shop_code ?? fallback.shop_code ?? "",
    logo: settingData?.logo ?? fallback.logo ?? "",
    cover: settingData?.cover ?? fallback.cover ?? "",
    phone: settingData?.phone ?? fallback.phone ?? "",
    chat_id: settingData?.chat_id ?? fallback.chat_id ?? "",
    support: settingData?.support ?? fallback.support ?? "",
    bio_shop: settingData?.bio_shop ?? fallback.bio_shop ?? "",
    qr_upload: settingData?.qr_upload ?? fallback.qr_upload ?? "",
    social_media: parseSocialMedia(
      settingData?.social_media ?? fallback.social_media
    ),
    address: settingData?.address ?? fallback.address ?? "",
    open_time: toTimeInputValue(settingData?.open_time ?? fallback.open_time),
    close_time: toTimeInputValue(settingData?.close_time ?? fallback.close_time),
    currency_mode: currencyMode,
    primary_currency: (
      settingData?.primary_currency ||
      fallback.primary_currency ||
      "USD"
    ).toUpperCase(),
    secondary_currency: isSingle
      ? ""
      : (
          settingData?.secondary_currency ||
          fallback.secondary_currency ||
          "KHR"
        ).toUpperCase(),
    exchange_rate: isSingle
      ? ""
      : settingData?.exchange_rate !== undefined &&
          settingData?.exchange_rate !== null
        ? String(settingData.exchange_rate)
        : fallback.exchange_rate !== undefined &&
            fallback.exchange_rate !== null &&
            fallback.exchange_rate !== ""
          ? String(fallback.exchange_rate)
          : "4100",
    _force_dirty: "",
  };
};

export const useGeneralSetting = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const shopCode = user?.shop?.code;

  const {
    data: settingData,
    isLoading,
    isFetching,
    refetch,
  } = useSettingsQuery(shopCode);

  const updateSettingMutation = useUpdateSettingMutation(shopCode);

  const [logoPreview, setLogoPreview] = useState("");
  const [coverPreview, setCoverPreview] = useState("");
  const [qrPreview, setQrPreview] = useState("");
  const [qrFileName, setQrFileName] = useState("");
  const [supportFileName, setSupportFileName] = useState("");

  const methods = useForm({
    resolver: zodResolver(settingSchema),
    defaultValues: buildFormDefaults(null),
  });

  const {
    register,
    control,
    reset,
    setValue,
    handleSubmit,
    watch,
    formState: { errors },
  } = methods;

  const { fields, append, remove } = useFieldArray({
    control,
    name: "social_media",
  });

  const isInitialized = useRef(false);

  useEffect(() => {
    if (!settingData || isInitialized.current) {
      return;
    }
    isInitialized.current = true;

    reset(buildFormDefaults(settingData));
    setLogoPreview(getFileUrl(settingData?.logo));
    setCoverPreview(getFileUrl(settingData?.cover));
    setQrPreview(getFileUrl(settingData?.qr_upload));
    setQrFileName(getFileName(settingData?.qr_upload));
    setSupportFileName(getFileName(settingData?.support));
  }, [settingData, reset]);

  const validateImage = (
    file,
    { maxSize = MAX_IMAGE_SIZE, allowGif = false } = {}
  ) => {
    if (!file) {
      return false;
    }

    const allowedTypes = allowGif
      ? ["image/png", "image/jpeg", "image/webp", "image/gif"]
      : ["image/png", "image/jpeg", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      Swal.fire({
        icon: "error",
        title: t("common.error", "Error"),
        text: allowGif
          ? t(
              "settings.invalidCoverImageType",
              "Only PNG, JPG, WEBP and GIF images are allowed."
            )
          : t(
              "settings.invalidImageType",
              "Only PNG, JPG and WEBP images are allowed."
            ),
      });

      return false;
    }

    if (file.size > maxSize) {
      const sizeMb = Math.round(maxSize / (1024 * 1024));
      Swal.fire({
        icon: "error",
        title: t("common.error", "Error"),
        text:
          sizeMb > 1
            ? t(
                "settings.coverTooLarge",
                `Image size must be less than ${sizeMb}MB.`
              )
            : t(
                "settings.imageTooLarge",
                "Image size must be less than 1MB."
              ),
      });

      return false;
    }

    return true;
  };

  const validateSupportFile = (file) => {
    if (!file) {
      return false;
    }

    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (!allowedTypes.includes(file.type)) {
      Swal.fire({
        icon: "error",
        title: t("common.error", "Error"),
        text: t(
          "settings.invalidSupportType",
          "Only PDF, DOC and DOCX files are allowed."
        ),
      });

      return false;
    }

    if (file.size > MAX_SUPPORT_SIZE) {
      Swal.fire({
        icon: "error",
        title: t("common.error", "Error"),
        text: t(
          "settings.supportTooLarge",
          "Support document must be less than 5MB."
        ),
      });

      return false;
    }

    return true;
  };

  const handleLogoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!validateImage(file)) {
      event.target.value = "";
      return;
    }

    setValue("logo", file, {
      shouldValidate: true,
      shouldDirty: true,
    });

    const previewUrl = URL.createObjectURL(file);
    setLogoPreview((previous) => {
      if (previous && previous.startsWith("blob:")) {
        URL.revokeObjectURL(previous);
      }
      return previewUrl;
    });
  };

  const handleCoverChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!validateImage(file, { maxSize: MAX_COVER_SIZE, allowGif: true })) {
      event.target.value = "";
      return;
    }

    setValue("cover", file, {
      shouldValidate: true,
      shouldDirty: true,
    });

    const previewUrl = URL.createObjectURL(file);
    setCoverPreview((previous) => {
      if (previous && previous.startsWith("blob:")) {
        URL.revokeObjectURL(previous);
      }
      return previewUrl;
    });
  };

  const handleQrUploadChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!validateImage(file)) {
      event.target.value = "";
      return;
    }

    setValue("qr_upload", file, {
      shouldValidate: true,
      shouldDirty: true,
    });

    const previewUrl = URL.createObjectURL(file);
    setQrPreview((previous) => {
      if (previous && previous.startsWith("blob:")) {
        URL.revokeObjectURL(previous);
      }
      return previewUrl;
    });

    setQrFileName(file.name);
  };

  const handleSupportChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!validateSupportFile(file)) {
      event.target.value = "";
      return;
    }

    setValue("support", file, {
      shouldValidate: true,
      shouldDirty: true,
    });

    setSupportFileName(file.name);
  };

  const handleClearLogo = () => {
    setValue("logo", "", {
      shouldValidate: true,
      shouldDirty: true,
    });
    setLogoPreview("");
    const input = document.getElementById("logo-upload");
    if (input) input.value = "";
  };

  const handleClearCover = () => {
    setValue("cover", "", {
      shouldValidate: true,
      shouldDirty: true,
    });
    setCoverPreview("");
    const input = document.getElementById("cover-upload");
    if (input) input.value = "";
  };

  const handleClearQr = () => {
    setValue("qr_upload", "", {
      shouldValidate: true,
      shouldDirty: true,
    });
    setQrPreview("");
    setQrFileName("");
    const input = document.getElementById("qr-upload");
    if (input) input.value = "";
  };

  const handleClearSupport = () => {
    setValue("support", "", {
      shouldValidate: true,
      shouldDirty: true,
    });
    setSupportFileName("");
    const input = document.getElementById("support-upload");
    if (input) input.value = "";
  };

  const onSubmit = async (data) => {
    if (!shopCode) {
      Swal.fire({
        icon: "error",
        title: t("common.error", "Error"),
        text: t("settings.shopNotFound", "Shop information was not found."),
      });
      return;
    }

    try {
      const formData = new FormData();
      const isSingleCurrency = data.currency_mode === "single";

      Object.entries(data).forEach(([key, value]) => {
        if (key === "_force_dirty") return;

        // Backend rejects secondary_currency and exchange_rate in single currency mode
        if (
          isSingleCurrency &&
          (key === "secondary_currency" || key === "exchange_rate")
        ) {
          return;
        }

        if (key === "social_media") {
          formData.append(
            "social_media",
            JSON.stringify(Array.isArray(value) ? value : [])
          );
          return;
        }

        if (key === "logo" || key === "cover") {
          if (value instanceof File || value === "") {
            formData.append(key, value);
          }
          return;
        }

        if (key === "qr_upload" || key === "support") {
          if (value instanceof File || value === "") {
            formData.append(key, value);
          } else if (typeof value === "string" && value) {
            formData.append(key, value);
          }
          return;
        }

        if (key === "open_time" || key === "close_time") {
          const trimmed = typeof value === "string" ? value.trim() : "";
          // Send empty string when cleared so backend switches to 24-hour operation (null)
          formData.append(
            key,
            trimmed ? (trimmed.length === 5 ? `${trimmed}:00` : trimmed) : ""
          );
          return;
        }

        if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      });

      await updateSettingMutation.mutateAsync({
        id: settingData?.id,
        data: formData,
      });

      const refetchResult = await refetch();
      const updatedData = refetchResult.data || settingData;

      reset(buildFormDefaults(updatedData, data));
      setLogoPreview(getFileUrl(updatedData?.logo));
      setCoverPreview(getFileUrl(updatedData?.cover));
      setQrPreview(getFileUrl(updatedData?.qr_upload));
      setQrFileName(getFileName(updatedData?.qr_upload));
      setSupportFileName(getFileName(updatedData?.support));

      Swal.fire({
        icon: "success",
        title: t("common.success", "Success"),
        text: t("settings.updateSuccess", "Settings updated successfully."),
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error(error);
      const errorMsg =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        t(
          "settings.updateFailed",
          "Failed to update settings. Please try again."
        );
      Swal.fire({
        icon: "error",
        title: t("common.error", "Error"),
        text: errorMsg,
      });
    }
  };

  const handleCancel = () => {
    if (!settingData) {
      return;
    }

    reset(buildFormDefaults(settingData));
    setLogoPreview(getFileUrl(settingData?.logo));
    setCoverPreview(getFileUrl(settingData?.cover));
    setQrPreview(getFileUrl(settingData?.qr_upload));
    setQrFileName(getFileName(settingData?.qr_upload));
    setSupportFileName(getFileName(settingData?.support));

    const ids = [
      "logo-upload",
      "cover-upload",
      "qr-upload",
      "support-upload",
    ];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
  };

  return {
    register,
    control,
    errors,
    fields,
    append,
    remove,
    watch,
    handleSubmit,
    onSubmit,
    handleCancel,
    handleLogoChange,
    handleCoverChange,
    handleQrUploadChange,
    handleSupportChange,
    handleClearLogo,
    handleClearCover,
    handleClearQr,
    handleClearSupport,
    logoPreview,
    coverPreview,
    qrPreview,
    qrFileName,
    supportFileName,
    settingData,
    isLoading,
    isFetching,
    isSubmitting: updateSettingMutation.isPending,
    setValue,
    methods,
  };
};
