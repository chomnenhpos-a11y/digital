# Multilingual PDF & Excel Export Architecture Guide (English & Khmer)

> **Role & Architecture Reference**: Senior Front-End Developer & Coding Mentor  
> **Technologies**: React, TypeScript / JavaScript, `jspdf`, `jspdf-autotable`, `xlsx` (SheetJS), Canvas 2D API, Khmer Unicode (Battambang Font).

---

## Table of Contents
1. [High-Level Overview](#1-high-level-overview)
2. [Why This Architecture Is Needed](#2-why-this-architecture-is-needed)
3. [Core Concepts & Step-by-Step Mechanisms](#3-core-concepts--step-by-step-mechanisms)
   - [A. Khmer Unicode Shaping Challenge in PDF](#a-khmer-unicode-shaping-challenge-in-pdf)
   - [B. The Hybrid Canvas 2D Overlay Pattern](#b-the-hybrid-canvas-2d-overlay-pattern)
   - [C. Base64 Zero-Latency Font Embedding](#c-base64-zero-latency-font-embedding)
   - [D. AutoTable Lifecycle Hooks](#d-autotable-lifecycle-hooks)
   - [E. SheetJS (Excel) Architecture](#e-sheetjs-excel-architecture)
4. [End-to-End Data Flow](#4-end-to-end-data-flow)
5. [Complete Implementation Blueprints](#5-complete-implementation-blueprints)
   - [1. Translation Dictionary Module](#1-translation-dictionary-module)
   - [2. Font Loader Module (`pdfFontLoader.js`)](#2-font-loader-module-pdffontloaderjs)
   - [3. Khmer Text Shaper (`khmerPdfShaper.js`)](#3-khmer-text-shaper-khmerpdfshaperjs)
   - [4. PDF Exporter (`exportFeaturePDF.js`)](#4-pdf-exporter-exportfeaturepdfjs)
   - [5. Excel Exporter (`exportFeatureExcel.js`)](#5-excel-exporter-exportfeatureexceljs)
6. [Common Pitfalls & Senior Best Practices](#6-common-pitfalls--senior-best-practices)

---

## 1. High-Level Overview

In modern web applications (ERP, Point-of-Sale, E-Commerce, Accounting), exporting reports to **PDF** and **Excel** is essential. However, supporting South-East Asian complex scripts like **Khmer (`km`)** alongside **English (`en`)** introduces distinct challenges:
- **Khmer is a complex script**: Characters do not simply sit side-by-side. Consonants stack as sub-scripts (`ជើង` such as `្ជ`, `្ម`, `្ត`), pre-vowels display *before* base consonants (e.g. `ស្រៈ េ` in `សង្ខេប`), and diacritics stack vertically.
- **Client-Side Generation**: Documents are generated 100% in the user's browser, eliminating backend server load, PDF conversion services, and latency.

---

## 2. Why This Architecture Is Needed

### The jsPDF Limitation
Standard `jsPDF` only knows how to look up character codes in a TrueType (`.ttf`) font's `cmap` table and place glyphs side-by-side. It **lacks an OpenType layout engine** (such as HarfBuzz or DirectWrite). If you pass raw Khmer Unicode text directly to `doc.text("មិនទាន់ទូទាត់")`, it renders "broken font" (`បាក់ជើង/ខុសស្រៈ`).

### The Solution: The Hybrid Shaper Pattern
Instead of rasterizing the entire web page with `html2canvas` (which creates blurry, bloated PDFs and breaks when CSS uses modern color functions like `oklch()`), we use a **Hybrid Vector + Canvas Shaper** pattern:
1. **Grid & English Text**: Rendered natively with `jsPDF` and `jspdf-autotable` as crisp, searchable vector elements.
2. **Khmer Text & Sub-scripts**: Shaped using an offscreen high-DPI HTML5 Canvas 2D (`scale = 4`, ~384 DPI) styled with the **Battambang** font, then overlaid into the exact cell coordinates.

---

## 3. Core Concepts & Step-by-Step Mechanisms

### A. Khmer Unicode Shaping Challenge in PDF
- **Raw jsPDF**: Code points are drawn sequentially.
  - Consonant `ក` + Coeng `្` + Sub-consonant `ខ` ➔ Renders as `ក ្ ខ` (broken).
- **Canvas 2D API**: The browser's native HarfBuzz layout engine is invoked whenever `ctx.fillText()` runs.
  - Consonant `ក` + Coeng `្` + Sub-consonant `ខ` ➔ Renders as `ក្ខ` (shaped).

### B. The Hybrid Canvas 2D Overlay Pattern
To keep table cells selectable and crisp:
1. `jspdf-autotable` measures cell widths and heights normally.
2. In `willDrawCell(data)`: If the cell contains Khmer (`isKhmerText(raw)`), we store the pre-calculated lines in `cell._khmerLines = [...data.cell.text]` and clear `data.cell.text = []`. This prevents `jsPDF` from printing broken raw glyphs while preserving cell geometry and background fills.
3. In `didDrawCell(data)`: We draw the shaped high-resolution canvas image at `(cell.x, cell.y, cell.width, cell.height)`.

### C. Base64 Zero-Latency Font Embedding
Instead of relying on `fetch('/fonts/Battambang-Regular.ttf')` (which can fail offline, hit 404s, or delay rendering):
- Convert TTF fonts into Base64 strings in a dedicated module (`battambangBase64.js`).
- Register into `doc.addFileToVFS()` synchronously.
- Register into browser `new FontFace('Battambang', arrayBuffer)` and `document.fonts.add()`.

### D. AutoTable Lifecycle Hooks

```mermaid
sequenceDiagram
    participant User as React UI
    participant Exporter as exportFeaturePDF
    participant AutoTable as jspdf-autotable
    participant Shaper as khmerPdfShaper

    User->>Exporter: exportToPDF(rows, { language: 'km' })
    Exporter->>Exporter: setupBattambangFont(doc)
    Exporter->>AutoTable: applyAutoTable(doc, config)
    loop For Every Cell
        AutoTable->>Exporter: willDrawCell(data)
        alt Cell has Khmer
            Exporter->>AutoTable: cell._khmerLines = [...cell.text]; cell.text = []
        end
        AutoTable->>AutoTable: Paint cell background and borders
        AutoTable->>Exporter: didDrawCell(data)
        alt Cell has Khmer
            Exporter->>Shaper: drawKhmerInAutoTableCell(doc, data)
            Shaper->>AutoTable: doc.addImage(canvasPng, 'PNG', x, y, w, h)
        end
    end
    Exporter->>User: doc.save('Report.pdf')
```

### E. SheetJS (Excel) Architecture
- Uses `xlsx` (SheetJS).
- Converts structured Array-of-Arrays (AOA) directly into Excel worksheets via `XLSX.utils.aoa_to_sheet()`.
- Supports dynamic column widths (`!cols`), cell types (numeric vs string), and language translation.

---

## 4. End-to-End Data Flow

```mermaid
flowchart TD
    UI["React UI (Toolbar / Export Button)"] --> Hook["Language Detection (i18n.language)"]
    Hook --> Router{"Export Action"}
    
    Router -->|"PDF"| TransPDF["Feature Translation (orderExportTranslations.js)"]
    TransPDF --> PDFPrep["Structure Header, Summary & Table Columns"]
    PDFPrep --> Font["setupBattambangFont(doc)"]
    Font --> Table["applyAutoTable + Canvas Shaper Overlay"]
    Table --> SavePDF["doc.save(filename.pdf)"]
    
    Router -->|"Excel"| TransXLS["Feature Translation (orderExportTranslations.js)"]
    TransXLS --> XLSPrep["Structure AOA: Shop Info + Summary + Table"]
    XLSPrep --> Book["XLSX.utils.book_new() & aoa_to_sheet()"]
    Book --> SaveXLS["XLSX.writeFile(workbook, filename.xlsx)"]
```

---

## 5. Complete Implementation Blueprints

### 1. Translation Dictionary Module
File: `src/admin/features/Order/utils/orderExport/orderExportTranslations.js`

```javascript
export const ORDER_EXPORT_TRANSLATIONS = {
  en: {
    reportTitle: "ORDER REPORT",
    periodPrefix: "Period:",
    allDates: "All dates",
    monthlyReport: "Order Report",
    pageOf: "Page {current} of {total}",
    pageTotal: "Total for Page",
    
    // Summary
    totalOrders: "Total Orders",
    totalSales: "Total Sales",
    paidAmount: "Paid Amount",
    unpaidAmount: "Unpaid Amount",

    // Table Headers
    colNo: "No",
    colOrderNo: "Order No",
    colCustomerPhone: "Customer Phone",
    colTotalAmount: "Total Amount",
    colPaymentStatus: "Payment Status",
    colOrderDate: "Order Date",

    statuses: {
      paid: "Paid",
      unpaid: "Unpaid",
      pending: "Pending",
      completed: "Completed",
      cancelled: "Cancelled",
    },
  },
  km: {
    reportTitle: "របាយការណ៍ការបញ្ជាទិញ",
    periodPrefix: "កាលបរិច្ឆេទ:",
    allDates: "គ្រប់កាលបរិច្ឆេទ",
    monthlyReport: "របាយការបញ្ជាទិញ",
    pageOf: "ទំព័រទី {current} នៃ {total}",
    pageTotal: "សរុបទំព័រ",

    // Summary
    totalOrders: "ការបញ្ជាទិញសរុប",
    totalSales: "ការលក់សរុប",
    paidAmount: "ទឹកប្រាក់បានទូទាត់",
    unpaidAmount: "ទឹកប្រាក់មិនទាន់ទូទាត់",

    // Table Headers
    colNo: "ល.រ",
    colOrderNo: "លេខបញ្ជាទិញ",
    colCustomerPhone: "លេខទូរស័ព្ទអតិថិជន",
    colTotalAmount: "ចំនួនទឹកប្រាក់សរុប",
    colPaymentStatus: "ស្ថានភាពទូទាត់",
    colOrderDate: "កាលបរិច្ឆេទបញ្ជាទិញ",

    statuses: {
      paid: "បានទូទាត់",
      unpaid: "មិនទាន់ទូទាត់",
      pending: "រង់ចាំ",
      completed: "បានបញ្ចប់",
      cancelled: "បានបោះបង់",
    },
  },
};

export function getOrderExportTranslations(lang) {
  const currentLang = (lang || "en").toLowerCase().split("-")[0];
  return ORDER_EXPORT_TRANSLATIONS[currentLang === "km" ? "km" : "en"];
}

export function translateOrderStatus(status, lang) {
  const t = getOrderExportTranslations(lang);
  const key = String(status || "").toLowerCase().trim();
  return t.statuses?.[key] || status || "-";
}
```

---

### 2. Font Loader Module
File: `src/utils/pdfFontLoader.js`

```javascript
import {
  BATTAMBANG_REGULAR_BASE64,
  BATTAMBANG_BOLD_BASE64,
} from "../assets/fonts/battambangBase64.js";

let browserFontLoaded = false;

function base64ToArrayBuffer(base64) {
  if (typeof atob === "function") {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
  return Buffer.from(base64, "base64").buffer;
}

export async function ensureBrowserBattambangFont() {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    typeof FontFace === "undefined" ||
    !document.fonts
  ) {
    return false;
  }

  if (browserFontLoaded) return true;

  try {
    const regBuffer = base64ToArrayBuffer(BATTAMBANG_REGULAR_BASE64);
    const boldBuffer = base64ToArrayBuffer(BATTAMBANG_BOLD_BASE64);

    const fontRegular = new FontFace("Battambang", regBuffer, { weight: "normal" });
    const fontBold = new FontFace("Battambang", boldBuffer, { weight: "bold" });

    await Promise.all([fontRegular.load(), fontBold.load()]);
    document.fonts.add(fontRegular);
    document.fonts.add(fontBold);

    await Promise.allSettled([
      document.fonts.load("12px Battambang"),
      document.fonts.load("bold 12px Battambang"),
    ]);

    await document.fonts.ready;
    browserFontLoaded = true;
    return true;
  } catch (error) {
    console.warn("[pdfFontLoader] Error registering FontFace:", error);
    return false;
  }
}

export async function setupBattambangFont(doc) {
  if (!doc || typeof doc.addFileToVFS !== "function") return false;

  try {
    if (!doc.getFontList || !doc.getFontList()["Battambang"]) {
      doc.addFileToVFS("Battambang-Regular.ttf", BATTAMBANG_REGULAR_BASE64);
      doc.addFont("Battambang-Regular.ttf", "Battambang", "normal");
      doc.addFileToVFS("Battambang-Bold.ttf", BATTAMBANG_BOLD_BASE64);
      doc.addFont("Battambang-Bold.ttf", "Battambang", "bold");
    }
    await ensureBrowserBattambangFont();
    return true;
  } catch (error) {
    console.warn("[pdfFontLoader] Error registering Battambang in jsPDF:", error);
    return false;
  }
}
```

---

### 3. Khmer Text Shaper
File: `src/utils/khmerPdfShaper.js`

```javascript
const KHMER_UNICODE_REGEX = /[\u1780-\u17FF]/;
const snippetCache = new Map();

export function isKhmerText(val) {
  if (!val || typeof val !== "string") return false;
  return KHMER_UNICODE_REGEX.test(val);
}

export function mmToCssPx(mm) {
  return (mm * 96) / 25.4;
}

export function cssPxToMm(px) {
  return (px * 25.4) / 96;
}

export function ptToCssPx(pt) {
  return (pt * 96) / 72;
}

export function renderKhmerSnippet({
  lines,
  text,
  widthMm,
  heightMm,
  padding = { left: 2, right: 2, top: 2, bottom: 2 },
  fontSizePt = 8.5,
  fontWeight = "normal",
  textColor = "#1e293b",
  halign = "center",
  valign = "middle",
  scale = 4,
}) {
  if (typeof document === "undefined") return null;

  const textLines = Array.isArray(lines) && lines.length > 0
    ? lines.filter(Boolean)
    : text ? [String(text)] : [];

  if (textLines.length === 0) return null;

  const cacheKey = [
    textLines.join(" \n "),
    widthMm.toFixed(2),
    heightMm.toFixed(2),
    fontSizePt,
    fontWeight,
    textColor,
    halign,
    valign,
  ].join("|");

  if (snippetCache.has(cacheKey)) return snippetCache.get(cacheKey);

  try {
    const cssWidth = Math.max(1, mmToCssPx(widthMm));
    const cssHeight = Math.max(1, mmToCssPx(heightMm));

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(cssWidth * scale);
    canvas.height = Math.round(cssHeight * scale);

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.scale(scale, scale);

    const cssFontSize = ptToCssPx(fontSizePt);
    const weightStr = fontWeight === "bold" ? "bold" : "normal";
    ctx.font = `${weightStr} ${cssFontSize}px 'Battambang', 'Kantumruy Pro', sans-serif`;

    ctx.fillStyle = textColor;
    ctx.textAlign = halign;
    ctx.textBaseline = "middle";

    let posX = cssWidth / 2;
    if (halign === "left") posX = mmToCssPx(padding.left ?? 2);
    else if (halign === "right") posX = cssWidth - mmToCssPx(padding.right ?? 2);

    const lineHeight = cssFontSize * 1.35;
    const totalTextHeight = (textLines.length - 1) * lineHeight + cssFontSize;

    let startY = (cssHeight - totalTextHeight) / 2 + cssFontSize / 2;
    if (valign === "top") startY = mmToCssPx(padding.top ?? 2) + cssFontSize / 2;
    else if (valign === "bottom") {
      startY = cssHeight - mmToCssPx(padding.bottom ?? 2) - totalTextHeight + cssFontSize / 2;
    }

    for (let i = 0; i < textLines.length; i++) {
      ctx.fillText(textLines[i], posX, startY + i * lineHeight);
    }

    const dataUrl = canvas.toDataURL("image/png");
    snippetCache.set(cacheKey, dataUrl);
    return dataUrl;
  } catch {
    return null;
  }
}

export function drawKhmerInAutoTableCell(doc, cellHookData) {
  const cell = cellHookData.cell;
  const isHead = cellHookData.section === "head";
  const styles = cell.styles || {};

  const lines = cell._khmerLines || (Array.isArray(cell.text) && cell.text.length > 0 ? cell.text : [String(cell.raw || "")]);
  const rawText = String(cell.raw || lines.join(" "));
  if (!rawText || !isKhmerText(rawText)) return;

  let textColor = isHead ? "#ffffff" : "#1e293b";
  if (Array.isArray(styles.textColor)) {
    textColor = `rgb(${styles.textColor[0]}, ${styles.textColor[1]}, ${styles.textColor[2]})`;
  }

  const halign = styles.halign || (isHead ? "center" : "left");
  const fontSizePt = styles.fontSize || (isHead ? 8.5 : 8);
  const fontWeight = isHead || styles.fontStyle === "bold" ? "bold" : "normal";

  const paddingLeft = typeof cell.padding === "function" ? cell.padding("left") : (cell.padding?.left ?? 2);
  const paddingRight = typeof cell.padding === "function" ? cell.padding("right") : (cell.padding?.right ?? 2);
  const paddingTop = typeof cell.padding === "function" ? cell.padding("top") : (cell.padding?.top ?? 2);
  const paddingBottom = typeof cell.padding === "function" ? cell.padding("bottom") : (cell.padding?.bottom ?? 2);

  const dataUrl = renderKhmerSnippet({
    lines,
    text: rawText,
    widthMm: cell.width,
    heightMm: cell.height,
    padding: { left: paddingLeft, right: paddingRight, top: paddingTop, bottom: paddingBottom },
    fontSizePt,
    fontWeight,
    textColor,
    halign,
    valign: styles.valign || "middle",
  });

  if (dataUrl) {
    doc.addImage(dataUrl, "PNG", cell.x, cell.y, cell.width, cell.height);
  }
}

export function drawKhmerText(doc, text, x, y, options = {}) {
  if (!text) return;
  const fontSizePt = options.fontSize || doc.getFontSize() || 11;
  const fontWeight = options.bold || options.fontWeight === "bold" ? "bold" : "normal";
  const textColor = options.color || "#1e293b";
  const halign = options.align || options.halign || "left";

  if (!isKhmerText(text)) {
    const safeText = typeof text === "string" ? text.replace(/·/g, "-") : text;
    doc.setFont("Battambang", fontWeight);
    doc.setFontSize(fontSizePt);
    doc.setTextColor(textColor);
    doc.text(safeText, x, y, { align: halign });
    return;
  }

  try {
    const cssFontSize = ptToCssPx(fontSizePt);
    const weightStr = fontWeight === "bold" ? "bold" : "normal";
    const scale = 4;

    const measureCanvas = document.createElement("canvas");
    const measureCtx = measureCanvas.getContext("2d");
    measureCtx.font = `${weightStr} ${cssFontSize}px 'Battambang', 'Kantumruy Pro', sans-serif`;
    const metrics = measureCtx.measureText(text);

    const safetyPad = 12;
    const cssWidth = Math.ceil(metrics.width + safetyPad * 2);
    const cssHeight = Math.ceil(cssFontSize * 1.6 + 8);

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(cssWidth * scale);
    canvas.height = Math.round(cssHeight * scale);
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    ctx.font = `${weightStr} ${cssFontSize}px 'Battambang', 'Kantumruy Pro', sans-serif`;
    ctx.fillStyle = textColor;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, safetyPad, cssHeight / 2);

    const dataUrl = canvas.toDataURL("image/png");
    const widthMm = cssPxToMm(cssWidth);
    const heightMm = cssPxToMm(cssHeight);
    const padMm = cssPxToMm(safetyPad);

    let drawX = x - padMm;
    if (halign === "center") drawX = x - widthMm / 2;
    else if (halign === "right") drawX = x - widthMm + padMm;

    doc.addImage(dataUrl, "PNG", drawX, y - heightMm / 2, widthMm, heightMm);
  } catch {
    const safeText = typeof text === "string" ? text.replace(/·/g, "-") : text;
    doc.setFont("Battambang", fontWeight);
    doc.setFontSize(fontSizePt);
    doc.setTextColor(textColor);
    doc.text(safeText, x, y, { align: halign });
  }
}
```

---

### 4. PDF Exporter
File: `src/admin/features/Order/utils/orderExport/exportOrdersPDF.js`

```javascript
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { setupBattambangFont } from "@/utils/pdfFontLoader";
import { isKhmerText, drawKhmerInAutoTableCell, drawKhmerText } from "@/utils/khmerPdfShaper";
import { getOrderExportTranslations, translateOrderStatus } from "./orderExportTranslations";

export async function exportOrdersToPDF(orders, reportPeriod, settings = {}, options = {}) {
  if (!orders || orders.length === 0) return;

  const language = options?.language || "en";
  const isKhmer = language.toLowerCase().startsWith("km");
  const t = getOrderExportTranslations(language);

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  const fontReady = await setupBattambangFont(doc);
  const fontName = isKhmer ? (fontReady ? "Battambang" : "helvetica") : "helvetica";

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  const shopName = settings?.shop_name || settings?.name || "";

  // 1. Header (Left: Shop Info)
  let currentY = 15;
  if (isKhmerText(shopName)) {
    drawKhmerText(doc, shopName, margin, currentY, { fontSize: 14, bold: true, color: "#1e293b" });
  } else {
    doc.setFont(fontName, "bold");
    doc.setFontSize(14);
    doc.setTextColor(30, 41, 59);
    doc.text(shopName, margin, currentY);
  }

  // 2. Header (Right: Report Title)
  if (isKhmer) {
    drawKhmerText(doc, t.reportTitle, pageWidth - margin, 15, { fontSize: 13, bold: true, color: "#870d4c", align: "right" });
  } else {
    doc.setFont(fontName, "bold");
    doc.setFontSize(13);
    doc.setTextColor(135, 13, 76);
    doc.text(t.reportTitle, pageWidth - margin, 15, { align: "right" });
  }

  // 3. Table Rows
  const tableData = orders.map((o, index) => [
    `#${String(index + 1).padStart(2, "0")}`,
    o.orderNo || `ORD-${o.id}`,
    o.customerPhone || "-",
    `$${Number(o.totalAmount || 0).toFixed(2)}`,
    translateOrderStatus(o.paymentStatus, language),
    o.orderDate || "-",
  ]);

  autoTable(doc, {
    startY: 32,
    head: [[t.colNo, t.colOrderNo, t.colCustomerPhone, t.colTotalAmount, t.colPaymentStatus, t.colOrderDate]],
    body: tableData,
    theme: "grid",
    styles: { font: fontName, fontSize: 8, valign: "middle" },
    headStyles: { fillColor: [135, 13, 76], textColor: [255, 255, 255], fontStyle: "bold", halign: "center" },

    willDrawCell(data) {
      if (isKhmerText(data.cell.raw)) {
        data.cell._khmerLines = Array.isArray(data.cell.text) && data.cell.text.length > 0 ? [...data.cell.text] : [String(data.cell.raw || "")];
        data.cell.text = []; // Empty native broken text
      }
    },
    didDrawCell(data) {
      if (isKhmerText(data.cell.raw)) {
        drawKhmerInAutoTableCell(doc, data);
      }
    },
  });

  // 4. Footer (All pages)
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const footerLeft = shopName ? `${shopName} - ${t.monthlyReport}` : t.monthlyReport;
    const footerRight = t.pageOf.replace("{current}", String(i)).replace("{total}", String(totalPages));

    if (isKhmer || isKhmerText(footerLeft)) {
      drawKhmerText(doc, footerLeft, margin, pageHeight - 8, { fontSize: 8, color: "#94a3b8" });
      drawKhmerText(doc, footerRight, pageWidth - margin, pageHeight - 8, { fontSize: 8, color: "#94a3b8", align: "right" });
    } else {
      doc.setFont(fontName, "normal");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(footerLeft, margin, pageHeight - 8);
      doc.text(footerRight, pageWidth - margin, pageHeight - 8, { align: "right" });
    }
  }

  doc.save("Order_Report.pdf");
}
```

---

### 5. Excel Exporter
File: `src/admin/features/Order/utils/orderExport/exportOrdersExcel.js`

```javascript
import * as XLSX from "xlsx";
import { getOrderExportTranslations, translateOrderStatus } from "./orderExportTranslations";

export function exportOrdersToExcel(orders, reportPeriod, settings = {}, options = {}) {
  if (!orders || orders.length === 0) return;

  const language = options?.language || "en";
  const t = getOrderExportTranslations(language);

  const shopName = settings?.shop_name || settings?.name || "";
  const period = reportPeriod || t.allDates;

  const exportData = orders.map((o, idx) => [
    `#${String(idx + 1).padStart(2, "0")}`,
    o.orderNo || `ORD-${o.id}`,
    o.customerPhone || "-",
    Number(o.totalAmount || 0),
    translateOrderStatus(o.paymentStatus, language),
    o.orderDate || "-",
  ]);

  const worksheetData = [
    ...(shopName ? [[shopName.toUpperCase()]] : []),
    [`${t.reportTitle} - ${period}`],
    [],
    [t.colNo, t.colOrderNo, t.colCustomerPhone, t.colTotalAmount, t.colPaymentStatus, t.colOrderDate],
    ...exportData,
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

  // Set explicit column widths
  worksheet["!cols"] = [
    { wch: 8 },   // No
    { wch: 20 },  // Order No
    { wch: 18 },  // Phone
    { wch: 16 },  // Total Amount
    { wch: 18 },  // Status
    { wch: 22 },  // Date
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Orders");
  XLSX.writeFile(workbook, "Order_Report.xlsx");
}
```

---

## 6. Common Pitfalls & Senior Best Practices

| # | Pitfall / Mistake | Why It Breaks | The Senior Fix |
|---|---|---|---|
| **1** | **Mutating `textColor` in `willDrawCell`** | Bleaches text (purple-on-purple or white-on-white) because `didDrawCell` reuses `cell.styles.textColor`. | Save lines with `cell._khmerLines = [...cell.text]` and set `cell.text = []`. Leave `textColor` untouched. |
| **2** | **Using Middle Dot `·` (U+00B7)** | Battambang TTF character map lacks `·`. `jsPDF` silently drops all characters from `·` to the end of the line. | Use standard ASCII hyphen ` - ` in strings or sanitize with `.replace(/·/g, "-")`. |
| **3** | **Single-Line Canvas Rendering** | AutoTable wraps long headers (e.g. `លេខទូរស័ព្ទអតិថិជន`) into 2 lines. Single-line canvas clips outside cell boundaries. | Calculate multi-line heights (`lineHeight = cssFontSize * 1.35`) and loop `ctx.fillText(lines[i], ...)`. |
| **4** | **Using `html2canvas` for PDF** | Tailwind CSS `oklch()` color parsing fails; produces huge, blurry raster images. | Use `jsPDF` + `jspdf-autotable` with high-DPI canvas overlay only for Khmer text. |
| **5** | **Empty Dataset Export** | Crashes table calculations or outputs an empty corrupted file. | Guard at the entry point: `if (!orders \|\| orders.length === 0) return;` and alert user via UI modal. |
| **6** | **Global Font Contamination in English** | Setting `fontName = "Battambang"` in English causes English symbols to break. | Use `isKhmer ? "Battambang" : "helvetica"` for standard PDF paths. |

---

*Keep this reference handy whenever building new export features (e.g., Customer Reports, Inventory Reports, Invoices) to ensure 100% font stability, performance, and UI consistency.*
