import test from "node:test";
import assert from "node:assert/strict";
import {
  getProductBarcodeValue,
  findProductByBarcode,
} from "./productBarcode.js";
import {
  createBarcodeScanDetector,
  resolveScannerChar,
} from "../../../../hooks/useBarcodeScanner.js";

test("getProductBarcodeValue keeps short numeric SKU or generates 13-digit numeric barcode", () => {
  assert.equal(getProductBarcodeValue({ id: 12, sku: "2000342812390" }), "2000342812390");
  assert.equal(getProductBarcodeValue({ id: 12, sku: "SKU-LONG-ALPHANUMERIC-001" }), "2000000000121");
  assert.equal(getProductBarcodeValue({ id: 12, sku: "" }), "2000000000121");
  assert.match(getProductBarcodeValue({ id: 7 }), /^200\d{10}$/);
});

test("findProductByBarcode matches generated 13-digit numeric barcode and raw SKU", () => {
  const products = [
    { id: 1, name: "Cream", sku: "SKU-100", status: "0" },
    { id: 2, name: "Serum", sku: "", status: "0" },
    { id: 3, name: "Old Item", sku: "SKU-OLD", status: "1" },
  ];

  const creamCode = getProductBarcodeValue(products[0]);
  const serumCode = getProductBarcodeValue(products[1]);

  assert.equal(findProductByBarcode(products, creamCode)?.id, 1);
  assert.equal(findProductByBarcode(products, "sku-100")?.id, 1);
  assert.equal(findProductByBarcode(products, serumCode)?.id, 2);
  assert.equal(findProductByBarcode(products, "SKU-OLD", { activeOnly: true }), null);
  assert.equal(findProductByBarcode(products, "SKU-OLD", { activeOnly: false })?.id, 3);
  assert.equal(findProductByBarcode(products, "UNKNOWN"), null);
});

test("createBarcodeScanDetector auto-triggers without Enter after rapid scanner burst", () => {
  const scanned = [];
  let scheduledFn = null;
  let scheduledId = 0;

  const detector = createBarcodeScanDetector({
    onScan: (code) => scanned.push(code),
    maxKeyIntervalMs: 80,
    scanEndDelayMs: 120,
    minLength: 3,
    schedule: (fn) => {
      scheduledFn = fn;
      scheduledId += 1;
      return scheduledId;
    },
    cancel: () => {
      scheduledFn = null;
    },
  });

  // Simulate hardware scanner sending "SKU-100" every 15ms without pressing Enter
  const chars = "SKU-100".split("");
  let time = 1000;
  for (const ch of chars) {
    detector.handleKey({ key: ch, now: time });
    time += 15;
  }

  assert.equal(scanned.length, 0);
  assert.ok(scheduledFn, "idle completion timer should be scheduled");

  // Idle delay elapses -> auto-scan triggers without Enter
  scheduledFn();
  assert.deepEqual(scanned, ["SKU-100"]);
});

test("createBarcodeScanDetector ignores slow manual typing without Enter", () => {
  const scanned = [];
  let scheduledFn = null;

  const detector = createBarcodeScanDetector({
    onScan: (code) => scanned.push(code),
    maxKeyIntervalMs: 80,
    scanEndDelayMs: 120,
    minLength: 3,
    schedule: (fn) => {
      scheduledFn = fn;
      return 1;
    },
    cancel: () => {
      scheduledFn = null;
    },
  });

  // Human typing ~200ms per key
  let time = 1000;
  for (const ch of "SKU-100") {
    detector.handleKey({ key: ch, now: time });
    time += 200;
  }

  if (scheduledFn) scheduledFn();
  assert.deepEqual(scanned, []);
});

test("createBarcodeScanDetector still supports immediate Enter from scanners that send Enter", () => {
  const scanned = [];
  const detector = createBarcodeScanDetector({
    onScan: (code) => scanned.push(code),
    schedule: () => 1,
    cancel: () => {},
  });

  let time = 500;
  for (const ch of "PROD-9") {
    detector.handleKey({ key: ch, now: time });
    time += 12;
  }
  detector.handleKey({ key: "Enter", now: time + 10 });

  assert.deepEqual(scanned, ["PROD-9"]);
});

test("resolveScannerChar falls back to event.code when OS keyboard is Khmer or IME", () => {
  assert.equal(resolveScannerChar({ key: "ស", code: "KeyS", shiftKey: true }), "S");
  assert.equal(resolveScannerChar({ key: "ក", code: "KeyK", shiftKey: true }), "K");
  assert.equal(resolveScannerChar({ key: "Process", code: "Minus", shiftKey: false }), "-");
  assert.equal(resolveScannerChar({ key: "១", code: "Digit1", shiftKey: false }), "1");
});

test("createBarcodeScanDetector handles slower Bluetooth bursts (120ms) and Khmer layout without Enter", () => {
  const scanned = [];
  let scheduledFn = null;

  const detector = createBarcodeScanDetector({
    onScan: (code) => scanned.push(code),
    schedule: (fn) => {
      scheduledFn = fn;
      return 1;
    },
    cancel: () => {
      scheduledFn = null;
    },
  });

  const events = [
    { key: "ស", code: "KeyS", shiftKey: true },
    { key: "ក", code: "KeyK", shiftKey: true },
    { key: "ុ", code: "KeyU", shiftKey: true },
    { key: "-", code: "Minus", shiftKey: false },
    { key: "១", code: "Digit1", shiftKey: false },
    { key: "០", code: "Digit0", shiftKey: false },
    { key: "០", code: "Digit0", shiftKey: false },
  ];

  let time = 1000;
  for (const ev of events) {
    detector.handleKey({ ...ev, now: time });
    time += 120; // Slower Bluetooth HID interval
  }

  assert.ok(scheduledFn);
  scheduledFn();
  assert.deepEqual(scanned, ["SKU-100"]);
});

test("createBarcodeScanDetector supports Tab suffix from USB/Bluetooth scanners", () => {
  const scanned = [];
  const detector = createBarcodeScanDetector({
    onScan: (code) => scanned.push(code),
    schedule: () => 1,
    cancel: () => {},
  });

  let time = 200;
  for (const ch of "SKU-42") {
    detector.handleKey({ key: ch, now: time });
    time += 20;
  }
  detector.handleKey({ key: "Tab", now: time + 20 });

  assert.deepEqual(scanned, ["SKU-42"]);
});
