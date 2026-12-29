import React, { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  User,
  FileText,
  Package,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import PageHeader from "../../../components/common/PageHeader";
import DataTable from "../../../components/common/DataTable";
import DataTableSkeleton from "../../../components/common/DataTableSkeleton";
import Button from "../../../components/common/Button";
import { useStockTransactionDetailQuery } from "../../../../queries/stockTransactions/useStockTransactionQueries";

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString();
}

export default function AdminStockTransactionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const {
    data: transaction,
    isPending,
    isError,
    error,
    refetch,
  } = useStockTransactionDetailQuery(id);

  const [brokenImages, setBrokenImages] = useState({});
  const baseUrl = useMemo(
    () => import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "",
    []
  );

  const isStockIn = transaction?.transaction_type === "STOCK_IN";

  const itemColumns = useMemo(
    () => [
      {
        header: t("stockTransactions.fields.product"),
        render: (item) => {
          const rawImg = item.product_image;
          const imgUrl = rawImg
            ? rawImg.startsWith("http")
              ? rawImg
              : `${baseUrl}${rawImg.startsWith("/") ? "" : "/"}${rawImg}`
            : "";
          const showImg = Boolean(imgUrl) && !brokenImages[item.id];

          return (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 shrink-0 overflow-hidden flex items-center justify-center">
                {showImg ? (
                  <img
                    src={imgUrl}
                    alt={item.product_name || `#${item.product_id}`}
                    className="w-full h-full object-cover"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                    }
                  />
                ) : (
                  <Package className="w-4 h-4 text-slate-400" />
                )}
              </div>
              <div className="min-w-0">
                <div className="font-medium text-slate-800 dark:text-slate-100 truncate">
                  {item.product_name || `#${item.product_id}`}
                </div>
                {item.sku && (
                  <div className="text-xs text-slate-400 font-mono">{item.sku}</div>
                )}
              </div>
            </div>
          );
        },
      },
      {
        header: t("stockTransactions.fields.before"),
        align: "right",
        render: (item) => (
          <span className="text-slate-600 dark:text-slate-300 tabular-nums">
            {item.quantity_before}
          </span>
        ),
      },
      {
        header: t("stockTransactions.fields.quantity"),
        align: "right",
        render: (item) => (
          <span
            className={`font-semibold tabular-nums ${
              isStockIn
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-rose-700 dark:text-rose-400"
            }`}
          >
            {isStockIn ? "+" : "-"}
            {item.quantity}
          </span>
        ),
      },
      {
        header: t("stockTransactions.fields.after"),
        align: "right",
        render: (item) => (
          <span className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
            {item.quantity_after}
          </span>
        ),
      },
    ],
    [t, isStockIn, baseUrl, brokenImages],
  );

  return (
    <div className="space-y-6">
      {/* Top Bar: Back + Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="min-w-0">
            <PageHeader
              title={
                transaction?.transaction_no ||
                t("stockTransactions.detailTitle")
              }
              description={t("stockTransactions.detailTitle")}
            />
          </div>
        </div>
        <div className="flex gap-3">
          {transaction && (
            <span
              className={`self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold ${
                isStockIn
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
              }`}
            >
              {isStockIn ? (
                <ArrowDownLeft size={14} />
              ) : (
                <ArrowUpRight size={14} />
              )}
              {t(`stockTransactions.types.${transaction.transaction_type}`, {
                defaultValue: transaction.transaction_type,
              })}
            </span>
          )}
          <button
            type="button"
            onClick={() => navigate("/admin/stock-transactions")}
            className="mt-0.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium border border-slate-200 dark:border-[#3A6899] rounded bg-white dark:bg-[#0C1D31] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#132943] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft size={16} />
            {t("common.back")}
          </button>
        </div>
      </div>

      {/* Body */}
      {isPending ? (
        <DataTableSkeleton columns={4} rows={5} />
      ) : isError ? (
        <div className="bg-white border border-rose-200 dark:border-red-500/40 rounded p-8 text-center space-y-3">
          <p className="text-sm text-red-600 dark:text-red-400 font-medium">
            {error?.response?.data?.error ||
              error?.message ||
              t("stockTransactions.messages.loadError")}
          </p>
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/admin/stock-transactions")}
            >
              {t("common.back")}
            </Button>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              {t("common.retry")}
            </Button>
          </div>
        </div>
      ) : !transaction ? (
        <div className="bg-white border border-slate-200 rounded p-10 text-center space-y-3">
          <p className="text-sm text-slate-500">
            {t("stockTransactions.empty")}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/admin/stock-transactions")}
          >
            {t("common.back")}
          </Button>
        </div>
      ) : (
        <>
          {/* Summary Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 rounded bg-white border border-slate-200 shadow-xs">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                {t("stockTransactions.fields.transactionNo")}
              </p>
              <p className="text-sm font-mono font-bold text-slate-800 dark:text-slate-100 mt-1">
                {transaction.transaction_no}
              </p>
            </div>

            <div className="flex items-start gap-2">
              <User size={15} className="text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {t("stockTransactions.fields.createdBy")}
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-200 font-medium mt-0.5">
                  {transaction.created_by_name || `#${transaction.created_by}`}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Calendar size={15} className="text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {t("common.createdAt")}
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-200 mt-0.5">
                  {formatDateTime(transaction.created_at)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                {t("stockTransactions.fields.totalQuantity")}
              </p>
              <p
                className={`text-base font-bold tabular-nums mt-0.5 ${
                  isStockIn
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-rose-700 dark:text-rose-400"
                }`}
              >
                {isStockIn ? "+" : "-"}
                {transaction.total_quantity}{" "}
                <span className="text-xs font-normal text-slate-500">
                  ({transaction.total_items}{" "}
                  {t("stockTransactions.fields.items")})
                </span>
              </p>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex items-start gap-2 pt-3 border-t border-slate-100 dark:border-[#2B4C73]">
              <FileText size={15} className="text-slate-400 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {t("stockTransactions.fields.note")}
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-200 break-words mt-0.5">
                  {transaction.note || "-"}
                </p>
              </div>
            </div>
          </div>

          {/* Line Items Section */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
              <Package size={14} />
              {t("stockTransactions.fields.items")} ({transaction.total_items})
            </h4>

            <DataTable
              columns={itemColumns}
              data={transaction.items || []}
              keyField="id"
              emptyMessage={t("stockTransactions.empty")}
            />
          </div>

          {/* Immutable Audit Notice */}
          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 dark:text-amber-200 dark:bg-amber-950/40 dark:border-amber-500/40 rounded px-3.5 py-2.5">
            {t("stockTransactions.immutableNotice")}
          </div>
        </>
      )}
    </div>
  );
}
