import React from "react";
import { CheckCircle2, XCircle, AlertCircle, MinusCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

const VARIANT_CONFIG = {
  active: {
    className: "bg-emerald-50 text-emerald-600 border-emerald-200",
    Icon: CheckCircle2,
  },
  inactive: {
    className: "bg-red-50 text-red-600 border-red-200",
    Icon: XCircle,
  },
  warning: {
    className: "bg-amber-50 text-amber-700 border-amber-200",
    Icon: AlertCircle,
  },
  neutral: {
    className: "bg-slate-100 text-slate-600 border-slate-200",
    Icon: MinusCircle,
  },
};

export default function StatusBadge({
  active,
  variant,
  label,
  activeLabel,
  inactiveLabel,
  className = "",
}) {
  const { t } = useTranslation();

  const resolvedVariant =
    variant || (active ? "active" : "inactive");
  const config = VARIANT_CONFIG[resolvedVariant] || VARIANT_CONFIG.neutral;
  const { Icon } = config;

  const text =
    label ??
    (resolvedVariant === "active"
      ? activeLabel ?? t("common.statusActive", "Active")
      : inactiveLabel ?? t("common.statusInactive", "Inactive"));

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 rounded text-xs font-medium whitespace-nowrap border ${config.className}${
        className ? ` ${className}` : ""
      }`}
    >
      <Icon size={14} className="shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
