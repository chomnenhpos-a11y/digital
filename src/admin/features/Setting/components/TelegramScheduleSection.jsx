import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import {
  CalendarClock,
  Clock,
  FileSpreadsheet,
  FileText,
  Globe,
  Send,
  Save,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import Swal from "../../../../lib/alert";
import { useAuth } from "@/hooks/useAuth";
import SectionHeader from "./common/SectionHeader";
import StatusBadge from "../../../components/common/StatusBadge";
import {
  useTelegramScheduleQuery,
  useCreateTelegramScheduleMutation,
  useUpdateTelegramScheduleMutation,
  useToggleTelegramScheduleStatusMutation,
  useTestTelegramScheduleMutation,
} from "@/queries/telegramSchedules/useTelegramScheduleQueries";
import { telegramScheduleSchema } from "../schemas/telegramScheduleSchema";
import { DotCircleWithLabelDemo } from "../../../components/common/Loading.jsx";

const inputClass =
  "w-full h-10 rounded border border-slate-300 hover:border-slate-400 bg-white px-3.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-colors focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20";

const toTimeInput = (time) => {
  if (!time || typeof time !== "string") return "18:00";
  const trimmed = time.trim();
  return trimmed.length >= 5 ? trimmed.slice(0, 5) : trimmed;
};

const getApiErrorMessage = (error, fallback) =>
  error?.response?.data?.error ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const TelegramScheduleSection = ({ settingData }) => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const isAdmin = (user?.role || "").toString().toLowerCase().trim() === "admin";
  const hasSavedChatId = Boolean(String(settingData?.chat_id || "").trim());

  const {
    data: schedule,
    isLoading,
    isError,
    error,
    refetch,
  } = useTelegramScheduleQuery({ enabled: isAdmin });

  const createMutation = useCreateTelegramScheduleMutation();
  const updateMutation = useUpdateTelegramScheduleMutation();
  const toggleStatusMutation = useToggleTelegramScheduleStatusMutation();
  const testMutation = useTestTelegramScheduleMutation();

  const hasExistingSchedule = Boolean(schedule && schedule.id);
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isToggling = toggleStatusMutation.isPending;
  const isTesting = testMutation.isPending;

  const {
    register,
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(telegramScheduleSchema),
    defaultValues: {
      report_types: ["product_sales"],
      file_format: "pdf",
      report_period: "today",
      language_code: "km",
      send_time: "18:00",
      is_active: hasSavedChatId,
    },
  });

  useEffect(() => {
    if (schedule && schedule.id) {
      reset({
        report_types: Array.isArray(schedule.report_types)
          ? schedule.report_types
          : ["product_sales"],
        file_format: schedule.file_format || "pdf",
        report_period: schedule.report_period || "today",
        language_code: schedule.language_code || "km",
        send_time: toTimeInput(schedule.send_time),
        is_active: Boolean(schedule.is_active),
      });
    } else if (!isLoading && schedule === null) {
      reset({
        report_types: ["product_sales"],
        file_format: "pdf",
        report_period: "today",
        language_code: "km",
        send_time: "18:00",
        is_active: hasSavedChatId,
      });
    }
  }, [schedule, isLoading, hasSavedChatId, reset]);

  const selectedReportTypes = watch("report_types") || [];
  const isActive = Boolean(watch("is_active"));

  const handleToggleReportType = (typeValue) => {
    const exists = selectedReportTypes.includes(typeValue);
    const nextTypes = exists
      ? selectedReportTypes.filter((item) => item !== typeValue)
      : [...selectedReportTypes, typeValue];

    setValue("report_types", nextTypes, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const handleToggleActive = async (nextActive) => {
    if (!hasExistingSchedule) {
      setValue("is_active", nextActive, {
        shouldValidate: true,
        shouldDirty: true,
      });
      return;
    }

    if (nextActive && !hasSavedChatId) {
      Swal.fire({
        icon: "warning",
        title: t("common.warning", "Warning"),
        text: t(
          "settings.telegramScheduleConnectChatFirst",
          "Please connect and save your Telegram Chat ID before enabling the schedule."
        ),
      });
      return;
    }

    try {
      const res = await toggleStatusMutation.mutateAsync(nextActive);
      setValue("is_active", Boolean(res?.data?.is_active ?? nextActive), {
        shouldValidate: false,
        shouldDirty: false,
      });

      Swal.fire({
        icon: "success",
        title: t("common.success", "Success"),
        text:
          res?.message ||
          (nextActive
            ? t(
                "settings.telegramScheduleActivated",
                "Telegram report schedule activated."
              )
            : t(
                "settings.telegramScheduleDeactivated",
                "Telegram report schedule deactivated."
              )),
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: t("common.error", "Error"),
        text: getApiErrorMessage(
          err,
          t(
            "settings.telegramScheduleToggleFailed",
            "Failed to update schedule status."
          )
        ),
      });
    }
  };

  const onSaveSchedule = async (formData) => {
    if (formData.is_active && !hasSavedChatId) {
      Swal.fire({
        icon: "warning",
        title: t("common.warning", "Warning"),
        text: t(
          "settings.telegramScheduleConnectChatFirst",
          "Please connect and save your Telegram Chat ID before enabling the schedule."
        ),
      });
      return;
    }

    const payload = {
      report_types: Array.from(new Set(formData.report_types)),
      file_format: formData.file_format,
      report_period: formData.report_period,
      language_code: formData.language_code,
      send_time: formData.send_time,
      is_active: Boolean(formData.is_active),
    };

    try {
      const res = hasExistingSchedule
        ? await updateMutation.mutateAsync(payload)
        : await createMutation.mutateAsync(payload);

      Swal.fire({
        icon: "success",
        title: t("common.success", "Success"),
        text:
          res?.message ||
          (hasExistingSchedule
            ? t(
                "settings.telegramScheduleUpdated",
                "Telegram report schedule updated successfully."
              )
            : t(
                "settings.telegramScheduleCreated",
                "Telegram report schedule created successfully."
              )),
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: t("common.error", "Error"),
        text: getApiErrorMessage(
          err,
          t(
            "settings.telegramScheduleSaveFailed",
            "Failed to save Telegram report schedule."
          )
        ),
      });
    }
  };

  const handleTestDelivery = async () => {
    if (!hasExistingSchedule) return;

    if (!hasSavedChatId) {
      Swal.fire({
        icon: "warning",
        title: t("common.warning", "Warning"),
        text: t(
          "settings.telegramScheduleConnectChatFirst",
          "Please connect and save your Telegram Chat ID before testing delivery."
        ),
      });
      return;
    }

    try {
      const res = await testMutation.mutateAsync(false);
      const count = res?.data?.reports?.length ?? 0;
      Swal.fire({
        icon: "success",
        title: t("common.success", "Success"),
        text:
          res?.message ||
          t(
            "settings.telegramScheduleTestSuccess",
            `Test report (${count}) sent to Telegram successfully.`
          ),
        timer: 2200,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: t("common.error", "Error"),
        text: getApiErrorMessage(
          err,
          t(
            "settings.telegramScheduleTestFailed",
            "Failed to send test report."
          )
        ),
      });
    }
  };

  if (!isAdmin) {
    return (
      <div className="pt-6 mt-6 border-t border-slate-200 max-w-2xl">
        <div className="p-4 rounded border border-amber-200 bg-amber-50 text-xs text-amber-800 flex items-start gap-2.5">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {t(
              "settings.telegramScheduleAdminOnly",
              "Only Shop Administrators can manage automated Telegram report schedules."
            )}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-6 mt-6 border-t border-slate-200 space-y-5 max-w-2xl">
      {/* Header + Status Badge + Toggle */}
      <SectionHeader
        icon={CalendarClock}
        title={t(
          "settings.telegramAutoReportSchedule",
          "Automated Daily Report Schedule"
        )}
        badge={
          !isLoading && (
            <StatusBadge
              variant={
                !hasExistingSchedule
                  ? "neutral"
                  : isActive
                    ? "active"
                    : "warning"
              }
              label={
                !hasExistingSchedule
                  ? t("settings.scheduleNotConfigured", "Not Configured")
                  : isActive
                    ? t("settings.scheduleActive", "Active")
                    : t("settings.schedulePaused", "Disabled")
              }
            />
          )
        }
        description={t(
          "settings.telegramAutoReportScheduleDesc",
          "Automatically send daily sales or order reports to your connected Telegram group. Each shop can configure one schedule."
        )}
        className=""
        action={
          !isLoading && !isError && (
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none shrink-0 sm:mt-1">
              <input
                type="checkbox"
              className="sr-only peer"
              checked={isActive}
              disabled={isToggling || isSaving}
              onChange={(e) => handleToggleActive(e.target.checked)}
            />
            <div className="relative w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#870d4c]/20 rounded peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded after:h-5 after:w-5 after:transition-all peer-checked:bg-[#9d1159] peer-disabled:opacity-50" />
            <span
              className={`text-xs font-semibold ${
                isActive ? "text-[#870d4c]" : "text-slate-500"
              }`}
            >
              {isToggling
                ? t("common.updating", "Updating...")
                : isActive
                  ? t("settings.enabled", "Enabled")
                  : t("settings.disabled", "Disabled")}
            </span>
          </label>
          )
        }
      />

      {/* Warning if Telegram chat_id is not connected */}
      {!hasSavedChatId && (
        <div className="p-3.5 rounded border border-amber-200 bg-amber-50 text-xs text-amber-800 flex items-start gap-2.5">
          <AlertTriangle
            size={15}
            className="shrink-0 mt-0.5 text-amber-600"
            aria-hidden="true"
          />
          <span>
            {t(
              "settings.telegramScheduleChatWarning",
              "Connect and save a Telegram group/channel above before enabling or testing automated reports."
            )}
          </span>
        </div>
      )}

      {/* Loading State */}
      {isLoading ? (
        <div className="p-5 rounded border border-slate-200 dark:border-[#23456b] bg-slate-50/60 dark:bg-[#091728] animate-pulse space-y-4">
          <div className="h-4 bg-slate-200 dark:bg-[#193554] rounded w-1/3" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="h-10 bg-slate-200 dark:bg-[#193554] rounded" />
            <div className="h-10 bg-slate-200 dark:bg-[#193554] rounded" />
          </div>
          <div className="h-10 bg-slate-200 dark:bg-[#193554] rounded w-40" />
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="p-4 rounded border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 space-y-2.5"
        >
          <p className="text-xs font-medium text-red-700 dark:text-red-300">
            {getApiErrorMessage(
              error,
              t(
                "settings.telegramScheduleLoadFailed",
                "Failed to load Telegram report schedule."
              )
            )}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-red-300 dark:border-red-800 bg-white dark:bg-[#0C1D31] text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50 transition"
          >
            <RefreshCw size={13} aria-hidden="true" />
            {t("common.retry", "Retry")}
          </button>
        </div>
      ) : (
        <div className="p-5 rounded border border-slate-200 dark:border-[#23456b] bg-slate-50/40 dark:bg-[#870d4c]/[0.04] space-y-5">
          {/* Report Types (Multi-select) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-0.5">
              {t("settings.reportTypes", "Report Types")}{" "}
              <span className="text-red-500">*</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  value: "product_sales",
                  label: t("settings.reportProductSales", "Product Sales Report"),
                  desc: t(
                    "settings.reportProductSalesDesc",
                    "Itemized product sales summary"
                  ),
                },
                {
                  value: "orders",
                  label: t("settings.reportOrders", "Orders Report"),
                  desc: t(
                    "settings.reportOrdersDesc",
                    "Daily orders and revenue overview"
                  ),
                },
              ].map((option) => {
                const checked = selectedReportTypes.includes(option.value);
                return (
                  <label
                    key={option.value}
                    className={`flex items-start gap-3 p-3 rounded border cursor-pointer transition-colors ${
                      checked
                        ? "border-[#870d4c] bg-[#870d4c]/[0.04] dark:border-[#5092D5] dark:bg-[#193554]"
                        : "border-slate-200 bg-white hover:border-slate-300 dark:border-[#23456b] dark:bg-[#0C1D31] dark:hover:border-[#3A6899]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleReportType(option.value)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-[#3A6899] text-[#870d4c] dark:text-[#5092D5] focus:ring-[#870d4c] dark:focus:ring-[#5092D5]"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {option.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {option.desc}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            {errors.report_types && (
              <p className="text-xs text-red-500 mt-1.5">
                {t(errors.report_types.message)}
              </p>
            )}
          </div>

          {/* Format, Period, Language, Send Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* File Format */}
            <div>
              <label
                htmlFor="schedule-file-format"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5"
              >
                <FileText size={13} className="text-slate-400" aria-hidden="true" />
                {t("settings.fileFormat", "File Format")}{" "}
                <span className="text-red-500">*</span>
              </label>
              <select
                id="schedule-file-format"
                className={inputClass}
                {...register("file_format")}
              >
                <option value="pdf">PDF (.pdf)</option>
                <option value="xlsx">Excel (.xlsx)</option>
              </select>
              {errors.file_format && (
                <p className="text-xs text-red-500 mt-1">
                  {t(errors.file_format.message)}
                </p>
              )}
            </div>

            {/* Report Period */}
            <div>
              <label
                htmlFor="schedule-report-period"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5"
              >
                <FileSpreadsheet
                  size={13}
                  className="text-slate-400"
                  aria-hidden="true"
                />
                {t("settings.reportPeriod", "Report Period")}{" "}
                <span className="text-red-500">*</span>
              </label>
              <select
                id="schedule-report-period"
                className={inputClass}
                {...register("report_period")}
              >
                <option value="today">
                  {t("settings.periodToday", "Today")}
                </option>
                <option value="yesterday">
                  {t("settings.periodYesterday", "Yesterday")}
                </option>
              </select>
              {errors.report_period && (
                <p className="text-xs text-red-500 mt-1">
                  {t(errors.report_period.message)}
                </p>
              )}
            </div>

            {/* Language */}
            <div>
              <label
                htmlFor="schedule-language"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5"
              >
                <Globe size={13} className="text-slate-400" aria-hidden="true" />
                {t("settings.reportLanguage", "Report Language")}{" "}
                <span className="text-red-500">*</span>
              </label>
              <select
                id="schedule-language"
                className={inputClass}
                {...register("language_code")}
              >
                <option value="km">
                  {t("settings.languageKhmer", "Khmer (ខ្មែរ)")}
                </option>
                <option value="en">
                  {t("settings.languageEnglish", "English")}
                </option>
              </select>
              {errors.language_code && (
                <p className="text-xs text-red-500 mt-1">
                  {t(errors.language_code.message)}
                </p>
              )}
            </div>

            {/* Send Time */}
            <div>
              <label
                htmlFor="schedule-send-time"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5"
              >
                <Clock size={13} className="text-slate-400" aria-hidden="true" />
                {t("settings.sendTime", "Daily Send Time (UTC+7)")}{" "}
                <span className="text-red-500">*</span>
              </label>
              <input
                id="schedule-send-time"
                type="time"
                className={inputClass}
                {...register("send_time")}
              />
              {errors.send_time && (
                <p className="text-xs text-red-500 mt-1">
                  {t(errors.send_time.message)}
                </p>
              )}
            </div>
          </div>

          {/* Last Sent Metadata */}
          {hasExistingSchedule && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
              <CheckCircle2
                size={14}
                className="text-emerald-500 shrink-0"
                aria-hidden="true"
              />
              <span>
                {t("settings.lastSentAt", "Last delivered")}:{" "}
                <strong className="text-slate-700 dark:text-slate-200 font-medium">
                  {schedule.last_sent_at
                    ? new Date(schedule.last_sent_at).toLocaleString()
                    : t("settings.neverSent", "Not sent yet")}
                </strong>
              </span>
            </div>
          )}

          {/* Action Buttons (type="button" so we don't trigger outer GeneralSettings form) */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200/80 dark:border-[#23456b]">
            {hasExistingSchedule && (
              <button
                type="button"
                onClick={handleTestDelivery}
                disabled={isTesting || isSaving || !hasSavedChatId}
                className="h-9 px-3.5 rounded border border-slate-300 dark:border-[#3A6899] bg-white dark:bg-[#0C1D31] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#193554] transition disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
              >
                <Send size={13} aria-hidden="true" />
                {isTesting
                  ? t("settings.sendingTest", "Sending Test...")
                  : t("settings.sendTestReport", "Send Test Report")}
              </button>
            )}

            <button
              type="button"
              onClick={handleSubmit(onSaveSchedule)}
              disabled={isSaving || isToggling}
              className="h-9 px-4 rounded bg-[#9d1159] text-white text-xs font-semibold hover:bg-[#870d4c] transition disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 min-w-[150px]"
            >
              {isSaving ? (
                <DotCircleWithLabelDemo
                  size="sm"
                  label={t("common.saving", "Saving...")}
                  className="flex-row gap-2"
                />
              ) : (
                <>
                  <Save size={14} aria-hidden="true" />
                  {hasExistingSchedule
                    ? t("settings.updateSchedule", "Update Schedule")
                    : t("settings.createSchedule", "Create Schedule")}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TelegramScheduleSection;
