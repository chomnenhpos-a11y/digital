import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Loader2,
  Save,
  CheckCircle2,
  AlertCircle,
  Mail,
  User,
  Phone,
  MapPin,
  Lock,
  Calendar,
  Camera,
  Trash2,
  LogOut,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Swal from '../../../../lib/alert';
import CustomerAuthShell from '../components/CustomerAuthShell';
import { useCustomerAuth } from '../../../../context/CustomerAuthContext';
import {
  useCustomerProfileQuery,
  useUpdateCustomerProfileMutation,
} from '../../../../queries/customer/useCustomerProfileQueries';
import { extractCustomerErrorMessage } from '../../../../services/customerAuthService';
import { buildCustomerAuthPath, getLastShopPath } from '../utils/customerNavigation';

export default function CustomerProfilePage() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { customer: authCustomer, isLoading: isAuthLoading, isAuthenticated, logout } = useCustomerAuth();
  const { data: profileData, isLoading: isProfileLoading } = useCustomerProfileQuery();
  const updateProfileMutation = useUpdateCustomerProfileMutation();

  const customer = profileData || authCustomer;
  const isLoading = isAuthLoading || (isAuthenticated && isProfileLoading && !customer);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [profilePath, setProfilePath] = useState(null);
  const [pendingFile, setPendingFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [avatarError, setAvatarError] = useState(false);
  const fileInputRef = useRef(null);

  const isSaving = updateProfileMutation.isPending;

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      const result = await logout();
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
      navigate(getLastShopPath() || '/customer/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  useEffect(() => {
    if (customer) {
      setName(customer.name || '');
      setPhone(customer.phone || '');
      setAddress(customer.address || '');
      setProfilePath(customer.profile || null);
      setPendingFile(null);
      setPreviewUrl('');
      setAvatarError(false);
    }
  }, [customer]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg(t('customerAuth.invalidImageType', 'Please select a valid image file.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg(t('customerAuth.imageTooLarge', 'Image must be smaller than 5MB.'));
      return;
    }
    setErrorMsg('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPendingFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setAvatarError(false);
  };

  const handleRemovePhoto = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPendingFile(null);
    setPreviewUrl('');
    setProfilePath(null);
    setAvatarError(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (isLoading) {
    return (
      <CustomerAuthShell title={t('customerAuth.myProfile', 'My Profile')}>
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      </CustomerAuthShell>
    );
  }

  if (!isAuthenticated) {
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

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setErrorMsg(t('customerAuth.invalidName', 'Name must be between 2 and 100 characters.'));
      return;
    }
    if (
      trimmedPhone.length < 6 ||
      trimmedPhone.length > 20 ||
      !/^[0-9+\-\s()]+$/.test(trimmedPhone)
    ) {
      setErrorMsg(t('customerAuth.invalidPhone', 'Please enter a valid phone number.'));
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    try {
      await updateProfileMutation.mutateAsync({
        name: trimmedName,
        phone: trimmedPhone,
        address: trimmedAddress,
        ...(pendingFile ? { profileFile: pendingFile } : { profile: profilePath }),
      });
      setPendingFile(null);
      setSuccessMsg(t('customerAuth.profileUpdated', 'Profile updated successfully.'));
    } catch (err) {
      setErrorMsg(
        extractCustomerErrorMessage(
          err,
          t('customerAuth.profileUpdateFailed', 'Failed to update profile.')
        )
      );
    }
  };

  const displayInitial = (customer?.name || customer?.email || 'C')
    .trim()
    .charAt(0)
    .toUpperCase();

  const apiBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';
  const rawProfileImg = profilePath;
  const resolvedStoredImgUrl = rawProfileImg
    ? /^https?:\/\//i.test(rawProfileImg)
      ? rawProfileImg
      : `${apiBaseUrl}${rawProfileImg.startsWith('/') ? '' : '/'}${rawProfileImg}`
    : '';
  const profileImgUrl = previewUrl || resolvedStoredImgUrl;

  const formattedCreatedAt = customer?.createdAt
    ? new Date(customer.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;

  return (
    <CustomerAuthShell
      title={t('customerAuth.myProfile', 'My Profile')}
      subtitle={t(
        'customerAuth.profileSubtitle',
        'Manage your default contact and delivery information.'
      )}
    >
      <div className="max-w-2xl space-y-5">
        {/* Profile Summary Card */}
        <div className="bg-white dark:bg-[#0C1D31] border border-slate-200 dark:border-[#23456b] rounded-xl shadow-xs p-5 flex flex-wrap items-center gap-4">
          <div className="relative shrink-0">
            {profileImgUrl && !avatarError ? (
              <img
                src={profileImgUrl}
                alt={customer?.name || 'Customer'}
                onError={() => setAvatarError(true)}
                className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-[#3A6899] shadow-xs"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-red-800 dark:bg-[#5092D5] text-white font-bold text-xl flex items-center justify-center shadow-xs">
                {displayInitial}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSaving}
              title={t('customerAuth.changePhoto', 'Change Photo')}
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-white dark:bg-[#193554] border border-slate-200 dark:border-[#3A6899] text-slate-700 dark:text-slate-100 flex items-center justify-center shadow-sm hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
              {customer?.name || '—'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {customer?.email || '—'}
            </p>
            {formattedCreatedAt && (
              <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-400 mt-1.5">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {t('customerAuth.memberSince', 'Member since')} {formattedCreatedAt}
                </span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#3A6899] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#193554] cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{t('customerAuth.changePhoto', 'Change Photo')}</span>
            </button>
            {(profileImgUrl || profilePath) && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                disabled={isSaving}
                title={t('customerAuth.removePhoto', 'Remove Photo')}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-[#3A6899] text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Editable Form Card */}
        <div className="bg-white dark:bg-[#0C1D31] border border-slate-200 dark:border-[#23456b] rounded-xl shadow-xs p-6">
          {errorMsg && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-800 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Read-only Email */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span>{t('customerAuth.email', 'Email')}</span>
                <Lock className="w-3 h-3 ml-auto text-slate-400" />
              </label>
              <input
                type="email"
                value={customer?.email || ''}
                disabled
                className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-[#23456b] bg-slate-100 dark:bg-[#091728] text-sm text-slate-500 cursor-not-allowed"
              />
            </div>

            {/* Name & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t('customerAuth.fullName', 'Full Name')} *</span>
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-300 dark:border-[#3A6899] bg-white dark:bg-[#071526] text-sm outline-none focus:border-red-700 dark:focus:border-[#5092D5] focus:ring-2 focus:ring-red-700/20 dark:focus:ring-[#5092D5]/20 transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t('customerAuth.phone', 'Phone Number')} *</span>
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-300 dark:border-[#3A6899] bg-white dark:bg-[#071526] text-sm outline-none focus:border-red-700 dark:focus:border-[#5092D5] focus:ring-2 focus:ring-red-700/20 dark:focus:ring-[#5092D5]/20 transition-colors"
                />
              </div>
            </div>

            {/* Default Delivery Address */}
            <div>
              <label
                htmlFor="profile-address"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{t('customerAuth.address', 'Default Delivery Address')}</span>
              </label>
              <textarea
                id="profile-address"
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-[#3A6899] bg-white dark:bg-[#071526] text-sm outline-none focus:border-red-700 dark:focus:border-[#5092D5] focus:ring-2 focus:ring-red-700/20 dark:focus:ring-[#5092D5]/20 resize-y transition-colors"
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 dark:border-[#23456b]">
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut || isSaving}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {isLoggingOut ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogOut className="w-4 h-4" />
                )}
                <span>{t('customerAuth.logout', 'Logout')}</span>
              </button>

              <button
                type="submit"
                disabled={isSaving || isLoggingOut}
                className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-red-800 hover:bg-red-900 dark:bg-[#5092D5] dark:hover:bg-[#3f7ec0] text-white text-sm font-semibold shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{t('common.saveChanges', 'Save Changes')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </CustomerAuthShell>
  );
}
