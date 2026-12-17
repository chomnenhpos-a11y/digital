export const THERMAL_80MM_PAPER_WIDTH = "80mm";
export const THERMAL_80MM_PRINTABLE_WIDTH = "72mm";
export const DEFAULT_LOGO_THRESHOLD = 160;
export const THERMAL_RECEIPT_FONT_STACK =
  "'Geist Variable', 'Kantumruy Pro Variable', 'Kantumruy Pro', 'Battambang', 'Siemreap', 'Noto Sans Khmer', sans-serif";

// In-memory cache for converted monochrome logos (key -> data URL)
const monochromeLogoCache = new Map();
const inflightConversions = new Map();

export function clampThreshold(threshold = DEFAULT_LOGO_THRESHOLD) {
  const num = Number(threshold);
  if (!Number.isFinite(num)) return DEFAULT_LOGO_THRESHOLD;
  return Math.min(255, Math.max(0, Math.round(num)));
}

export function getThermalLogoCacheKey(
  imageUrl,
  { threshold = DEFAULT_LOGO_THRESHOLD, maxWidth = 220, maxHeight = 220 } = {}
) {
  return `${String(imageUrl || "").trim()}|t=${clampThreshold(threshold)}|w=${maxWidth}|h=${maxHeight}`;
}

/**
 * Pure RGBA pixel processor: blends alpha onto pure white and converts each
 * pixel to pure black (#000000) or pure white (#FFFFFF) using an adjustable
 * luminance threshold. Mutates and returns the provided Uint8ClampedArray.
 */
export function applyMonochromeThreshold(
  pixels,
  { threshold = DEFAULT_LOGO_THRESHOLD } = {}
) {
  const cutoff = clampThreshold(threshold);

  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3] / 255;

    // Composite over white (#FFFFFF) so transparent areas stay crisp white
    const r = pixels[i] * alpha + 255 * (1 - alpha);
    const g = pixels[i + 1] * alpha + 255 * (1 - alpha);
    const b = pixels[i + 2] * alpha + 255 * (1 - alpha);

    // Perceived luminance (Rec. 601)
    const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
    const value = luminance < cutoff ? 0 : 255;

    pixels[i] = value;
    pixels[i + 1] = value;
    pixels[i + 2] = value;
    pixels[i + 3] = 255;
  }

  return pixels;
}

/**
 * Computes scaled dimensions that preserve aspect ratio without upscaling.
 */
export function fitLogoDimensions(naturalWidth, naturalHeight, maxWidth = 220, maxHeight = 220) {
  const w = Number(naturalWidth) || 0;
  const h = Number(naturalHeight) || 0;
  if (w <= 0 || h <= 0) return { width: 0, height: 0 };

  const scale = Math.min(maxWidth / w, maxHeight / h, 1);
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

export function getCachedMonochromeLogo(imageUrl, options = {}) {
  if (!imageUrl) return null;
  const key = getThermalLogoCacheKey(imageUrl, options);
  return monochromeLogoCache.get(key) ?? null;
}

export function clearMonochromeLogoCache() {
  monochromeLogoCache.clear();
  inflightConversions.clear();
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Converts a company logo URL into a crisp pure black-and-white PNG data URL
 * using Canvas, preserving aspect ratio and white backgrounds, with caching.
 * Returns null if conversion fails (e.g. CORS-restricted image) so callers
 * can safely fall back to CSS monochrome filtering.
 */
export async function convertImageToMonochromeDataUrl(
  imageUrl,
  { threshold = DEFAULT_LOGO_THRESHOLD, maxWidth = 220, maxHeight = 220 } = {}
) {
  if (!imageUrl || typeof document === "undefined") return null;

  const opts = { threshold: clampThreshold(threshold), maxWidth, maxHeight };
  const cacheKey = getThermalLogoCacheKey(imageUrl, opts);

  if (monochromeLogoCache.has(cacheKey)) {
    return monochromeLogoCache.get(cacheKey);
  }

  if (inflightConversions.has(cacheKey)) {
    return inflightConversions.get(cacheKey);
  }

  const conversionPromise = (async () => {
    try {
      const img = await loadImageElement(imageUrl);
      const { width, height } = fitLogoDimensions(
        img.naturalWidth || img.width,
        img.naturalHeight || img.height,
        opts.maxWidth,
        opts.maxHeight
      );

      if (!width || !height) return null;

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;

      // Preserve white background for transparent logos
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const imageData = ctx.getImageData(0, 0, width, height);
      applyMonochromeThreshold(imageData.data, { threshold: opts.threshold });
      ctx.putImageData(imageData, 0, 0);

      const dataUrl = canvas.toDataURL("image/png");
      monochromeLogoCache.set(cacheKey, dataUrl);
      return dataUrl;
    } catch {
      // Canvas may be tainted by CORS or image may fail to load; fall back cleanly
      return null;
    } finally {
      inflightConversions.delete(cacheKey);
    }
  })();

  inflightConversions.set(cacheKey, conversionPromise);
  return conversionPromise;
}

/**
 * Generates native HTML/CSS print rules optimized for 80mm thermal printers
 * (72mm printable head width, pure black text, sharp borders, readable Khmer & English).
 */
export function getThermalReceiptPrintStyles({
  cardSelector = "#client-receipt-card",
  wrapperSelector = "#receipt-print-wrapper",
  rootSelector = "#print-page-root",
  paperWidth = THERMAL_80MM_PAPER_WIDTH,
  printableWidth = THERMAL_80MM_PRINTABLE_WIDTH,
} = {}) {
  return `
    @page {
      size: ${paperWidth} auto;
      margin: 0;
    }
    @media print {
      html, body {
        width: ${paperWidth} !important;
        max-width: ${paperWidth} !important;
        height: auto !important;
        min-height: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: visible !important;
        background: #ffffff !important;
        color: #000000 !important;
        font-family: ${THERMAL_RECEIPT_FONT_STACK} !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      ${rootSelector} {
        width: ${paperWidth} !important;
        max-width: ${paperWidth} !important;
        min-height: 0 !important;
        height: auto !important;
        overflow: visible !important;
        padding: 0 !important;
        margin: 0 !important;
        background: #ffffff !important;
        display: block !important;
      }
      .no-print,
      .print-controls,
      header,
      nav,
      button {
        display: none !important;
        visibility: hidden !important;
      }
      ${wrapperSelector} {
        width: ${paperWidth} !important;
        max-width: ${paperWidth} !important;
        margin: 0 auto !important;
        padding: 0 !important;
        border: none !important;
        background: #ffffff !important;
        box-shadow: none !important;
        display: flex !important;
        justify-content: center !important;
      }
      ${wrapperSelector} > div {
        width: ${printableWidth} !important;
        max-width: ${printableWidth} !important;
        margin: 0 auto !important;
      }
      ${cardSelector} {
        width: ${printableWidth} !important;
        min-width: 0 !important;
        max-width: ${printableWidth} !important;
        margin: 0 auto !important;
        padding: 2mm 1.5mm !important;
        border: none !important;
        box-shadow: none !important;
        background: #ffffff !important;
        color: #000000 !important;
        box-sizing: border-box !important;
        line-height: 1.45 !important;
        font-family: ${THERMAL_RECEIPT_FONT_STACK} !important;
      }
      ${cardSelector} *,
      ${cardSelector} p,
      ${cardSelector} span,
      ${cardSelector} td,
      ${cardSelector} th,
      ${cardSelector} h2 {
        color: #000000 !important;
        border-color: #000000 !important;
        text-shadow: none !important;
      }
      ${cardSelector} .thermal-screen-logo {
        display: none !important;
      }
      ${cardSelector} .thermal-screen-emoji {
        display: none !important;
      }
      ${cardSelector} .thermal-print-logo {
        display: block !important;
        background: #ffffff !important;
        image-rendering: pixelated !important;
      }
      ${cardSelector} .thermal-print-emoji {
        display: inline-block !important;
        color: #000000 !important;
      }
      ${cardSelector} .thermal-print-logo-fallback {
        display: block !important;
        background: #ffffff !important;
        filter: grayscale(100%) contrast(300%) !important;
      }
    }
  `;
}
