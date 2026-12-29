import React, { forwardRef } from "react";
import { useTranslation } from "react-i18next";

export const FORM_INPUT_BASE_CLASS =
  "w-full h-10 px-3 text-sm bg-white text-slate-800 border rounded outline-none placeholder:text-slate-400 transition-colors focus:ring-2";

export const getFormInputClass = (hasError = false, extraClass = "") =>
  `${FORM_INPUT_BASE_CLASS} ${
    hasError
      ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
      : "border-slate-300 hover:border-slate-400 focus:border-[#870d4c] focus:ring-[#870d4c]/20"
  }${extraClass ? ` ${extraClass}` : ""}`;

const FormField = forwardRef(
  (
    {
      label,
      error,
      required = false,
      children,
      className = "",
      labelClassName = "",
      inputClassName = "",
      id,
      type = "text",
      ...inputProps
    },
    ref
  ) => {
    const { t } = useTranslation();

    const rawErrorMessage =
      typeof error === "string" ? error : error?.message || "";
    const errorText = rawErrorMessage ? t(rawErrorMessage) : "";

    return (
      <div className={className}>
        {label && (
          <label
            htmlFor={id}
            className={`block text-xs font-semibold text-slate-700 mb-0.5${
              labelClassName ? ` ${labelClassName}` : ""
            }`}
          >
            {label}
            {required && <span className="text-red-500 ml-0.5">*</span>}
          </label>
        )}

        {children ?? (
          <input
            ref={ref}
            id={id}
            type={type}
            aria-invalid={!!error}
            className={getFormInputClass(!!error, inputClassName)}
            {...inputProps}
          />
        )}

        {errorText && (
          <p className="text-xs text-red-500 mt-1">{errorText}</p>
        )}
      </div>
    );
  }
);

FormField.displayName = "FormField";

export default FormField;
