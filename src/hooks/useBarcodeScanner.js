import { useEffect, useRef } from "react";

// Bluetooth HID scanners (especially with Shift/symbols) can have 80-140ms gaps
const DEFAULT_MAX_KEY_INTERVAL_MS = 150;
const DEFAULT_SCAN_END_DELAY_MS = 220;
const DEFAULT_MIN_LENGTH = 3;

const CODE_TO_ASCII = {
  Minus: ["-", "_"],
  Equal: ["=", "+"],
  BracketLeft: ["[", "{"],
  BracketRight: ["]", "}"],
  Backslash: ["\\", "|"],
  Semicolon: [";", ":"],
  Quote: ["'", '"'],
  Comma: [",", "<"],
  Period: [".", ">"],
  Slash: ["/", "?"],
  Space: [" ", " "],
  NumpadSubtract: ["-", "-"],
  NumpadAdd: ["+", "+"],
  NumpadDecimal: [".", "."],
  NumpadDivide: ["/", "/"],
  NumpadMultiply: ["*", "*"],
};

const DIGIT_SHIFT_SYMBOLS = [")", "!", "@", "#", "$", "%", "^", "&", "*", "("];

/**
 * Resolves a hardware keyboard event into a printable ASCII character.
 * Falls back to physical `event.code` when the OS keyboard layout is non-English
 * (e.g. Khmer keyboard) or IME returns "Process"/"Unidentified".
 */
export function resolveScannerChar({ key = "", code = "", shiftKey = false } = {}) {
  if (typeof key === "string" && key.length === 1 && /^[\x20-\x7E]$/.test(key)) {
    return key;
  }

  if (!code || typeof code !== "string") return "";

  if (code.startsWith("Key") && code.length === 4) {
    const letter = code.slice(3);
    return shiftKey ? letter.toUpperCase() : letter.toLowerCase();
  }

  if (code.startsWith("Digit") && code.length === 6) {
    const digit = code.slice(5);
    if (!shiftKey) return digit;
    return DIGIT_SHIFT_SYMBOLS[Number(digit)] ?? digit;
  }

  if (code.startsWith("Numpad") && code.length === 7 && /\d/.test(code[6])) {
    return code[6];
  }

  const mapped = CODE_TO_ASCII[code];
  if (mapped) {
    return shiftKey ? mapped[1] : mapped[0];
  }

  return "";
}

function isEditableElement(element) {
  if (!element) return false;
  const tagName = element.tagName;
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
    return true;
  }
  return Boolean(element.isContentEditable);
}

/**
 * Pure state machine for USB and Bluetooth keyboard-wedge barcode scanners.
 * Detects rapid scanner bursts and auto-triggers `onScan(code)` after a short
 * idle gap—no trailing Enter key required (also supports Enter/Tab if sent).
 */
export function createBarcodeScanDetector({
  onScan,
  maxKeyIntervalMs = DEFAULT_MAX_KEY_INTERVAL_MS,
  scanEndDelayMs = DEFAULT_SCAN_END_DELAY_MS,
  minLength = DEFAULT_MIN_LENGTH,
  schedule = (fn, ms) => setTimeout(fn, ms),
  cancel = (id) => clearTimeout(id),
} = {}) {
  let buffer = "";
  let lastKeyTime = 0;
  let fastBurstCount = 0;
  let timerId = null;

  const clearTimer = () => {
    if (timerId !== null) {
      cancel(timerId);
      timerId = null;
    }
  };

  const reset = () => {
    clearTimer();
    buffer = "";
    lastKeyTime = 0;
    fastBurstCount = 0;
  };

  const commit = ({ requireFastBurst = false } = {}) => {
    const code = buffer.trim();
    const isFastBurst = fastBurstCount >= Math.max(1, minLength - 1);
    reset();

    if (code.length < minLength) return false;
    if (requireFastBurst && !isFastBurst) return false;

    onScan?.(code);
    return true;
  };

  const handleKey = ({
    key,
    code = "",
    shiftKey = false,
    now = Date.now(),
    fromAllowedInput = false,
  } = {}) => {
    if (!key && !code) return false;

    if (key === "Enter" || key === "Tab") {
      if (buffer.trim().length >= minLength) {
        return commit({ requireFastBurst: fromAllowedInput });
      }
      reset();
      return false;
    }

    const char = resolveScannerChar({ key, code, shiftKey });
    if (!char) return false;

    const elapsed = lastKeyTime ? now - lastKeyTime : 0;

    if (lastKeyTime && elapsed <= maxKeyIntervalMs) {
      buffer += char;
      fastBurstCount += 1;
    } else {
      buffer = char;
      fastBurstCount = 0;
    }

    lastKeyTime = now;
    clearTimer();

    // Auto-complete the scan after a short silence window without needing Enter
    timerId = schedule(() => {
      timerId = null;
      commit({ requireFastBurst: true });
    }, scanEndDelayMs);

    return false;
  };

  return {
    handleKey,
    reset,
  };
}

/**
 * Listens for USB/Bluetooth hardware barcode scanner input on `window` and
 * automatically fires `onScan(code)` without requiring the scanner to send Enter.
 *
 * - Supports Khmer / non-English OS keyboard layouts via `event.code` fallback.
 * - Ignores typing in normal form inputs (name, phone, address, etc.).
 * - Still works when focused inside `allowedInputRef` (e.g. product SearchBar).
 */
export function useBarcodeScanner({
  onScan,
  enabled = true,
  allowedInputRef = null,
  maxKeyIntervalMs = DEFAULT_MAX_KEY_INTERVAL_MS,
  scanEndDelayMs = DEFAULT_SCAN_END_DELAY_MS,
  minLength = DEFAULT_MIN_LENGTH,
} = {}) {
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!enabled) return undefined;

    const detector = createBarcodeScanDetector({
      onScan: (code) => onScanRef.current?.(code),
      maxKeyIntervalMs,
      scanEndDelayMs,
      minLength,
    });

    const handleKeyDown = (event) => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;

      const target = event.target;
      const isAllowedInput = Boolean(
        allowedInputRef?.current && target === allowedInputRef.current
      );

      // Don't hijack typing in customer form fields or other inputs
      if (isEditableElement(target) && !isAllowedInput) {
        detector.reset();
        return;
      }

      const triggered = detector.handleKey({
        key: event.key,
        code: event.code,
        shiftKey: event.shiftKey,
        now: Date.now(),
        fromAllowedInput: isAllowedInput,
      });

      if (triggered && (event.key === "Enter" || event.key === "Tab")) {
        event.preventDefault();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      detector.reset();
    };
  }, [enabled, allowedInputRef, maxKeyIntervalMs, scanEndDelayMs, minLength]);
}
