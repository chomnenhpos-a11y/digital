import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/context/ThemeContext";

export default function ThemeToggle({ className = "" }) {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useTranslation();

  const label = isDark
    ? t("common.switchToLight", "Switch to Light Mode")
    : t("common.switchToDark", "Switch to Dark Mode");

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center w-9 h-9 rounded border border-slate-200 bg-white text-slate-600 hover:bg-[#870d4c]/10 hover:text-[#9d1159] hover:border-[#870d4c]/30 transition-colors cursor-pointer shrink-0 ${className}`}
    >
      {isDark ? (
        <Sun size={18} className="text-amber-400" aria-hidden="true" />
      ) : (
        <Moon size={18} aria-hidden="true" />
      )}
    </button>
  );
}
