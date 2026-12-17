import { useEffect, useState } from "react";
import {
  DEFAULT_LOGO_THRESHOLD,
  convertImageToMonochromeDataUrl,
  getCachedMonochromeLogo,
} from "../utils/thermalPrint";

/**
 * Converts and caches a shop logo into a pure black-and-white data URL for
 * 80mm thermal printing while leaving the original color logo untouched in UI.
 */
export function useThermalLogo(
  logoUrl,
  { threshold = DEFAULT_LOGO_THRESHOLD, maxWidth = 220, maxHeight = 220 } = {}
) {
  const [monochromeUrl, setMonochromeUrl] = useState(() =>
    getCachedMonochromeLogo(logoUrl, { threshold, maxWidth, maxHeight })
  );

  useEffect(() => {
    let active = true;

    if (!logoUrl) {
      setMonochromeUrl(null);
      return undefined;
    }

    const cached = getCachedMonochromeLogo(logoUrl, {
      threshold,
      maxWidth,
      maxHeight,
    });

    if (cached) {
      setMonochromeUrl(cached);
      return undefined;
    }

    convertImageToMonochromeDataUrl(logoUrl, {
      threshold,
      maxWidth,
      maxHeight,
    }).then((result) => {
      if (active) {
        setMonochromeUrl(result);
      }
    });

    return () => {
      active = false;
    };
  }, [logoUrl, threshold, maxWidth, maxHeight]);

  return monochromeUrl;
}
