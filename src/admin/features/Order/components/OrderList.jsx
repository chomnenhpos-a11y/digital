import React from "react";
import { Phone, MapPin, Printer, AlertCircle, Package, Wallet, ReceiptText, SquarePen, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useUpdateOrderStatusMutation } from "../../../../queries/orders/useOrderQueries";
import DataTable from "../../../components/common/DataTable";
import { canDeleteOrder } from "../../../../utils/orderRules.js";
import { useAuth } from "../../../../hooks/useAuth";
import { normalizeRole } from "../../../../routes/adminRouteAccess.js";
import { useShopCurrency } from "../../../../hooks/useShopCurrency";

export default function OrderList({ orders, onEdit, onRecordPayment, onDelete, isDeleting = false }) {
  const { t } = useTranslation();
  const { formatDual } = useShopCurrency();
  const { user } = useAuth();
  const showDeleteButton = ["System", "Admin"].includes(normalizeRole(user?.role));
  const updateOrderStatusMutation = useUpdateOrderStatusMutation();

  const updateOrderStatus = (orderId, newStatus) => {
    updateOrderStatusMutation.mutate({ orderId, newStatus });
  };

  const statusConfig = {
    Pending: {
      styles: "bg-amber-100 text-amber-800",
      label: t('dashboard.statusPending'),
      icon: <AlertCircle className="w-4 h-4 mr-1" />
    },
    Pickup: {
      styles: "bg-[#870d4c]/10 text-[#9d1159]",
      label: t('dashboard.statusPickedUp'),
    },
    Delivering: {
      styles: "bg-purple-100 text-purple-800",
      label: t('dashboard.statusDelivering'),
      icon: <Package className="w-4 h-4 mr-1" />
    },
    Completed: {
      styles: "bg-green-100 text-green-700",
      label: t('dashboard.statusCompleted'),
    },
    Cancelled: {
      styles: "bg-rose-100 text-rose-800",
      label: t('dashboard.statusCancelled'),
      icon: <Package className="w-4 h-4 mr-1" />
    },
  };
  const columns = [
    {
      header: t('order.noLabel'),
      accessor: "id",
      render: (order) => (
        <div className="font-bold text-[#870d4c]"># {order.orderNo || `ORD-${order.orderNumber}`}</div>
      ),
    },
    {
      header: t('order.customer'),
      accessor: "customer",
      render: (order) => (
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Phone size={12} className="text-slate-400" />
            <span>{order.customerPhone || order.phone || "—"}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 max-w-[200px] truncate">
            <MapPin size={12} className="text-slate-400 flex-shrink-0" />
            <span className="truncate">
              {order.customerAddress || order.address || "—"}
            </span>
          </div>
        </div>
      ),
    },
    {
      header: t('order.totalCol'),
      accessor: "totalAmount",
      render: (order) => {
        const total = Number(order.totalAmount || order.total || 0);
        const fmt = formatDual(total);
        return (
          <div className="leading-tight text-center">
            <div className="tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              {fmt.primary}
            </div>
            {fmt.secondary && (
              <div className="text-[11px] tabular-nums font-semibold text-emerald-600/80 dark:text-emerald-400/80 whitespace-nowrap mt-0.5">
                {fmt.secondary}
              </div>
            )}
          </div>
        );
      },
    },
    {
      header: t('order.subtotal'),
      accessor: "subtotal",
      render: (order) => {
        const total = Number(order.totalAmount || 0);
        const delivery = Number(order.deliveryFee || 0);
        const subtotal = total - delivery;
        const fmt = formatDual(subtotal);
        return (
          <div className="leading-tight text-center">
            <div className="tabular-nums font-semibold text-red-500 whitespace-nowrap">{fmt.primary}</div>
            {fmt.secondary && (
              <div className="text-[11px] tabular-nums font-semibold text-red-400/90 whitespace-nowrap mt-0.5">
                {fmt.secondary}
              </div>
            )}
          </div>
        );
      },
    },
    {
      header: t('order.deliveryFee'),
      accessor: "deliveryFee",
      align: "center",
      render: (order) => {
        const feeFmt = formatDual(Number(order.deliveryFee || 0));
        return (
          <div className="leading-tight text-center">
            <div className="font-bold text-center text-slate-400">
              {order.deliveryProvider?.name || "Cash"}
            </div>
            <div className="text-xs tabular-nums font-semibold text-center text-slate-500 mt-0.5 whitespace-nowrap">
              {feeFmt.primary} 
              {feeFmt.secondary ? `${feeFmt.secondary}` : ""}
            </div>
          </div>
        );
      },
    },
    {
      header: t('order.deliveryStatus'),
      accessor: "status",
      render: (order) => {
        const config = statusConfig[order.status] || {
          styles: "bg-[#fcfafb] text-gray-700",
          label: order.status || t('order.unknownStatus'),
        };

        return (
          <select
            value={order.status || "Pending"}
            disabled={isDeleting}
            onChange={(e) => updateOrderStatus(order.id, e.target.value)}
            className={`text-xs px-2.5 py-1.5 rounded font-bold outline-none cursor-pointer border-none ${config.styles}`}
          >
            {Object.entries(statusConfig).map(([key, config]) => (
              <option key={key} value={key}>
                {config.label}
              </option>
            ))}
          </select>
        );
      },
    },
    {
      header: t('common.paymentStatus'),
      accessor: "paymentStatus",
      render: (order) => {
        const status = order.paymentStatus || "Unpaid";
        const canAddPayment =
          Boolean(onRecordPayment) &&
          order.status !== "Cancelled" &&
          status !== "Paid";
        const badgeStyle =
          status === "Paid"
            ? "bg-green-100 text-green-700"
            : status === "Partial"
            ? "bg-amber-100 text-amber-800"
            : "bg-red-100 text-red-700";

        return (
          <div className="flex items-start gap-1">
            <span className={`text-xs px-2 py-1.5 rounded font-bold ${badgeStyle}`}>
              {status === "Paid"
                ? t('common.paid')
                : status === "Partial"
                ? t('payment.partial', 'Partial')
                : t('order.unpaid')}
            </span>
            {canAddPayment && (
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => onRecordPayment(order)}
                className="inline-flex items-center gap-1 text-[11px] py-1 rounded  font-semibold text-[#9d1159] hover:underline cursor-pointer disabled:opacity-40"
              >
                <Wallet size={15} />
                <span>{t('payment.payBtn', 'Pay')}</span>
              </button>
            )}
          </div>
        );
      },
    },
    {
      header: t('order.seller'),
      accessor: "seller",
      render: (order) => (
        <div className="text-sm text-slate-600">
          {order.seller?.name || order.seller?.sellerName || "—"}
        </div>
      ),
    },
    {
      header: t('order.date'),
      render: (row) => (
        <span className="text-sm text-slate-600">
          {row.createdAt
            ? new Date(row.createdAt).toLocaleString("km-KH", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "—"}
        </span>
      ),
    },
    {
      header: t('common.actions'),
      accessor: "actions",
      align: "right",
      render: (order) => (
        <div className="flex justify-end gap-2">
          <button
            onClick={() => onEdit(order)}
            disabled={isDeleting}
            className="p-1.5 text-slate-500 hover:text-[#9d1159] hover:bg-blue-50 rounded transition-colors"
            title={t('order.edit')}
          >
            <SquarePen size={16} className="text-yellow-600" />
          </button>
          <Link
            to={`/print/receipt/${order?.orderNo || order?.orderNumber || order?.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
            title={t('order.receipt')}
          >
            <Printer size={16} className="text-violet-500" />
          </Link>
          <Link
            to={`/print/sticker/${order?.orderNo || order?.orderNumber || order?.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 text-slate-500 hover:text-violet-600 hover:bg-violet-50 rounded transition-colors"
            title={t('order.sticker')}
          >
            <ReceiptText size={16} className="text-red-500" />
          </Link>
          {showDeleteButton && (
            <button
              type="button"
              onClick={() => onDelete(order.id)}
              disabled={!onDelete || !canDeleteOrder(order) || isDeleting || updateOrderStatusMutation.isPending}
              className="rounded p-1.5 text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
              aria-label={t('common.delete')}
              title={canDeleteOrder(order) ? t('common.delete') : t('order.deleteNotAllowed')}
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={[...orders].sort((a, b) => b.id - a.id)}
      keyField="id"
    />
  );
}
