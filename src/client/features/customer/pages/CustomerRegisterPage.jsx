import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  User,
  Mail,
  Lock,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ParticleBackground } from '@/global/feature/auth/components/ParticleBackground';
import { Swirling } from '@/components/swirling';
import LanguageToggle from '@/components/LanguageToggle';
import { useCustomerAuth } from '../../../../context/CustomerAuthContext';
import {
  extractCustomerErrorMessage,
  normalizeCustomerEmail,
} from '../../../../services/customerAuthService';
import {
  buildCustomerAuthPath,
  getLastShopPath,
  getSafeReturnPath,
  isSpecificShopPath,
} from '../utils/customerNavigation';

function validateStrongPasswordClient(password, t) {
  if (!password || password.length < 10 || password.length > 128) {
    return t(
      'customerAuth.passwordLengthRule',
      'Password must be between 10 and 128 characters.'
    );
  }
  if (!/[a-z]/.test(password)) {
    return t('customerAuth.passwordLowerRule', 'Password must include a lowercase letter.');
  }
  if (!/[A-Z]/.test(password)) {
    return t('customerAuth.passwordUpperRule', 'Password must include an uppercase letter.');
  }
  if (!/[0-9]/.test(password)) {
    return t('customerAuth.passwordDigitRule', 'Password must include a number.');
  }
  if (!/[^A-Za-z0-9\s]/.test(password)) {
    return t(
      'customerAuth.passwordSpecialRule',
      'Password must include a special character (e.g. !@#$%).'
    );
  }
  return '';
}

export default function CustomerRegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register, isAuthenticated } = useCustomerAuth();

  const rawReturnTo = searchParams.get('returnTo');
  const resumeCheckout = searchParams.get('resumeCheckout') === '1';
  const lastShopPath = getLastShopPath();
  const safeReturnTo = getSafeReturnPath(rawReturnTo, lastShopPath || '/customer/profile');
  const backTarget =
    (rawReturnTo && isSpecificShopPath(rawReturnTo) ? safeReturnTo : null) || lastShopPath;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [retryCountdown, setRetryCountdown] = useState(0);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(safeReturnTo, { replace: true });
    }
  }, [isAuthenticated, navigate, safeReturnTo]);

  useEffect(() => {
    if (retryCountdown <= 0) return undefined;
    const timer = setInterval(() => {
      setRetryCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [retryCountdown]);

  const loginLink = buildCustomerAuthPath('/customer/login', {
    returnTo: rawReturnTo || undefined,
    resumeCheckout,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || retryCountdown > 0) return;

    const nextErrors = {};
    const trimmedName = name.trim();
    const normalizedEmail = normalizeCustomerEmail(email);

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      nextErrors.name = t('customerAuth.invalidName', 'Name must be between 2 and 100 characters.');
    }
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)) {
      nextErrors.email = t('customerAuth.invalidEmail', 'Please enter a valid email address.');
    }
    const pwdError = validateStrongPasswordClient(password, t);
    if (pwdError) {
      nextErrors.password = pwdError;
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = t('customerAuth.passwordMismatch', 'Passwords do not match.');
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setFormError('');
    setIsSubmitting(true);
    try {
      await register({
        name: trimmedName,
        email: normalizedEmail,
        password,
      });
      setPassword('');
      setConfirmPassword('');
      setSuccessMessage(
        t('customerAuth.registerSuccess', 'Account created! Please sign in to continue.')
      );
      setTimeout(() => {
        navigate(loginLink, { replace: true });
      }, 900);
    } catch (err) {
      if (err?.response?.status === 429) {
        const waitSeconds = Number(err?.retryAfterSeconds) || 60;
        setRetryCountdown(waitSeconds);
        setFormError(
          t('customerAuth.rateLimited', {
            seconds: waitSeconds,
            defaultValue: `Too many attempts. Please wait ${waitSeconds} seconds and try again.`,
          })
        );
      } else {
        setFormError(
          extractCustomerErrorMessage(
            err,
            t('customerAuth.registerFailed', 'Could not create account.')
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#5f013b] relative overflow-hidden py-8 px-4">
      <ParticleBackground />
      <div className="w-full max-w-md relative z-10 animate-in fade-in zoom-in-95 duration-500">
        <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 overflow-hidden">
          {/* Header */}
          <div className="bg-white p-5 pb-2 text-center relative overflow-visible sm:overflow-hidden">
            {/* Top Navigation Controls */}
            <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-50">
              {backTarget ? (
                <Link
                  to={backTarget}
                  className="flex items-center justify-center w-8 h-8 bg-gray-50 border border-gray-200 rounded-full text-gray-500 hover:text-pink-950 hover:bg-gray-100 hover:scale-105 transition-all shadow-sm"
                  title={t('customerAuth.backToShop', 'Back to Shop')}
                >
                  <ArrowLeft size={16} />
                </Link>
              ) : (
                <div />
              )}
              <div className="[&_div.bg-white\/10]:!bg-gray-50 [&_div.bg-white\/10]:!border-gray-200 [&_div.text-white]:!text-gray-500 [&_div.bg-white]:!bg-white [&_div.bg-white]:!text-pink-950 [&_div.bg-white]:!shadow-sm">
                <LanguageToggle className="scale-90 origin-top-right" />
              </div>
            </div>

            <div className="w-14 h-14 bg-white rounded-xl mx-auto flex items-center justify-center border border-gray-100 shadow-sm mb-2 overflow-hidden transition-transform hover:scale-105 duration-300">
              <img
                src="/images/chomnenh.png"
                alt="Chomnenh Logo"
                className="rounded-xl object-contain w-full h-full drop-shadow-sm"
              />
            </div>

            <h2 className="text-xl font-black tracking-tight text-pink-950 mb-0.5">
              CHOMNENH <span className="text-[#eab308]">DIGITAL</span>
            </h2>

            <p className="text-gray-500 text-xs font-medium">
              {t('customerAuth.registerTitle', 'Create Customer Account')}
            </p>
          </div>

          {/* Form Section */}
          <div className="p-6 pt-4">
            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {/* Full Name */}
              <div>
                <label
                  htmlFor="customer-reg-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5"
                >
                  {t('customerAuth.fullName', 'Full Name')} *
                </label>
                <div className="relative group">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-pink-900 transition-colors">
                    <User size={16} />
                  </span>
                  <input
                    id="customer-reg-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('customerAuth.fullName', 'Full Name')}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-pink-900/20 focus:border-pink-900 outline-none transition-all text-sm text-pink-950 placeholder:text-gray-400"
                  />
                </div>
                {fieldErrors.name && (
                  <span className="text-xs text-red-500 mt-1 block font-medium">
                    {fieldErrors.name}
                  </span>
                )}
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="customer-reg-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5"
                >
                  {t('customerAuth.email', 'Email')} *
                </label>
                <div className="relative group">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-pink-900 transition-colors">
                    <Mail size={16} />
                  </span>
                  <input
                    id="customer-reg-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-pink-900/20 focus:border-pink-900 outline-none transition-all text-sm text-pink-950 placeholder:text-gray-400"
                  />
                </div>
                {fieldErrors.email && (
                  <span className="text-xs text-red-500 mt-1 block font-medium">
                    {fieldErrors.email}
                  </span>
                )}
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="customer-reg-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5"
                >
                  {t('customerAuth.password', 'Password')} *
                </label>
                <div className="relative group">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-pink-900 transition-colors">
                    <Lock size={16} />
                  </span>
                  <input
                    id="customer-reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-pink-900/20 focus:border-pink-900 outline-none transition-all text-sm text-pink-950 placeholder:text-gray-400 [&::-ms-reveal]:hidden [&::-webkit-credentials-auto-fill-button]:hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t('common.hide', 'Hide') : t('common.show', 'Show')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-pink-900 transition-colors p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p className="text-[11px] text-gray-400 mt-1">
                  {t(
                    'customerAuth.passwordHint',
                    'At least 10 characters with uppercase, lowercase, number, and symbol.'
                  )}
                </p>
                {fieldErrors.password && (
                  <span className="text-xs text-red-500 mt-1 block font-medium">
                    {fieldErrors.password}
                  </span>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="customer-reg-confirm"
                  className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5"
                >
                  {t('customerAuth.confirmPassword', 'Confirm Password')} *
                </label>
                <div className="relative group">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-pink-900 transition-colors">
                    <Lock size={16} />
                  </span>
                  <input
                    id="customer-reg-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-pink-900/20 focus:border-pink-900 outline-none transition-all text-sm text-pink-950 placeholder:text-gray-400 [&::-ms-reveal]:hidden [&::-webkit-credentials-auto-fill-button]:hidden"
                  />
                </div>
                {fieldErrors.confirmPassword && (
                  <span className="text-xs text-red-500 mt-1 block font-medium">
                    {fieldErrors.confirmPassword}
                  </span>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting || retryCountdown > 0}
                className="w-full mt-2 bg-[#88004d] hover:bg-[#66013f] text-white font-semibold py-3 rounded-xl shadow-md shadow-[#c026d3]/20 transition-all flex items-center justify-center gap-2 group disabled:opacity-70 disabled:cursor-not-allowed text-sm active:scale-[0.99] cursor-pointer"
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center">
                    <Swirling className="size-5 text-white animate-spin" />
                  </span>
                ) : (
                  <>
                    <span>
                      {retryCountdown > 0
                        ? t('customerAuth.retryIn', {
                            seconds: retryCountdown,
                            defaultValue: `Wait ${retryCountdown}s`,
                          })
                        : t('customerAuth.register', 'Register')}
                    </span>
                    <ArrowRight
                      size={16}
                      className="group-hover:translate-x-1 transition-transform"
                    />
                  </>
                )}
              </button>
            </form>

            {/* Login Alternative */}
            <div className="mt-4 text-center text-xs text-gray-500">
              {t('customerAuth.alreadyHaveAccount', 'Already have a customer account?')}{' '}
              <Link
                to={loginLink}
                className="font-semibold text-pink-900 hover:text-pink-950 hover:underline"
              >
                {t('customerAuth.login', 'Login')}
              </Link>
            </div>

            {/* Footer */}
            <div className="pt-3 mt-3 border-t border-gray-100 flex items-center justify-center gap-1.5 text-[11px] font-medium text-gray-400">
              <ShieldCheck size={13} />
              <span>{t('auth.secureConnection256', '256-bit Secure Connection')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
