import React, { useCallback, useEffect, useState } from "react";
import {
  Bluetooth,
  Check,
  Copy,
  FileText,
  Minus,
  Monitor,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Usb,
  Wifi,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import Modal from "./Modal";
import {
  DEFAULT_PRINTER_SETTINGS,
  clampCopies,
  getPrinterSettings,
  runTestPrint,
  savePrinterSettings,
} from "../../../utils/printerSettings";
import Swal from "../../../lib/alert";

const CONNECTION_OPTIONS = [
  {
    value: "browser",
    icon: Monitor,
    labelKey: "printer.connSystem",
    fallback: "System / Default",
    descKey: "printer.connSystemDesc",
    descFallback: "Use PC or POS default printer",
  },
  {
    value: "usb",
    icon: Usb,
    labelKey: "printer.connUsb",
    fallback: "USB",
    descKey: "printer.connUsbDesc",
    descFallback: "Direct USB thermal/POS printer",
  },
  {
    value: "bluetooth",
    icon: Bluetooth,
    labelKey: "printer.connBluetooth",
    fallback: "Bluetooth",
    descKey: "printer.connBluetoothDesc",
    descFallback: "Wireless mobile/POS printer",
  },
  {
    value: "network",
    icon: Wifi,
    labelKey: "printer.connNetwork",
    fallback: "Network / LAN",
    descKey: "printer.connNetworkDesc",
    descFallback: "Connect via IP address",
  },
];

const PAPER_WIDTH_OPTIONS = [
  { value: "58mm", label: "58mm", subKey: "printer.paper58Sub", subFallback: "Small thermal" },
  { value: "80mm", label: "80mm", subKey: "printer.paper80Sub", subFallback: "Standard POS" },
];

const PRINTING_METHOD_OPTIONS = [
  { value: "thermal", labelKey: "printer.methodThermal", fallback: "Thermal (ESC/POS)" },
  { value: "driver", labelKey: "printer.methodDriver", fallback: "Normal (Via Driver)" },
];

const COPY_PRESETS = [1, 2, 3, 4, 5];

export default function PrinterSetupModal({ isOpen, onClose, onSaved }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(getPrinterSettings);
  const [detectedPrinters, setDetectedPrinters] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadPairedPrinters = useCallback(async (connectionType, requestNew = false) => {
    setRefreshing(true);
    try {
      const names = [];

      if (connectionType === "usb" && typeof navigator !== "undefined" && navigator.usb) {
        if (requestNew) {
          try {
            const picked = await navigator.usb.requestDevice({ filters: [] });
            const pickedName =
              [picked?.manufacturerName, picked?.productName].filter(Boolean).join(" ") ||
              `USB Printer (${picked?.vendorId ?? ""})`;
            names.push(pickedName);
            setForm((prev) => ({ ...prev, printerName: pickedName }));
          } catch (err) {
            if (err?.name !== "NotFoundError") {
              console.error("USB printer request failed:", err);
            }
          }
        }
        const devices = await navigator.usb.getDevices();
        devices.forEach((d) => {
          const n =
            [d?.manufacturerName, d?.productName].filter(Boolean).join(" ") ||
            `USB Printer (${d?.vendorId ?? ""})`;
          if (n && !names.includes(n)) names.push(n);
        });
      } else if (
        connectionType === "bluetooth" &&
        typeof navigator !== "undefined" &&
        navigator.bluetooth
      ) {
        if (requestNew) {
          try {
            const picked = await navigator.bluetooth.requestDevice({ acceptAllDevices: true });
            if (picked?.name) {
              names.push(picked.name);
              setForm((prev) => ({ ...prev, printerName: picked.name }));
            }
          } catch (err) {
            if (err?.name !== "NotFoundError") {
              console.error("Bluetooth printer request failed:", err);
            }
          }
        }
        if (typeof navigator.bluetooth.getDevices === "function") {
          const devices = await navigator.bluetooth.getDevices();
          devices.forEach((d) => {
            if (d?.name && !names.includes(d.name)) names.push(d.name);
          });
        }
      }

      setDetectedPrinters(names);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      const current = getPrinterSettings();
      setForm(current);
      loadPairedPrinters(current.connectionType, false);
    }
  }, [isOpen, loadPairedPrinters]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleConnectionChange = (nextConn) => {
    updateField("connectionType", nextConn);
    loadPairedPrinters(nextConn, false);
  };

  const handleRefreshPrinters = () => {
    const shouldPromptPicker =
      form.connectionType === "usb" || form.connectionType === "bluetooth";
    loadPairedPrinters(form.connectionType, shouldPromptPicker);
  };

  const handleReset = () => {
    setForm({ ...DEFAULT_PRINTER_SETTINGS });
  };

  const handleTestPrint = () => {
    const opened = runTestPrint(form);
    if (!opened) {
      Swal.fire({
        icon: "warning",
        title: t("common.error", "Error"),
        text: t("printer.popupBlocked", "Please allow pop-ups in your browser to run Test Print."),
        confirmButtonText: t("common.ok", "OK"),
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const saved = savePrinterSettings(form);
    if (typeof onSaved === "function") {
      onSaved(saved);
    }
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title: t("printer.savedSuccess", "Printer settings saved."),
      timer: 1800,
      showConfirmButton: false,
    });
    onClose();
  };

  const printerOptions = [
    ...(form.printerName && !detectedPrinters.includes(form.printerName)
      ? [form.printerName]
      : []),
    ...detectedPrinters,
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="inline-flex items-center gap-2 text-base">
          <Printer size={16} className="text-[#9d1159] dark:text-[#6fb0f0]" />
          <span className="leading-khmer">{t("printer.setupTitle", "Printer Setup")}</span>
        </span>
      }
      size="compact"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 -m-1">
        {/* 1. Connect Printer */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 leading-khmer">
            {t("printer.connectPrinter", "Connect Printer")}
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {CONNECTION_OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = form.connectionType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleConnectionChange(option.value)}
                  className={`relative flex items-center gap-2 rounded border px-2.5 py-2 text-left transition-all cursor-pointer ${
                    active
                      ? "border-[#9d1159] bg-[#9d1159]/5 dark:border-[#5092D5] dark:bg-[#193554]"
                      : "border-slate-200 bg-white hover:border-slate-300 dark:border-[#2A4E78] dark:bg-[#0C1D31] dark:hover:border-[#5092D5]"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded ${
                      active
                        ? "bg-[#9d1159] dark:bg-[#5092D5] text-white"
                        : "bg-slate-100 text-slate-600 dark:bg-[#163150] dark:text-slate-300"
                    }`}
                  >
                    <Icon size={13} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-800 dark:text-white leading-tight pr-3">
                    {t(option.labelKey, option.fallback)}
                  </span>
                  {active && (
                    <span className="absolute top-1.5 right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded bg-[#9d1159] dark:bg-[#5092D5] text-white">
                      <Check size={9} strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Printer Dropdown / Network Input + Refresh Button */}
          <div className="mt-2 flex items-center gap-1.5">
            {form.connectionType === "network" ? (
              <input
                type="text"
                value={form.networkAddress}
                onChange={(e) => updateField("networkAddress", e.target.value)}
                placeholder={t("printer.networkPlaceholder", "e.g. 192.168.1.100:9100")}
                className="flex-1 min-w-0 h-9 rounded border border-slate-300 dark:border-[#2A4E78] bg-white px-2.5 text-xs text-slate-800 outline-none focus:border-[#9d1159] dark:focus:border-[#5092D5]"
              />
            ) : (
              <select
                value={form.printerName}
                onChange={(e) => updateField("printerName", e.target.value)}
                aria-label={t("printer.selectPrinter", "Select Printer")}
                className="flex-1 min-w-0 h-9 rounded border border-slate-300 dark:border-[#2A4E78] bg-white px-2.5 text-xs text-slate-800 outline-none focus:border-[#9d1159] dark:focus:border-[#5092D5] cursor-pointer"
              >
                <option value="">
                  {t("printer.defaultSystemPrinter", "Default System Printer")}
                </option>
                {printerOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleRefreshPrinters}
              disabled={refreshing}
              title={t("printer.refreshPrinters", "Refresh Printers")}
              aria-label={t("printer.refreshPrinters", "Refresh Printers")}
              className="inline-flex h-9 items-center justify-center gap-1 px-2.5 rounded border border-slate-300 dark:border-[#3A6899] bg-slate-50 hover:bg-slate-100 dark:bg-[#193554] dark:hover:bg-[#22466e] text-xs font-semibold text-slate-700 dark:text-slate-100 transition-colors cursor-pointer shrink-0 disabled:opacity-60"
            >
              <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
              <span className="hidden sm:inline">
                {t("printer.refreshPrinters", "Refresh")}
              </span>
            </button>
          </div>
        </div>

        {/* 2. Paper Width (58mm / 80mm only) */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 leading-khmer">
            {t("printer.paperWidth", "Paper Width")}
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {PAPER_WIDTH_OPTIONS.map((option) => {
              const active = form.paperWidth === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => updateField("paperWidth", option.value)}
                  className={`flex items-center justify-center gap-1.5 h-9 rounded border px-2.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "border-[#9d1159] bg-[#9d1159] dark:border-[#5092D5] dark:bg-[#5092D5] text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-[#2A4E78] dark:bg-[#0C1D31] dark:text-slate-200 dark:hover:border-[#5092D5]"
                  }`}
                >
                  <span className="font-bold">{option.label}</span>
                  <span
                    className={`text-[10px] font-normal ${
                      active ? "text-white/80" : "text-slate-400"
                    }`}
                  >
                    ({t(option.subKey, option.subFallback)})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Printing Method */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 leading-khmer">
            {t("printer.printingMethod", "Printing Method")}
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {PRINTING_METHOD_OPTIONS.map((option) => {
              const active = form.printingMethod === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => updateField("printingMethod", option.value)}
                  className={`flex items-center justify-center gap-1.5 h-9 rounded border px-2.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "border-[#9d1159] bg-[#9d1159] dark:border-[#5092D5] dark:bg-[#5092D5] text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-[#2A4E78] dark:bg-[#0C1D31] dark:text-slate-200 dark:hover:border-[#5092D5]"
                  }`}
                >
                  <FileText size={13} className="shrink-0" />
                  <span className="truncate leading-khmer">
                    {t(option.labelKey, option.fallback)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Copies (Quantity of Invoice) */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 leading-khmer">
            {t("printer.copiesLabel", "Copies (Quantity of Invoice)")}
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 dark:border-[#2A4E78] bg-slate-50/70 dark:bg-[#0C1D31] p-2">
            <div className="inline-flex items-center gap-1.5">
              <Copy size={14} className="text-slate-500 dark:text-slate-300" />
              <div className="inline-flex items-center rounded border border-slate-300 dark:border-[#3A6899] bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => updateField("copies", clampCopies(form.copies - 1))}
                  disabled={form.copies <= 1}
                  aria-label="Decrease copies"
                  className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer transition-colors"
                >
                  <Minus size={13} />
                </button>
                <span className="w-8 text-center text-xs font-bold text-slate-800 dark:text-white select-none">
                  {form.copies}
                </span>
                <button
                  type="button"
                  onClick={() => updateField("copies", clampCopies(form.copies + 1))}
                  disabled={form.copies >= 10}
                  aria-label="Increase copies"
                  className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer transition-colors"
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {COPY_PRESETS.map((qty) => {
                const active = form.copies === qty;
                return (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => updateField("copies", qty)}
                    className={`w-7 h-7 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                      active
                        ? "border-[#9d1159] bg-[#9d1159] dark:border-[#5092D5] dark:bg-[#5092D5] text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-[#2A4E78] dark:bg-[#122842] dark:text-slate-200"
                    }`}
                  >
                    {qty}x
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions: Reset, Test Print, Cancel, Save */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-[#224368]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-slate-200 dark:border-[#2A4E78] bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:bg-[#0C1D31] dark:text-slate-300 transition-colors cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>{t("common.reset", "Reset")}</span>
            </button>

            <button
              type="button"
              onClick={handleTestPrint}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-slate-300 dark:border-[#3A6899] bg-slate-50 hover:bg-slate-100 dark:bg-[#193554] dark:hover:bg-[#22466e] text-xs font-semibold text-slate-700 dark:text-slate-100 transition-colors cursor-pointer"
            >
              <Printer size={13} />
              <span>{t("printer.testPrint", "Test Print")}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-3 rounded border border-slate-200 dark:border-[#2A4E78] bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:bg-[#0C1D31] dark:text-slate-300 transition-colors cursor-pointer"
            >
              {t("common.cancel", "Cancel")}
            </button>
            <button
              type="submit"
              className="h-8 px-3.5 rounded bg-[#9d1159] hover:bg-[#850b4a] dark:bg-[#5092D5] dark:hover:bg-[#3d7fc2] text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
            >
              {t("common.save", "Save")}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
