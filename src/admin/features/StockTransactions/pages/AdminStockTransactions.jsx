import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye } from "lucide-react";
import { useTranslation } from "react-i18next";
import PageHeader from "../../../components/common/PageHeader";
import DataTable from "../../../components/common/DataTable";
import DataTableSkeleton from "../../../components/common/DataTableSkeleton";
import Modal from "../../../components/common/Modal";
import Pagination from "../../../components/common/Pagination";
import Button from "../../../components/common/Button";
import { useStockTransactionsQuery } from "../../../../queries/stockTransactions/useStockTransactionQueries";
import { useProductsQuery } from "../../../../queries/products/useProductQueries";
import StockTransactionFilterBar from "../components/StockTransactionFilterBar";
import StockTransactionForm from "../components/StockTransactionForm";
import {
  STOCK_TRANSACTION_TYPE_LIST,
  STOCK_TRANSACTION_TYPE_META,
  getStockTransactionTypeMeta,
} from "../utils/stockTransactionTypes";

const ITEMS_PER_PAGE = 15;

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString();
}

export default function AdminStockTransactions() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [transactionType, setTransactionType] = useState("");
  const [productId, setProductId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formType, setFormType] = useState("STOCK_IN");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data: products = [] } = useProductsQuery();
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
  } = useStockTransactionsQuery({
    page,
    limit: ITEMS_PER_PAGE,
    transaction_type: transactionType || undefined,
    product_id: productId || undefined,
    search: debouncedSearch || undefined,
    start_date: startDate || undefined,
    end_date: endDate || undefined,
  });

  const transactions = data?.transactions || [];
  const pagination = data?.pagination || {
    page: 1,
    limit: ITEMS_PER_PAGE,
    total: 0,
    totalPages: 0,
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setTransactionType("");
    setProductId("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const openCreateModal = (type) => {
    setFormType(type);
    setIsFormModalOpen(true);
  };

  const columns = useMemo(
    () => [
       {
        header: t("common.createdAt"),
        render: (row) => (
          <span className="text-xs text-slate-500">{formatDateTime(row.created_at)}</span>
        ),
      },
      {
        header: t("stockTransactions.fields.transactionNo"),
        render: (row) => (
          <span className=" font-sans text-xs font-semibold text-slate-800">
            {row.transaction_no}
          </span>
        ),
      },
      {
        header: t("stockTransactions.fields.type"),
        render: (row) => {
          const meta = getStockTransactionTypeMeta(row.transaction_type);
          const TypeIcon = meta.Icon;
          return (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold ${meta.badgeClass}`}
            >
              <TypeIcon size={13} />
              {t(`stockTransactions.types.${row.transaction_type}`, {
                defaultValue: row.transaction_type,
              })}
            </span>
          );
        },
      },
      {
        header: t("stockTransactions.fields.items"),
        align: "right",
        render: (row) => (
          <span className="tabular-nums text-slate-700">{row.total_items}</span>
        ),
      },
      {
        header: t("stockTransactions.fields.totalQuantity"),
        align: "right",
        render: (row) => {
          const meta = getStockTransactionTypeMeta(row.transaction_type);
          return (
            <span className={`tabular-nums font-semibold ${meta.qtyClass}`}>
              {meta.isIncrease ? "+" : "-"}
              {row.total_quantity}
            </span>
          );
        },
      },
      {
        header: t("stockTransactions.fields.note"),
        render: (row) => (
          <span
            className="block max-w-[240px] truncate text-slate-600"
            title={row.note || ""}
          >
            {row.note || "-"}
          </span>
        ),
      },
      {
        header: t("stockTransactions.fields.createdBy"),
        render: (row) => (
          <span className="text-slate-700">
            {row.created_by_name || `#${row.created_by}`}
          </span>
        ),
      },
      {
        header: t("common.actions"),
        align: "right",
        render: (row) => (
          <button
            type="button"
            onClick={() => navigate(`/admin/stock-transactions/${row.id}`)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#9d1159] hover:bg-[#9d1159]/10 rounded transition-colors cursor-pointer"
          >
            <Eye size={14} />
            {t("stockTransactions.viewDetail")}
          </button>
        ),
      },
    ],
    [t, navigate]
  );

  const activeFormMeta = getStockTransactionTypeMeta(formType);

  return (
    <div className="space-y-6">
      {/* Reusable Modal for Manual Stock Transactions */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        icon={activeFormMeta.Icon}
        title={t(activeFormMeta.modalTitleKey)}
        size="lg"
      >
        <StockTransactionForm
          transactionType={formType}
          onTransactionTypeChange={setFormType}
          onSuccess={() => setIsFormModalOpen(false)}
          onCancel={() => setIsFormModalOpen(false)}
        />
      </Modal>

      {/* Header & Manual Actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="min-w-0">
          <PageHeader
            title={t("stockTransactions.title")}
            description={t("stockTransactions.description")}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {STOCK_TRANSACTION_TYPE_LIST.map((typeKey) => {
            const meta = STOCK_TRANSACTION_TYPE_META[typeKey];
            const TypeIcon = meta.Icon;
            return (
              <button
                key={typeKey}
                type="button"
                onClick={() => openCreateModal(typeKey)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold text-white rounded shadow-sm transition-colors cursor-pointer ${meta.actionButtonClass}`}
              >
                <TypeIcon size={16} />
                {t(`stockTransactions.types.${typeKey}`)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Order-style Filter Bar */}
      <StockTransactionFilterBar
        search={searchInput}
        onSearchChange={(e) => setSearchInput(e.target.value)}
        transactionType={transactionType}
        onTransactionTypeChange={(e) => {
          setTransactionType(e.target.value);
          setPage(1);
        }}
        productId={productId}
        onProductIdChange={(e) => {
          setProductId(e.target.value);
          setPage(1);
        }}
        products={products}
        fromDate={startDate}
        onFromDateChange={(e) => {
          setStartDate(e.target.value);
          setPage(1);
        }}
        toDate={endDate}
        onToDateChange={(e) => {
          setEndDate(e.target.value);
          setPage(1);
        }}
        onReset={handleResetFilters}
      />

      {/* Reusable DataTable + Pagination */}
      {isPending ? (
        <DataTableSkeleton columns={8} rows={6} />
      ) : isError ? (
        <div className="bg-white border border-rose-200 rounded p-8 text-center space-y-3">
          <p className="text-sm text-rose-600 font-medium">
            {error?.response?.data?.error ||
              error?.message ||
              t("stockTransactions.messages.loadError")}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {t("common.retry")}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col">
          <DataTable
            columns={columns}
            data={transactions}
            keyField="id"
            emptyMessage={t("stockTransactions.empty")}
          />
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
