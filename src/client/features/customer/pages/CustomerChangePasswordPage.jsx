import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import CustomerAuthShell from '../components/CustomerAuthShell';
import { useCustomerAuth } from '../../../../context/CustomerAuthContext';
import { extractCustomerErrorMessage } from '../../../../services/customerAuthService';
import { buildCustomerAuthPath } from '../utils/customerNavigation';

export default function CustomerChangePasswordPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { isLoading, isAuthenticated, changePassword } = useCustomerAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (isLoading) {
    return (
      <CustomerAuthShell title={t('customerAuth.changePassword', 'Change Password')}>
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      </CustomerAuthShell>
    );
  }

  if (!isAuthenticated && !successMsg) {
    return (
      <Navigate
        to={buildCustomerAuthPath('/customer/login', { returnTo: location.pathname })}
        replace
      />
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;

    if (!currentPassword) {
      setErrorMsg(t('customerAuth.currentPasswordRequired', 'Current password is required.'));
      return;
    }
    if (newPassword.length < 10 || newPassword.length > 128) {
      setErrorMsg(
        t('customerAuth.passwordLengthRule', 'Password must be between 10 and 128 characters.')
      );
      return;
    }
    if (
      !/[a-z]/.test(newPassword) ||
      !/[A-Z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword) ||
      !/[^A-Za-z0-9\s]/.test(newPassword)
    ) {
      setErrorMsg(
        t(
          'customerAuth.passwordHint',
          'At least 10 characters with uppercase, lowercase, number, and symbol.'
        )
      );
      return;
    }
    if (newPassword === currentPassword) {
      setErrorMsg(
        t(
          'customerAuth.passwordMustDiffer',
          'New password must be different from your current password.'
        )
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(t('customerAuth.passwordMismatch', 'Passwords do not match.'));
      return;
    }

    setErrorMsg('');
    setIsSaving(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMsg(
        t(
          'customerAuth.passwordChangedSuccess',
          'Password changed successfully. Please sign in again.'
        )
      );
      setTimeout(() => {
        navigate('/customer/login', { replace: true });
      }, 1000);
    } catch (err) {
      setErrorMsg(
        extractCustomerErrorMessage(
          err,
          t('customerAuth.changePasswordFailed', 'Failed to change password.')
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <CustomerAuthShell
      title={t('customerAuth.changePassword', 'Change Password')}
      subtitle={t(
        'customerAuth.changePasswordSubtitle',
        'For security, changing your password signs out active sessions.'
      )}
    >
      <div className="max-w-md bg-white dark:bg-[#0C1D31] border border-slate-200 dark:border-[#23456b] rounded-lg shadow-sm p-6">
        {errorMsg && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-800 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2 rounded border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="current-password"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
            >
              {t('customerAuth.currentPassword', 'Current Password')} *
            </label>
            <input
              id="current-password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-10 px-3 rounded border border-slate-300 dark:border-[#3A6899] bg-white dark:bg-[#071526] text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="new-password"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
            >
              {t('customerAuth.newPassword', 'New Password')} *
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={showPasswords ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-10 pl-3 pr-10 rounded border border-slate-300 dark:border-[#3A6899] bg-white dark:bg-[#071526] text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20"
              />
              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                aria-label={showPasswords ? t('common.hide', 'Hide') : t('common.show', 'Show')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {t(
                'customerAuth.passwordHint',
                'At least 10 characters with uppercase, lowercase, number, and symbol.'
              )}
            </p>
          </div>

          <div>
            <label
              htmlFor="confirm-new-password"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
            >
              {t('customerAuth.confirmPassword', 'Confirm New Password')} *
            </label>
            <input
              id="confirm-new-password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-10 px-3 rounded border border-slate-300 dark:border-[#3A6899] bg-white dark:bg-[#071526] text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded bg-red-800 hover:bg-red-900 dark:bg-[#5092D5] dark:hover:bg-[#3f7ec0] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <KeyRound className="w-4 h-4" />
            )}
            <span>{t('customerAuth.updatePassword', 'Update Password')}</span>
          </button>
        </form>
      </div>
    </CustomerAuthShell>
  );
}
