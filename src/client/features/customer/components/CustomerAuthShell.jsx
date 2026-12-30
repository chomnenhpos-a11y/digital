import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ShoppingBag,
  User,
  KeyRound,
  Menu,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../../../../components/LanguageSwitcher';
import ThemeToggle from '../../../../components/ThemeToggle';
import { useCustomerAuth } from '../../../../context/CustomerAuthContext';
import { getLastShopPath, isSpecificShopPath } from '../utils/customerNavigation';

export default function CustomerAuthShell({
  title,
  subtitle,
  backTo = null,
  maxWidthClass = 'max-w-4xl',
  children,
}) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { customer, isAuthenticated } = useCustomerAuth();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const lastShopPath = getLastShopPath();
  const unauthBackTarget =
    (backTo && isSpecificShopPath(backTo) ? backTo : null) || lastShopPath;

  const handleBack = () => {
    if (unauthBackTarget) {
      navigate(unauthBackTarget);
    }
  };

  const handleBackToShop = () => {
    if (lastShopPath) {
      navigate(lastShopPath);
    }
  };

  // Unauthenticated pages (Login / Register): clean minimal centered layout
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#071526] text-slate-800 dark:text-slate-100 flex flex-col">
        <header className="sticky top-0 z-30 bg-white dark:bg-[#0C1D31] border-b border-slate-200 dark:border-[#23456b]">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            {unauthBackTarget ? (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 dark:border-[#3A6899] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#193554] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t('customerAuth.backToShop', 'Back to Shop')}</span>
              </button>
            ) : (
              <div />
            )}
            <div className="flex items-center gap-2">
              <LanguageSwitcher className="scale-90" />
              <ThemeToggle className="w-9 h-9 border-slate-200 dark:border-[#3A6899]" />
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 sm:py-10">
          {(title || subtitle) && (
            <div className="mb-6 text-center">
              {title && (
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>
              )}
            </div>
          )}
          {children}
        </main>
      </div>
    );
  }

  const navItems = [
    {
      to: '/customer/profile',
      label: t('customerAuth.myProfile', 'My Profile'),
      icon: User,
      isActive: location.pathname === '/customer/profile',
    },
    {
      to: '/customer/orders',
      label: t('customerAuth.myOrders', 'My Orders'),
      icon: ShoppingBag,
      isActive: location.pathname.startsWith('/customer/orders'),
    },
    {
      to: '/customer/change-password',
      label: t('customerAuth.changePassword', 'Change Password'),
      icon: KeyRound,
      isActive: location.pathname === '/customer/change-password',
    },
  ];

  const displayInitial = (customer?.name || customer?.email || 'C')
    .trim()
    .charAt(0)
    .toUpperCase();

  const apiBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';
  const rawProfileImg = customer?.profile;
  const profileImgUrl = rawProfileImg
    ? /^https?:\/\//i.test(rawProfileImg)
      ? rawProfileImg
      : `${apiBaseUrl}${rawProfileImg.startsWith('/') ? '' : '/'}${rawProfileImg}`
    : '';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0C1D31] border-r border-slate-200 dark:border-[#23456b]">
      {/* Customer Identity Header */}
      <div className="p-5 border-b border-slate-200 dark:border-[#23456b]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            {profileImgUrl && !avatarError ? (
              <img
                src={profileImgUrl}
                alt={customer?.name || 'Customer'}
                onError={() => setAvatarError(true)}
                className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-[#3A6899] shrink-0 shadow-xs"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-red-800 dark:bg-[#5092D5] text-white font-bold text-base flex items-center justify-center shrink-0 shadow-xs">
                {displayInitial}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {customer?.name || t('customerAuth.myProfile', 'Customer')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {customer?.email || ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
            aria-label={t('common.close', 'Close')}
            className="lg:hidden p-1.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-[#193554] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Customer account navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                item.isActive
                  ? 'bg-red-800 text-white dark:bg-[#5092D5] dark:text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#193554]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Controls: Language, Theme, Back */}
      <div className="p-3 border-t border-slate-200 dark:border-[#23456b] space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-2 py-1">
          <LanguageSwitcher className="scale-90 origin-left" />
          <ThemeToggle className="w-9 h-9 border-slate-200 dark:border-[#3A6899]" />
        </div>

        {lastShopPath && (
          <button
            type="button"
            onClick={() => {
              setIsMobileSidebarOpen(false);
              handleBackToShop();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold text-white bg-red-500/50 dark:text-slate-300 hover:bg-red-800 dark:bg-[#193454e6] dark:hover:bg-[#193554] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{t('customerAuth.backToShop', 'Back to Shop')}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#071526] text-slate-800 dark:text-slate-100 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Right Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Trigger Bar (only on < lg screens) */}
        <div className="lg:hidden sticky top-0 z-30 bg-white dark:bg-[#0C1D31] border-b border-slate-200 dark:border-[#23456b] px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            aria-label="Open menu"
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded border border-slate-200 dark:border-[#3A6899] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#193554] cursor-pointer"
          >
            <Menu className="w-4 h-4" />
            <span className="text-xs font-semibold">{title || t('customerAuth.myProfile', 'Account')}</span>
          </button>

          <div className="flex items-center gap-2">
            <LanguageSwitcher className="scale-90" />
            <ThemeToggle className="w-8 h-8 border-slate-200 dark:border-[#3A6899]" />
          </div>
        </div>

        <main className={`flex-1 w-full ${maxWidthClass} px-4 sm:px-8 lg:px-10 py-6 sm:py-10`}>
          {(title || subtitle) && (
            <div className="mb-6">
              {title && (
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>
              )}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
