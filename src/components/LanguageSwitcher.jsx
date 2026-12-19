import React from "react";
import { useTranslation } from "react-i18next";

const CambodiaFlag = () => (
  <svg
    viewBox="0 0 60 30"
    className="w-full h-full block"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    {/* Top & Bottom Blue Stripes */}
    <rect width="60" height="30" fill="#032EA1" />
    {/* Center Red Stripe */}
    <rect y="7.5" width="60" height="15" fill="#E00025" />
    {/* Angkor Wat Silhouette (positioned left of the right knob) */}
    <g fill="#FFFFFF" transform="translate(8, 9.2) scale(0.42)">
      {/* Base steps */}
      <rect x="0" y="25" width="40" height="3" rx="0.5" />
      <rect x="3" y="21.5" width="34" height="2.8" rx="0.5" />
      <rect x="6" y="18" width="28" height="2.8" rx="0.5" />
      {/* Main temple body */}
      <rect x="9" y="12" width="22" height="6" />
      {/* Left tower */}
      <path d="M10 12 L12.5 5 L15 12 Z" />
      {/* Center tallest tower */}
      <path d="M16.5 12 L20 1.5 L23.5 12 Z" />
      {/* Right tower */}
      <path d="M25 12 L27.5 5 L30 12 Z" />
      {/* Inner door cutouts */}
      <rect x="18.6" y="14.5" width="2.8" height="3.5" fill="#E00025" />
      <rect x="12" y="15.2" width="2" height="2.8" fill="#E00025" />
      <rect x="26" y="15.2" width="2" height="2.8" fill="#E00025" />
    </g>
  </svg>
);

const UkFlag = () => (
  <svg
    viewBox="0 0 60 30"
    className="w-full h-full block"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <rect width="60" height="30" fill="#012169" />
    <path d="M0 0 L60 30 M60 0 L0 30" stroke="#FFFFFF" strokeWidth="6" />
    <path d="M0 0 L60 30 M60 0 L0 30" stroke="#C8102E" strokeWidth="2.4" />
    <path d="M30 0 V30 M0 15 H60" stroke="#FFFFFF" strokeWidth="10" />
    <path d="M30 0 V30 M0 15 H60" stroke="#C8102E" strokeWidth="6" />
  </svg>
);

const LanguageSwitcher = ({ className = "" }) => {
  const { i18n } = useTranslation();

  const currentLang = i18n.language?.split("-")[0] || "en";
  const isKhmer = currentLang === "km";

  const handleToggle = () => {
    const nextLanguage = isKhmer ? "en" : "km";
    i18n.changeLanguage(nextLanguage);
    localStorage.setItem("language", nextLanguage);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isKhmer}
      onClick={handleToggle}
      className={`inline-flex items-center gap-2 select-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9d1159]/30 rounded-full px-1 py-0.5 ${className}`}
      aria-label={`Switch language to ${isKhmer ? "English" : "Khmer"}`}
      title={`Switch to ${isKhmer ? "English" : "Khmer"}`}
    >
      <span
        className={`text-xs font-bold tracking-wide transition-colors duration-200 ${
          !isKhmer ? "text-slate-800" : "text-slate-300"
        }`}
      >
        EN
      </span>

      <span className="relative inline-flex items-center w-[56px] h-[30px] rounded-full border-2 border-white ring-1 ring-slate-200/80 shadow-[0_2px_8px_rgba(15,23,42,0.16)] overflow-hidden shrink-0 transition-all duration-300">
        {/* Flag Background */}
        <span className="absolute inset-0">
          {isKhmer ? <CambodiaFlag /> : <UkFlag />}
        </span>

        {/* Sliding White Knob */}
        <span
          className={`relative z-10 w-[20px] h-[20px] rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.3)] transition-transform duration-300 ease-in-out ${
            isKhmer ? "translate-x-[29px]" : "translate-x-[3px]"
          }`}
        />
      </span>

      <span
        className={`text-xs font-bold tracking-wide transition-colors duration-200 ${
          isKhmer ? "text-slate-800" : "text-slate-300"
        }`}
      >
        KH
      </span>
    </button>
  );
};

export default LanguageSwitcher;
