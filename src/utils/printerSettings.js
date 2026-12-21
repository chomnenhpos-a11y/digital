import { THERMAL_RECEIPT_FONT_STACK } from "./thermalPrint";

const PRINTER_SETTINGS_STORAGE_KEY = "admin-printer-settings";

export const DEFAULT_PRINTER_SETTINGS = {
  connectionType: "browser", // "browser" | "usb" | "bluetooth" | "network"
  printerName: "",
  networkAddress: "",
  paperWidth: "80mm", // "58mm" | "80mm"
  printingMethod: "thermal", // "thermal" | "driver"
  copies: 1,
};

export const PAPER_WIDTH_DIMENSIONS = {
  "58mm": { paperWidth: "58mm", printableWidth: "50mm" },
  "80mm": { paperWidth: "80mm", printableWidth: "72mm" },
};

export function clampCopies(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 1;
  return Math.min(10, Math.max(1, Math.round(num)));
}

function normalizePaperWidth(value) {
  return value === "58mm" ? "58mm" : "80mm";
}

function normalizePrintingMethod(parsed) {
  if (parsed?.printingMethod === "driver" || parsed?.printingMethod === "thermal") {
    return parsed.printingMethod;
  }
  if (parsed?.printerType === "inkjet" || parsed?.printerType === "dotmatrix") {
    return "driver";
  }
  return "thermal";
}

export function getPrinterSettings() {
  if (typeof window === "undefined") return { ...DEFAULT_PRINTER_SETTINGS };
  try {
    const raw = localStorage.getItem(PRINTER_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PRINTER_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PRINTER_SETTINGS,
      ...(parsed && typeof parsed === "object" ? parsed : {}),
      paperWidth: normalizePaperWidth(parsed?.paperWidth),
      printingMethod: normalizePrintingMethod(parsed),
      copies: clampCopies(parsed?.copies ?? DEFAULT_PRINTER_SETTINGS.copies),
    };
  } catch {
    return { ...DEFAULT_PRINTER_SETTINGS };
  }
}

export function savePrinterSettings(settings) {
  const normalized = {
    ...DEFAULT_PRINTER_SETTINGS,
    ...(settings || {}),
    paperWidth: normalizePaperWidth(settings?.paperWidth),
    printingMethod: normalizePrintingMethod(settings),
    copies: clampCopies(settings?.copies ?? DEFAULT_PRINTER_SETTINGS.copies),
  };

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(PRINTER_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
      window.dispatchEvent(
        new CustomEvent("admin-printer-settings-change", { detail: normalized })
      );
    } catch {
      // ignore storage errors
    }
  }

  return normalized;
}

export function getPaperDimensions(paperWidth = "80mm") {
  return PAPER_WIDTH_DIMENSIONS[paperWidth] || PAPER_WIDTH_DIMENSIONS["80mm"];
}

export function runTestPrint(settings = getPrinterSettings()) {
  if (typeof window === "undefined") return false;

  const { paperWidth, printableWidth } = getPaperDimensions(settings.paperWidth);
  const methodLabel =
    settings.printingMethod === "driver"
      ? "Normal (Via Driver)"
      : "Thermal (ESC/POS)";
  const printerLabel =
    settings.connectionType === "network"
      ? settings.networkAddress || "Network / LAN"
      : settings.printerName || "System / Default";
  const now = new Date().toLocaleString();

  const printWindow = window.open("", "_blank", "width=420,height=520");
  if (!printWindow) return false;

  const escapeHtml = (val) =>
    String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  printWindow.document.open();
  printWindow.document.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Test Print</title>
    <style>
      @page { size: ${paperWidth} auto; margin: 0; }
      html, body {
        margin: 0;
        padding: 0;
        width: ${paperWidth};
        background: #fff;
        color: #000;
        font-family: ${THERMAL_RECEIPT_FONT_STACK};
      }
      .ticket {
        width: ${printableWidth};
        margin: 0 auto;
        padding: 4mm 2mm;
        box-sizing: border-box;
        font-size: 12px;
        line-height: 1.5;
      }
      .center { text-align: center; }
      .title { font-size: 15px; font-weight: 700; margin: 0 0 4px; }
      .divider { border-top: 1px dashed #000; margin: 8px 0; }
      .row { display: flex; justify-content: space-between; gap: 8px; }
      .label { font-weight: 600; }
    </style>
  </head>
  <body>
    <div class="ticket">
      <div class="center">
        <p class="title">POS TEST PRINT</p>
        <div>${escapeHtml(now)}</div>
      </div>
      <div class="divider"></div>
      <div class="row"><span class="label">Connection:</span><span>${escapeHtml(settings.connectionType)}</span></div>
      <div class="row"><span class="label">Printer:</span><span>${escapeHtml(printerLabel)}</span></div>
      <div class="row"><span class="label">Paper Width:</span><span>${escapeHtml(paperWidth)}</span></div>
      <div class="row"><span class="label">Method:</span><span>${escapeHtml(methodLabel)}</span></div>
      <div class="row"><span class="label">Copies:</span><span>${escapeHtml(settings.copies)}x</span></div>
      <div class="divider"></div>
      <div class="center">Printer connection OK</div>
    </div>
    <script>
      window.onload = function() {
        window.focus();
        window.print();
        window.onafterprint = function() { window.close(); };
      };
    </script>
  </body>
</html>`);
  printWindow.document.close();
  return true;
}

/**
 * Prints a receipt silently in a hidden off-screen iframe without routing
 * or opening a new browser tab. Automatically cleans up after printing.
 */
export function printReceiptInBackground(receiptNo) {
  if (typeof document === "undefined" || !receiptNo) return false;

  const existing = document.getElementById("silent-receipt-print-frame");
  if (existing) {
    existing.remove();
  }

  const iframe = document.createElement("iframe");
  iframe.id = "silent-receipt-print-frame";
  iframe.title = "Receipt Print";
  iframe.src = `/print/receipt/${encodeURIComponent(String(receiptNo))}?autoPrint=true`;
  Object.assign(iframe.style, {
    position: "fixed",
    left: "-9999px",
    top: "-9999px",
    width: "420px",
    height: "640px",
    opacity: "0",
    pointerEvents: "none",
    border: "0",
  });

  let cleanedUp = false;
  let fallbackTimer;

  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    clearTimeout(fallbackTimer);
    window.removeEventListener("message", handleMessage);
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  const handleMessage = (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.data?.type === "receipt-print-done") {
      setTimeout(cleanup, 300);
    }
  };

  window.addEventListener("message", handleMessage);
  fallbackTimer = setTimeout(cleanup, 60_000);
  document.body.appendChild(iframe);
  return true;
}
