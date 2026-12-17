import test from "node:test";
import assert from "node:assert/strict";
import {
  applyMonochromeThreshold,
  clampThreshold,
  fitLogoDimensions,
  getThermalLogoCacheKey,
  getThermalReceiptPrintStyles,
  THERMAL_80MM_PAPER_WIDTH,
  THERMAL_80MM_PRINTABLE_WIDTH,
} from "./thermalPrint.js";

test("applyMonochromeThreshold converts dark pixels to pure black and light/transparent pixels to pure white", () => {
  // 3 pixels: dark gray (40,40,40,255), light gray (220,220,220,255), transparent black (0,0,0,0)
  const pixels = new Uint8ClampedArray([
    40, 40, 40, 255,
    220, 220, 220, 255,
    0, 0, 0, 0,
  ]);

  applyMonochromeThreshold(pixels, { threshold: 160 });

  assert.deepEqual(Array.from(pixels), [
    0, 0, 0, 255,
    255, 255, 255, 255,
    255, 255, 255, 255,
  ]);
});

test("applyMonochromeThreshold respects adjustable threshold values", () => {
  const makeGray = () => new Uint8ClampedArray([150, 150, 150, 255]);

  const lowCutoff = applyMonochromeThreshold(makeGray(), { threshold: 100 });
  assert.deepEqual(Array.from(lowCutoff), [255, 255, 255, 255]);

  const highCutoff = applyMonochromeThreshold(makeGray(), { threshold: 200 });
  assert.deepEqual(Array.from(highCutoff), [0, 0, 0, 255]);
});

test("fitLogoDimensions preserves aspect ratio and avoids upscaling", () => {
  assert.deepEqual(fitLogoDimensions(400, 200, 200, 200), { width: 200, height: 100 });
  assert.deepEqual(fitLogoDimensions(100, 50, 220, 220), { width: 100, height: 50 });
  assert.deepEqual(fitLogoDimensions(0, 100, 220, 220), { width: 0, height: 0 });
});

test("clampThreshold and cache key normalize options safely", () => {
  assert.equal(clampThreshold(-20), 0);
  assert.equal(clampThreshold(300), 255);
  assert.equal(clampThreshold(145.6), 146);

  const keyA = getThermalLogoCacheKey("https://cdn.example.com/logo.png", { threshold: 160 });
  const keyB = getThermalLogoCacheKey("https://cdn.example.com/logo.png", { threshold: 180 });
  assert.notEqual(keyA, keyB);
});

test("getThermalReceiptPrintStyles targets 80mm paper, 72mm printable width, pure black text, and Khmer fonts", () => {
  const css = getThermalReceiptPrintStyles();
  assert.ok(css.includes(`size: ${THERMAL_80MM_PAPER_WIDTH} auto;`));
  assert.ok(css.includes(`width: ${THERMAL_80MM_PRINTABLE_WIDTH} !important;`));
  assert.ok(css.includes("color: #000000 !important;"));
  assert.ok(css.includes("border-color: #000000 !important;"));
  assert.ok(css.includes("Kantumruy Pro"));
  assert.ok(css.includes(".thermal-print-logo"));
});
