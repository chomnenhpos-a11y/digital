import { useContext, useMemo } from "react";
import { useParams } from "react-router-dom";
import { AdminAuthContext } from "../context/AdminAuthContext";
import { usePublicSettingsQuery } from "../queries/settings/useSettingQueries";
import {
  extractCurrencyConfig,
  formatPrimaryPrice,
  formatSecondaryPrice,
  formatDualPrice,
  formatDualText,
  getCurrencySymbol,
} from "../utils/currency";

export function useShopCurrency(overrideSource = null) {
  const { shop_code } = useParams();
  const adminAuth = useContext(AdminAuthContext);
  const resolvedShopCode =
    shop_code ||
    adminAuth?.user?.shop?.code ||
    adminAuth?.user?.shop?.shop_code ||
    undefined;

  const { data: settingData } = usePublicSettingsQuery(
    overrideSource ? undefined : resolvedShopCode
  );
  const source = overrideSource || settingData;

  return useMemo(() => {
    const config = extractCurrencyConfig(source);
    return {
      ...config,
      primarySymbol: getCurrencySymbol(config.primaryCurrency),
      secondarySymbol: config.secondaryCurrency
        ? getCurrencySymbol(config.secondaryCurrency)
        : "",
      formatPrimary: (amount, opts) => formatPrimaryPrice(amount, config, opts),
      formatSecondary: (amount, opts) =>
        formatSecondaryPrice(amount, config, opts),
      formatDual: (amount, opts) => formatDualPrice(amount, config, opts),
      formatDualText: (amount, opts) => formatDualText(amount, config, opts),
    };
  }, [source]);
}
