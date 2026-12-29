import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  User,
  Users,
  LogIn,
  UserPlus,
  LogOut,
  Loader2,
  RefreshCw,
  Globe,
  Sun,
  Moon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Swal from '../../../lib/alert';
import { useCustomerAuth } from '../../../context/CustomerAuthContext';
import { useTheme } from '../../../context/ThemeContext';
import LanguageSwitcher from '../../../components/LanguageSwitcher';
import ThemeToggle from '../../../components/ThemeToggle';
import { buildCustomerAuthPath, getLastShopPath } from '../../features/customer/utils/customerNavigation';

export default function CustomerAccountMenu({ compact = false, onActionComplete, children }) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const {
    customer,
    isLoading,
    isAuthenticated,
    isUnavailable,
    logout,
    restoreSession,
  } = useCustomerAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const menuRef = useRef(null);

  const currentReturnTo = `${location.pathname}${location.search}`;
  const loginPath = buildCustomerAuthPath('/customer/login', { returnTo: currentReturnTo });
  const registerPath = buildCustomerAuthPath('/customer/register', { returnTo: currentReturnTo });

  const displayInitial = (customer?.name || customer?.email || 'C').trim().charAt(0).toUpperCase();
  const apiBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';
  const rawProfileImg = customer?.profile;
  const profileImgUrl = rawProfileImg
    ? /^https?:\/\//i.test(rawProfileImg)
      ? rawProfileImg
      : `${apiBaseUrl}${rawProfileImg.startsWith('/') ? '' : '/'}${rawProfileImg}`
    : '';

  useEffect(() => {
    setAvatarError(false);
  }, [rawProfileImg]);

  const renderAvatar = (sizeClass = 'w-6 h-6 text-xs rounded', withBorder = true) => {
    if (profileImgUrl && !avatarError) {
      return (
        <img
          src={profileImgUrl}
          alt={customer?.name || 'Customer'}
          onError={() => setAvatarError(true)}
          className={`${sizeClass} object-cover shrink-0 ${withBorder ? 'border border-slate-200 dark:border-[#3A6899]' : ''}`}
        />
      );
    }
    return (
      <span
        className={`${sizeClass} bg-red-800 dark:bg-[#5092D5] text-white font-bold flex items-center justify-center shrink-0`}
      >
        {displayInitial}
      </span>
    );
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setIsOpen(false);
    try {
      const result = await logout();
      if (onActionComplete) onActionComplete();
      if (result?.serverLogoutFailed) {
        await Swal.fire({
          icon: 'warning',
          title: t('customerAuth.logoutPartialTitle', 'Signed out locally'),
          text: t(
            'customerAuth.logoutPartialMessage',
            'Your local session was cleared, but we could not confirm server logout. Your server session may still be active.'
          ),
          confirmButtonColor: '#7f1d1d',
        });
      }
      if (location.pathname.startsWith('/customer/')) {
        navigate(getLastShopPath() || '/customer/login');
      }
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (compact) {
    if (isLoading) {
      return (
        <div className="space-y-2.5">
          {children}
          <div className="flex items-center gap-2 px-1 py-1.5 text-xs text-slate-500 border-t border-slate-100 dark:border-[#23456b] pt-2.5">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t('common.loading', 'Loading...')}</span>
          </div>
        </div>
      );
    }

    if (!isAuthenticated) {
      return (
        <div className="space-y-2.5">
          {children}
          <div className="space-y-1.5 border-t border-slate-100 dark:border-[#23456b] pt-2.5">
            {isUnavailable && (
              <button
                type="button"
                onClick={() => restoreSession()}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('customerAuth.sessionUnavailableRetry', 'Retry session check')}</span>
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Link
                to={loginPath}
                onClick={() => onActionComplete?.()}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded border border-red-800 text-red-800 dark:border-[#5092D5] dark:text-[#7db9f5] text-xs font-semibold hover:bg-red-50 dark:hover:bg-[#193554] transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t('customerAuth.login', 'Login')}</span>
              </Link>
              <Link
                to={registerPath}
                onClick={() => onActionComplete?.()}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded bg-red-800 dark:bg-[#5092D5] text-white text-xs font-semibold hover:bg-red-900 transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{t('customerAuth.register', 'Register')}</span>
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 px-1 py-1">
            {renderAvatar('w-8 h-8 text-xs rounded-md')}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                {customer?.name || customer?.email}
              </p>
              {customer?.name && customer?.email && (
                <p className="text-[11px] text-slate-400 truncate">{customer.email}</p>
              )}
            </div>
          </div>
          <Link
            to="/customer/profile"
            onClick={() => onActionComplete?.()}
            className="flex items-center gap-2 px-1.5 py-1.5 rounded text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#193554] transition-colors"
          >
            <User className="w-4 h-4 text-slate-400" />
            <span>{t('customerAuth.myProfile', 'My Profile')}</span>
          </Link>
        </div>

        {children && (
          <div className="border-t border-slate-100 dark:border-[#23456b] pt-2.5 space-y-2.5">
            {children}
          </div>
        )}

        <div className="border-t border-slate-100 dark:border-[#23456b] pt-2">
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full flex items-center gap-2 px-1.5 py-1.5 rounded text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('customerAuth.logout', 'Logout')}</span>
          </button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div
        className="h-10 px-3 rounded border border-slate-200 dark:border-[#3A6899] bg-slate-50 flex items-center justify-center"
        aria-label={t('common.loading', 'Loading...')}
      >
        <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-1.5">
        {isUnavailable && (
          <button
            type="button"
            onClick={() => restoreSession()}
            title={t('customerAuth.sessionUnavailableRetry', 'Retry session check')}
            className="h-10 w-10 rounded border border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}
        <Link
          to={loginPath}
          aria-label={t('customerAuth.login', 'Login')}
          title={t('customerAuth.login', 'Login')}
          className="h-10 w-10 rounded bg-red-800 hover:bg-red-900 dark:bg-[#5092D5] dark:hover:bg-[#3f7ec0] text-white flex items-center justify-center transition-colors shrink-0"
        >
          <Users className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={customer?.name || customer?.email || t('customerAuth.myProfile', 'My Profile')}
        title={customer?.name || customer?.email || t('customerAuth.myProfile', 'My Profile')}
        className="h-10 w-10 rounded border border-slate-200 dark:border-[#3A6899] bg-white hover:border-red-700 dark:hover:border-[#5092D5] flex items-center justify-center overflow-hidden transition-colors cursor-pointer shrink-0"
      >
        {renderAvatar('w-full h-full text-sm', false)}
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-64 rounded border border-slate-200 dark:border-[#3A6899] bg-white shadow-2xl z-50 py-1.5"
        >
          <div className="px-3 py-2.5 border-b border-slate-100 dark:border-[#23456b] flex items-center gap-2.5">
            {renderAvatar('w-9 h-9 text-sm rounded-lg')}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                {customer?.name}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{customer?.email}</p>
            </div>
          </div>

          <Link
            role="menuitem"
            to="/customer/profile"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#193554] transition-colors"
          >
            <User className="w-4 h-4 text-slate-400" />
            <span>{t('customerAuth.myProfile', 'My Profile')}</span>
          </Link>

          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <span className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 leading-khmer">
              <Globe className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{t('language.label', 'Language')}</span>
            </span>
            <LanguageSwitcher className="scale-90 origin-right" />
          </div>

          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <span className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 leading-khmer">
              {isDark ? (
                <Moon className="w-4 h-4 text-slate-400 shrink-0" />
              ) : (
                <Sun className="w-4 h-4 text-slate-400 shrink-0" />
              )}
              <span>
                {isDark ? t('common.darkMode', 'Dark Mode') : t('common.lightMode', 'Light Mode')}
              </span>
            </span>
            <ThemeToggle className="w-8 h-8 border-slate-200 dark:border-[#3A6899]" />
          </div>

          <div className="my-1 border-t border-slate-100 dark:border-[#23456b]" />

          <button
            role="menuitem"
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('customerAuth.logout', 'Logout')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
