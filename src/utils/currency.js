const CURRENCY_CONFIG = {
  USD: { symbol: "$", decimals: 2, position: "prefix" },
  KHR: { symbol: "៛", decimals: 0, position: "suffix" },
  THB: { symbol: "฿", decimals: 2, position: "prefix" },
  VND: { symbol: "₫", decimals: 0, position: "suffix" },
  SGD: { symbol: "S$", decimals: 2, position: "prefix" },
  MYR: { symbol: "RM", decimals: 2, position: "prefix" },
  EUR: { symbol: "€", decimals: 2, position: "prefix" },
  GBP: { symbol: "£", decimals: 2, position: "prefix" },
  CNY: { symbol: "¥", decimals: 2, position: "prefix" },
  JPY: { symbol: "¥", decimals: 0, position: "prefix" },
  KRW: { symbol: "₩", decimals: 0, position: "prefix" },
  AUD: { symbol: "A$", decimals: 2, position: "prefix" },
};

export function normalizeCurrencyCode(code, fallback = "USD") {
  if (typeof code !== "string") return fallback;
  const trimmed = code.trim().toUpperCase();
  return trimmed || fallback;
}

export function getCurrencyMeta(code) {
  const normalized = normalizeCurrencyCode(code, "USD");
  if (CURRENCY_CONFIG[normalized]) {
    return { code: normalized, ...CURRENCY_CONFIG[normalized] };
  }
  return { code: normalized, symbol: `${normalized} `, decimals: 2, position: "prefix" };
}

export function getCurrencySymbol(code) {
  return getCurrencyMeta(code).symbol.trim();
}

export function extractCurrencyConfig(source) {
  const rawMode = source?.currency_mode ?? source?.currencyMode;
  const currencyMode =
    typeof rawMode === "string" && rawMode.trim().toLowerCase() === "single"
      ? "single"
      : "dual";
  const isSingleCurrency = currencyMode === "single";

  const primaryCurrency = normalizeCurrencyCode(
    source?.primary_currency ?? source?.primaryCurrency,
    "USD"
  );
  const rawSecondary = source?.secondary_currency ?? source?.secondaryCurrency;
  const secondaryCurrency = isSingleCurrency
    ? ""
    : rawSecondary
      ? normalizeCurrencyCode(rawSecondary, "")
      : "";
  const rawRate = source?.exchange_rate ?? source?.exchangeRate;
  const exchangeRate = Number(rawRate);
  const validRate =
    !isSingleCurrency && Number.isFinite(exchangeRate) && exchangeRate > 0
      ? exchangeRate
      : 0;

  return {
    currencyMode,
    isSingleCurrency,
    primaryCurrency,
    secondaryCurrency,
    exchangeRate: validRate,
    hasSecondary: Boolean(
      !isSingleCurrency &&
        secondaryCurrency &&
        secondaryCurrency !== primaryCurrency &&
        validRate > 0
    ),
  };
}

export function formatCurrencyAmount(value, currencyCode = "USD", { nullFallback = null } = {}) {
  if (value === null || value === undefined || value === "") {
    if (nullFallback !== null) return nullFallback;
  }
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) {
    return nullFallback !== null ? nullFallback : formatCurrencyAmount(0, currencyCode);
  }

  const meta = getCurrencyMeta(currencyCode);
  const isNegative = num < 0;
  const absVal = Math.abs(num);
  const formattedNumber = absVal.toLocaleString("en-US", {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  });

  const formatted =
    meta.position === "suffix"
      ? `${formattedNumber}${meta.symbol}`
      : `${meta.symbol}${formattedNumber}`;

  return isNegative ? `-${formatted}` : formatted;
}

export function formatPrimaryPrice(value, config, options = {}) {
  const currency = config?.primaryCurrency || "USD";
  return formatCurrencyAmount(value, currency, options);
}

export function formatSecondaryPrice(value, config, options = {}) {
  if (!config?.hasSecondary) return null;
  if (value === null || value === undefined || value === "") {
    return options.nullFallback ?? null;
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return options.nullFallback ?? null;
  }
  const converted = num * config.exchangeRate;
  return formatCurrencyAmount(converted, config.secondaryCurrency, options);
}

export function formatDualPrice(value, config, options = {}) {
  return {
    primary: formatPrimaryPrice(value, config, options),
    secondary: formatSecondaryPrice(value, config, options),
  };
}

export function formatDualText(value, config, options = {}) {
  const { primary, secondary } = formatDualPrice(value, config, options);
  if (!secondary || primary === options.nullFallback) return primary;
  return `${primary} (${secondary})`;
}
