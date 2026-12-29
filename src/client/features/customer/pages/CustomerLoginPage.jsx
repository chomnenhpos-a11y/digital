import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Mail,
  Lock,
  AlertCircle,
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
  appendResumeCheckoutParam,
  buildCustomerAuthPath,
  getLastShopPath,
  getSafeReturnPath,
  isSpecificShopPath,
} from '../utils/customerNavigation';

export default function CustomerLoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isAuthenticated } = useCustomerAuth();

  const rawReturnTo = searchParams.get('returnTo');
  const resumeCheckout = searchParams.get('resumeCheckout') === '1';
  const safeReturnTo = getSafeReturnPath(rawReturnTo, '/customer/orders');
  const finalDestination = resumeCheckout
    ? appendResumeCheckoutParam(safeReturnTo)
    : safeReturnTo;
  const lastShopPath = getLastShopPath();
  const backTarget =
    (rawReturnTo && isSpecificShopPath(rawReturnTo) ? safeReturnTo : null) || lastShopPath;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [retryCountdown, setRetryCountdown] = useState(0);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(finalDestination, { replace: true });
    }
  }, [isAuthenticated, navigate, finalDestination]);

  useEffect(() => {
    if (retryCountdown <= 0) return undefined;
    const timer = setInterval(() => {
      setRetryCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [retryCountdown]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || retryCountdown > 0) return;

    const normalizedEmail = normalizeCustomerEmail(email);
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)) {
      setFormError(t('customerAuth.invalidEmail', 'Please enter a valid email address.'));
      return;
    }
    if (!password) {
      setFormError(t('customerAuth.passwordRequired', 'Password is required.'));
      return;
    }

    setFormError('');
    setIsSubmitting(true);
    try {
      await login({ email: normalizedEmail, password });
      setPassword('');
      navigate(finalDestination, { replace: true });
    } catch (err) {
      const status = err?.response?.status;
      if (status === 429) {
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
            t('customerAuth.loginFailed', 'Invalid email or password.')
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const registerLink = buildCustomerAuthPath('/customer/register', {
    returnTo: rawReturnTo || undefined,
    resumeCheckout,
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#5f013b] relative overflow-hidden py-6 px-4">
      <ParticleBackground />
      <div className="w-full max-w-md relative z-10 animate-in fade-in zoom-in-95 duration-500">
        <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 overflow-hidden">
          {/* Header */}
          <div className="bg-white p-6 pb-2 text-center relative overflow-visible sm:overflow-hidden">
            {/* Top Navigation Controls */}
            <div className="absolute top-4 left-4 right-4 flex justify-between items-start z-50">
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

            <div className="w-16 h-16 bg-white rounded-2xl mx-auto flex items-center justify-center border border-gray-100 shadow-sm mb-3 overflow-hidden transition-transform hover:scale-105 duration-300">
              <img
                src="/images/chomnenh.png"
                alt="Chomnenh Logo"
                className="w-full h-full rounded-xl object-contain drop-shadow-sm"
              />
            </div>

            <h2 className="text-2xl font-black tracking-tight text-pink-950 mb-1">
              CHOMNENH <span className="text-[#eab308]">DIGITAL</span>
            </h2>

            <p className="text-gray-500 text-xs font-medium tracking-wide">
              {t('customerAuth.loginTitle', 'Customer Login')}
            </p>
          </div>

          {/* Form Section */}
          <div className="p-7 pt-5">
            {resumeCheckout && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                {t(
                  'customerAuth.loginToResumeCheckout',
                  'Please sign in to continue checkout. Your cart items will be restored automatically.'
                )}
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {/* Email Field */}
              <div>
                <label
                  htmlFor="customer-login-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5"
                >
                  {t('customerAuth.email', 'Email')}
                </label>

                <div className="relative group">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-pink-900 transition-colors">
                    <Mail size={16} />
                  </span>

                  <input
                    id="customer-login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-pink-900/20 focus:border-pink-900 outline-none transition-all text-sm text-pink-950 placeholder:text-gray-400"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label
                  htmlFor="customer-login-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5"
                >
                  {t('customerAuth.password', 'Password')}
                </label>

                <div className="relative group">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-pink-900 transition-colors">
                    <Lock size={16} />
                  </span>

                  <input
                    id="customer-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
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
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting || retryCountdown > 0}
                className="w-full mt-3 bg-[#88004d] hover:bg-[#66013f] text-white font-medium py-3 rounded-xl shadow-md shadow-[#c026d3]/20 transition-all flex items-center justify-center gap-2 group disabled:opacity-70 disabled:cursor-not-allowed text-sm active:scale-[0.99] cursor-pointer"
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
                        : t('customerAuth.login', 'Login')}
                    </span>
                    <ArrowRight
                      size={16}
                      className="group-hover:translate-x-1 transition-transform"
                    />
                  </>
                )}
              </button>
            </form>

            {/* Register Alternative */}
            <div className="mt-5 text-center text-xs text-gray-500">
              {t('customerAuth.noAccountYet', "Don't have a customer account?")}{' '}
              <Link
                to={registerLink}
                className="font-semibold text-pink-900 hover:text-pink-950 hover:underline"
              >
                {t('customerAuth.register', 'Register')}
              </Link>
            </div>

            {/* Footer */}
            <div className="border-t mt-4 border-gray-200 space-y-2">
              <div className="flex items-center justify-center gap-1.5 text-[11px] mt-4 font-medium text-slate-600">
                <ShieldCheck size={14} />
                <span>{t('auth.secureConnection256', '256-bit Secure Connection')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
