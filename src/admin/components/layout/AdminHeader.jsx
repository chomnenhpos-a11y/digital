import React, { useEffect, useRef, useState } from 'react'
import { FaHome } from "react-icons/fa";
import { MoreVertical, QrCode, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next';
import NotificationDropdown from '@/admin/features/Notification/components/NotificationDropdown';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import ThemeToggle from '@/components/ThemeToggle';
import { useTheme } from '@/context/ThemeContext';
import ViewModeSelector from '@/client/components/common/ViewModeSelector';

const ADMIN_VIEW_MODE_STORAGE_KEY = "admin-view-mode";
const ADMIN_VIEW_MODE_EVENT = "admin-view-mode-change";

function isMobileDeviceScreen() {
  if (typeof window === "undefined") return false;
  return Math.min(window.screen.width, window.screen.height) < 768;
}

export default function AdminHeader({ requestedViewMode, hideOnMobile = false }) {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const [showViewportSwitch, setShowViewportSwitch] = useState(isMobileDeviceScreen);
  const [isMobileOptionsOpen, setIsMobileOptionsOpen] = useState(false);
  const mobileOptionsRef = useRef(null);

  useEffect(() => {
    const syncScreenMode = () => setShowViewportSwitch(isMobileDeviceScreen());

    window.addEventListener("resize", syncScreenMode);
    window.addEventListener("orientationchange", syncScreenMode);
    return () => {
      window.removeEventListener("resize", syncScreenMode);
      window.removeEventListener("orientationchange", syncScreenMode);
    };
  }, []);

  useEffect(() => {
    if (!isMobileOptionsOpen) return;

    const handleClickOutside = (event) => {
      if (mobileOptionsRef.current && !mobileOptionsRef.current.contains(event.target)) {
        setIsMobileOptionsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsMobileOptionsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileOptionsOpen]);

  const viewportSwitch = showViewportSwitch ? (
    <ViewModeSelector
      storageKey={ADMIN_VIEW_MODE_STORAGE_KEY}
      eventName={ADMIN_VIEW_MODE_EVENT}
      desktopWidth={1180}
      variant="toggle"
    />
  ) : null;

  return (
    <header className={`h-16 bg-white border-b border-slate-200 items-center justify-between px-4 shadow-xl shrink-0 ${hideOnMobile ? "hidden lg:flex" : "flex"}`}>

      {/* Left — Home & QR */}
      <div className="flex items-center gap-2 text-slate-600 text-xl">
        <Link
          to="/admin"
          className="text-slate-600 px-2 py-1.5 border-[2px] hover:bg-[#870d4c]/20 rounded hover:text-[#9d1159] transition-colors"
        >
          <FaHome size={18} />
        </Link>
        <Link
          to="qr-code"
          className="px-2 py-1.5 border-[2px] hover:bg-[#870d4c]/20 rounded hover:text-[#9d1159] transition-colors"
        >
          <QrCode size={18} className="text-slate-600 hover:text-[#9d1159]" />
        </Link>
      </div>

      {/* Right — actions */}
      <div className="flex items-center gap-2 text-slate-600 text-xl">
        {/* Desktop / Tablet inline controls */}
        <div className="hidden md:flex items-center gap-2">
          {viewportSwitch}
          <LanguageSwitcher />
          <ThemeToggle />
        </div>

        {/* Notifications Dropdown Component */}
        <NotificationDropdown size={20} className="text-slate-600 hover:text-[#9d1159]" />

        {/* Mobile Options Menu (Language, Theme, Display Mode) */}
        <div className="relative md:hidden" ref={mobileOptionsRef}>
          <button
            type="button"
            onClick={() => setIsMobileOptionsOpen((prev) => !prev)}
            aria-label={t('navigation.settings')}
            aria-expanded={isMobileOptionsOpen}
            aria-haspopup="menu"
            className={`inline-flex items-center justify-center w-9 h-9 rounded border transition-all duration-200 cursor-pointer shrink-0 ${
              isMobileOptionsOpen
                ? "border-[#870d4c] bg-[#870d4c]/10 text-[#9d1159] dark:border-[#5092D5] dark:bg-[#193554] dark:text-[#7db9f5]"
                : "border-slate-200 bg-white text-slate-600 hover:bg-[#870d4c]/10 hover:text-[#9d1159] dark:border-[#3A6899] dark:text-slate-200"
            }`}
          >
            {isMobileOptionsOpen ? <X size={18} /> : <MoreVertical size={18} />}
          </button>

          <div
            role="menu"
            aria-hidden={!isMobileOptionsOpen}
            className={`absolute right-0 top-full mt-2 w-64 rounded border border-slate-200 dark:border-[#3A6899] bg-white shadow-2xl z-50 p-3 space-y-2.5 origin-top-right transition-all duration-200 ease-out ${
              isMobileOptionsOpen
                ? "opacity-100 scale-100 translate-y-0 visible pointer-events-auto"
                : "opacity-0 scale-95 -translate-y-1.5 invisible pointer-events-none"
            }`}
          >
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1 pb-1.5 border-b border-slate-100 dark:border-[#224368]">
              {t('navigation.settings')}
            </div>

            {/* Language */}
            <div className="flex items-center justify-between gap-3 px-1 py-1">
              <span className="text-sm font-medium text-slate-700 leading-khmer">
                {t('language.label')}
              </span>
              <LanguageSwitcher className="scale-90 origin-right" />
            </div>

            {/* Dark / Light Mode */}
            <div className="flex items-center justify-between gap-3 px-1 py-1 border-t border-slate-100 dark:border-[#224368] pt-2.5">
              <span className="text-sm font-medium text-slate-700 leading-khmer">
                {isDark ? t('common.darkMode') : t('common.lightMode')}
              </span>
              <ThemeToggle className="w-8 h-8" />
            </div>

            {/* Mobile / Desktop View Switch */}
            {showViewportSwitch && (
              <div className="flex items-center justify-between gap-3 px-1 py-1 border-t border-slate-100 dark:border-[#224368] pt-2.5">
                <span className="text-sm font-medium text-slate-700 leading-khmer">
                  {t('viewMode.displayMode')}
                </span>
                {viewportSwitch}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
