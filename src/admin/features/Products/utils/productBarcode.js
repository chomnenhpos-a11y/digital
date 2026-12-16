/**
 * Computes the standard EAN-13 check digit for a 12-digit numeric string.
 */
export function computeEan13CheckDigit(digits12) {
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    const digit = Number(digits12[i]) || 0;
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  return String((10 - (sum % 10)) % 10);
}

/**
 * Generates a short, deterministic 13-digit numeric barcode (e.g. "2000000000121")
 * from a product ID. Pure numeric codes produce wide, compact CODE128C bars that
 * USB and Bluetooth 1D/2D scanners read reliably.
 */
export function generateShortNumericBarcode(id) {
  const numericId = String(id ?? "0").replace(/\D/g, "") || "0";
  const body = numericId.slice(-9).padStart(9, "0");
  const base12 = `200${body}`;
  return `${base12}${computeEan13CheckDigit(base12)}`;
}

/**
 * Returns the scannable short numeric barcode string for a product.
 * - If the product's SKU is already a short numeric barcode (8-13 digits), uses it directly.
 * - Otherwise generates a deterministic 13-digit numeric barcode from product.id.
 */
export function getProductBarcodeValue(product) {
  const sku = String(product?.sku ?? "").trim();
  if (/^\d{8,13}$/.test(sku)) {
    return sku;
  }
  return generateShortNumericBarcode(product?.id);
}

/**
 * Normalizes a scanned or typed barcode value for comparison.
 */
export function normalizeBarcodeValue(value) {
  return String(value ?? "").trim().toLowerCase();
}

/**
 * Finds a product matching a scanned barcode (short 13-digit numeric barcode or raw SKU).
 */
export function findProductByBarcode(products = [], scannedCode = "", { activeOnly = false } = {}) {
  const normalized = normalizeBarcodeValue(scannedCode);
  if (!normalized || !Array.isArray(products)) return null;

  return (
    products.find((product) => {
      if (activeOnly && String(product?.status) === "1") {
        return false;
      }

      const sku = normalizeBarcodeValue(product?.sku);
      const barcodeValue = normalizeBarcodeValue(getProductBarcodeValue(product));

      return (sku && sku === normalized) || barcodeValue === normalized;
    }) || null
  );
}
