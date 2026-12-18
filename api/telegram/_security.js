const rateLimitStore = new Map();

export function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

/**
 * Verifies that the request comes from the same host (or an explicitly
 * configured ALLOWED_ORIGINS allowlist) to block cross-site abuse.
 */
export function isAllowedOrigin(req) {
  const origin = req.headers?.origin || '';
  const referer = req.headers?.referer || '';
  const host = (req.headers?.['x-forwarded-host'] || req.headers?.host || '').toLowerCase();

  const allowlist = String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  const checkUrl = (urlStr) => {
    try {
      const parsed = new URL(urlStr);
      if (allowlist.includes(parsed.origin.toLowerCase())) {
        return true;
      }
      return Boolean(host && parsed.host.toLowerCase() === host);
    } catch {
      return false;
    }
  };

  if (origin) return checkUrl(origin);
  if (referer) return checkUrl(referer);
  return false;
}

export function checkRateLimit(req, { maxRequests = 20, windowMs = 60_000 } = {}) {
  const ip = getClientIp(req);
  const now = Date.now();
  const entry = rateLimitStore.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= maxRequests) {
    return false;
  }

  entry.count += 1;
  return true;
}

export function isValidChatId(chatId) {
  return /^-?\d{5,20}$/.test(String(chatId ?? '').trim());
}

export function formatTelegramGroup(group) {
  let formatted = String(group ?? '').trim();
  if (!formatted) return '';

  const tmeMatch = formatted.match(/(?:https?:\/\/)?(?:www\.)?t\.me\/([a-zA-Z0-9_]+)/);
  if (tmeMatch && tmeMatch[1]) {
    formatted = `@${tmeMatch[1]}`;
  } else if (
    !formatted.startsWith('@') &&
    !formatted.startsWith('-') &&
    Number.isNaN(Number(formatted))
  ) {
    formatted = `@${formatted}`;
  }

  if (/^@[a-zA-Z0-9_]{3,64}$/.test(formatted) || isValidChatId(formatted)) {
    return formatted;
  }

  return '';
}
