import { ArrowDownLeft, ArrowUpRight, RotateCcw, PackageX } from "lucide-react";

export const STOCK_TRANSACTION_TYPE_LIST = [
  "STOCK_IN",
  "STOCK_OUT",
  "RETURN",
  "WASTE",
];

export const STOCK_TRANSACTION_TYPE_META = {
  STOCK_IN: {
    value: "STOCK_IN",
    isIncrease: true,
    Icon: ArrowDownLeft,
    badgeClass:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    qtyClass: "text-emerald-700 dark:text-emerald-400",
    selectorActiveClass:
      "border-emerald-600 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600 dark:border-emerald-400 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/50",
    actionButtonClass: "bg-emerald-600 hover:bg-emerald-700",
    modalTitleKey: "stockTransactions.manualStockIn",
    confirmKey: "stockTransactions.confirmStockIn",
    notePlaceholderKey: "stockTransactions.placeholders.noteIn",
  },
  STOCK_OUT: {
    value: "STOCK_OUT",
    isIncrease: false,
    Icon: ArrowUpRight,
    badgeClass:
      "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    qtyClass: "text-rose-700 dark:text-rose-400",
    selectorActiveClass:
      "border-rose-600 bg-rose-50 text-rose-700 ring-1 ring-rose-600 dark:border-rose-400 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-400/50",
    actionButtonClass: "bg-rose-600 hover:bg-rose-700",
    modalTitleKey: "stockTransactions.manualStockOut",
    confirmKey: "stockTransactions.confirmStockOut",
    notePlaceholderKey: "stockTransactions.placeholders.noteOut",
  },
  RETURN: {
    value: "RETURN",
    isIncrease: true,
    Icon: RotateCcw,
    badgeClass:
      "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
    qtyClass: "text-sky-700 dark:text-sky-400",
    selectorActiveClass:
      "border-sky-600 bg-sky-50 text-sky-700 ring-1 ring-sky-600 dark:border-sky-400 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-400/50",
    actionButtonClass: "bg-sky-600 hover:bg-sky-700",
    modalTitleKey: "stockTransactions.manualReturn",
    confirmKey: "stockTransactions.confirmReturn",
    notePlaceholderKey: "stockTransactions.placeholders.noteReturn",
  },
  WASTE: {
    value: "WASTE",
    isIncrease: false,
    Icon: PackageX,
    badgeClass:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    qtyClass: "text-amber-700 dark:text-amber-400",
    selectorActiveClass:
      "border-amber-600 bg-amber-50 text-amber-700 ring-1 ring-amber-600 dark:border-amber-400 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-400/50",
    actionButtonClass: "bg-amber-600 hover:bg-amber-700",
    modalTitleKey: "stockTransactions.manualWaste",
    confirmKey: "stockTransactions.confirmWaste",
    notePlaceholderKey: "stockTransactions.placeholders.noteWaste",
  },
};

export function getStockTransactionTypeMeta(type) {
  const key = String(type || "").trim().toUpperCase();
  return STOCK_TRANSACTION_TYPE_META[key] || STOCK_TRANSACTION_TYPE_META.STOCK_OUT;
}
