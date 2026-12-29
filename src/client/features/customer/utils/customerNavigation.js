const DISALLOWED_RETURN_PREFIXES = [
  '/admin',
  '/login',
  '/signin',
  '/register',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/customer/login',
  '/customer/register',
];

/**
 * Validates that a return destination is a safe internal relative path.
 * Rejects protocol-relative URLs, external origins, control characters, and staff/auth loops.
 */
export function getSafeReturnPath(rawPath, fallback = '/') {
  if (typeof rawPath !== 'string') return fallback;
  const trimmed = rawPath.trim();
  if (!trimmed) return fallback;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;
  if (/[\r\n\t\\]/.test(trimmed)) return fallback;

  try {
    const parsed = new URL(trimmed, 'http://localhost');
    if (parsed.origin !== 'http://localhost') return fallback;
    const normalizedPath = parsed.pathname.toLowerCase();
    const isDisallowed = DISALLOWED_RETURN_PREFIXES.some(
      (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)
    );
    if (isDisallowed) return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function buildCustomerAuthPath(basePath, { returnTo, resumeCheckout = false } = {}) {
  const params = new URLSearchParams();
  const safeReturn = getSafeReturnPath(returnTo, '');
  if (safeReturn) {
    params.set('returnTo', safeReturn);
  }
  if (resumeCheckout) {
    params.set('resumeCheckout', '1');
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

const LAST_SHOP_PATH_KEY = 'customer_last_shop_path';

const NON_SHOP_PREFIXES = [
  '/customer',
  '/admin',
  '/login',
  '/signin',
  '/register',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/dashboard',
  '/print',
  '/print-receipt',
];

/**
 * Returns true only when the path points to a specific shop storefront (e.g. /:shop_code),
 * explicitly excluding the global root ("/") and non-shop app routes.
 */
export function isSpecificShopPath(rawPath) {
  const safe = getSafeReturnPath(rawPath, '');
  if (!safe) return false;
  try {
    const parsed = new URL(safe, 'http://localhost');
    const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
    if (pathname === '/') return false;
    const lower = pathname.toLowerCase();
    return !NON_SHOP_PREFIXES.some(
      (prefix) => lower === prefix || lower.startsWith(`${prefix}/`)
    );
  } catch {
    return false;
  }
}

export function saveLastShopPath(path) {
  if (typeof window === 'undefined') return;
  if (!isSpecificShopPath(path)) return;
  const safe = getSafeReturnPath(path, '');
  if (!safe) return;
  try {
    window.sessionStorage.setItem(LAST_SHOP_PATH_KEY, safe);
  } catch {
    // Ignore storage quota or private-mode errors
  }
  try {
    window.localStorage.setItem(LAST_SHOP_PATH_KEY, safe);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getLastShopPath() {
  if (typeof window === 'undefined') return null;
  for (const storage of [window.sessionStorage, window.localStorage]) {
    try {
      const stored = storage.getItem(LAST_SHOP_PATH_KEY);
      if (isSpecificShopPath(stored)) {
        return getSafeReturnPath(stored, null);
      }
    } catch {
      // Ignore storage access errors
    }
  }
  return null;
}

export function appendResumeCheckoutParam(path) {
  const safe = getSafeReturnPath(path, '/');
  try {
    const parsed = new URL(safe, 'http://localhost');
    parsed.searchParams.set('resumeCheckout', '1');
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return safe;
  }
}
