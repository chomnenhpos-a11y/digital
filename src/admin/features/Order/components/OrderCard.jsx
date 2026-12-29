import React from 'react'
import {
  Phone,
  MapPin,
  Printer,
  Clock,
  ChevronDown,
  Package,
  FileText,
  FileEdit,
  Trash2,
  Wallet
} from 'lucide-react'
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next'
import { useUpdateOrderStatusMutation } from '../../../../queries/orders/useOrderQueries'
import { canDeleteOrder } from '../../../../utils/orderRules.js'
import { useShopCurrency } from '../../../../hooks/useShopCurrency'

export default function OrderCard({ order, onEdit, onRecordPayment, onDelete, isDeleting = false }) {
  const { t } = useTranslation()
  const { formatDualText, formatPrimary } = useShopCurrency()
  const updateOrderStatusMutation = useUpdateOrderStatusMutation();

  const updateOrderStatus = (orderId, newStatus) => {
    updateOrderStatusMutation.mutate({ orderId, newStatus })
  }

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Pending':
        return 'bg-amber-50 text-amber-700 border-amber-200'
      case 'Pickup':
        return 'bg-[#870d4c]/5 text-[#9d1159] border-[#870d4c]/20'
      case 'Delivering':
        return 'bg-purple-50 text-purple-700 border-purple-200'
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200'
      case 'Cancelled':
        return 'bg-rose-50 text-rose-700 border-rose-200'
      default:
        return 'bg-[#fcfafb] text-slate-600 border-slate-200'
    }
  }


  const formatCurrency = (amount) => formatDualText(Number(amount || 0))

  const totalAmount = Number(order?.totalAmount || order?.total || 0)
  const deliveryFee = Number(order?.deliveryFee || 0)
  const subtotal = totalAmount - deliveryFee

  return (
    <div className="group flex h-full min-w-0 w-full flex-col overflow-hidden rounded sm:rounded border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">

      <div className="h-1 bg-gradient-to-r from-[#870d4c] via-[#9d1159] to-[#5092D5] dark:from-[#5092D5] dark:via-[#38BDF8] dark:to-[#2E6FB2]" />

      {/* Header */}
      <div className="relative overflow-hidden border-b border-slate-200 bg-slate-50 dark:bg-[#0C1D31] px-3 py-2.5">
        <div className="relative z-10 flex min-w-0 items-center justify-between gap-2">

          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-slate-200 bg-white text-[#870d4c] shadow-xs">
              <Package className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-xs font-bold tracking-tight text-slate-900">
                  #{order?.id}
                </span>

                <span className="max-w-[110px] truncate rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 sm:max-w-none">
                  {order?.orderNo || `ORD-${order?.orderNumber}`}
                </span>
              </div>

              <div className="mt-0.5 flex min-w-0 items-center gap-1 text-[10px] font-medium text-slate-500">
                <Clock className="h-2.5 w-2.5 shrink-0 text-slate-400" />
                <span className="truncate">
                  {order?.createdAt
                    ? new Date(order.createdAt).toLocaleString("km-KH", {
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="relative shrink-0">
            <select
              aria-label="Order Status"
              value={order?.status || 'Pending'}
              disabled={isDeleting}
              onChange={(e) => updateOrderStatus(order.id, e.target.value)}
              className={`appearance-none rounded border pl-2.5 pr-6 py-1 text-[11px] font-bold shadow-xs outline-none transition-all cursor-pointer ${getStatusStyle(order?.status)}`}
            >
              <option value="Pending">{t('dashboard.statusPending')}</option>
              <option value="Pickup">{t('dashboard.statusPickedUp')}</option>
              <option value="Delivering">{t('dashboard.statusDelivering')}</option>
              <option value="Completed">{t('dashboard.statusCompleted')}</option>
              <option value="Cancelled">{t('dashboard.statusCancelled')}</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 opacity-80 dark:text-white" />
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 px-3 py-3">
        <div className="space-y-2.5">

          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-slate-200 bg-[#fcfafb] text-slate-500">
              <Phone className="h-3.5 w-3.5" />
            </div>

            <div className="min-w-0 flex-1">
              <span className="block text-[11px] text-slate-500 font-medium leading-tight">
                {t('order.phone')}
              </span>

              <p className="truncate text-xs font-semibold text-slate-800 mt-0.5">
                {order?.customerPhone || order?.phone || t('order.noPhone')}
              </p>
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-slate-200 bg-[#fcfafb] text-slate-500 mt-0.5">
              <MapPin className="h-3.5 w-3.5" />
            </div>

            <div className="min-w-0 flex-1">
              <span className="block text-[11px] text-slate-500 font-medium leading-tight">
                {t('order.addressLabel')}
              </span>

              <p className="line-clamp-2 break-words text-xs font-medium leading-4 text-slate-700 mt-0.5">
                {order?.customerAddress || order?.address || t('order.noAddress')}
              </p>
            </div>
          </div>

        </div>
      </div>

      {/* Pricing */}
      <div className="mt-auto border-y border-slate-200 bg-[#fcfafb] px-3 py-2.5">
        <div className="flex justify-between items-center text-xs font-medium mb-1.5 gap-2">
          <span className="text-slate-500 shrink-0">{t('order.itemPrice')}</span>
          <span className="font-semibold text-slate-800 text-right truncate">
            {formatCurrency(subtotal)}
          </span>
        </div>

        <div className="flex justify-between items-center text-xs font-medium mb-2 gap-2">
          <span className="text-slate-500 shrink-0">{t('order.deliveryService')}</span>
          <span className="font-semibold text-slate-800 text-right truncate">
            {formatCurrency(deliveryFee)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2">
          <span className="text-xs text-slate-900 font-bold shrink-0">
            {t('order.total')}
          </span>

          <span className="shrink-0 text-sm font-black text-[#870d4c]">
            {formatCurrency(totalAmount)}
          </span>
        </div>
      </div>

      {/* Payment */}
      <div className="px-3 py-2.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-block rounded px-2 py-1 text-[11px] font-bold whitespace-nowrap ${
              order?.paymentStatus === 'Paid'
                ? 'bg-emerald-100 text-emerald-700'
                : order?.paymentStatus === 'Partial'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-rose-100 text-rose-700'
            }`}
          >
            {order?.paymentStatus === 'Paid'
              ? t('common.paid')
              : order?.paymentStatus === 'Partial'
              ? t('payment.partial', 'Partial')
              : t('order.unpaid')}
          </span>

          <button
            type="button"
            onClick={() => onRecordPayment?.(order)}
            disabled={
              !onRecordPayment ||
              isDeleting ||
              order?.status === 'Cancelled' ||
              order?.paymentStatus === 'Paid'
            }
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded border border-[#9d1159]/30 bg-[#9d1159]/5 px-2.5 py-1 text-[11px] font-semibold text-[#9d1159] hover:bg-[#9d1159] hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Wallet size={12} className="shrink-0" />
            <span>{t('payment.payBtn', 'Pay')}</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 min-h-[16px]">
          {order?.paidAmount !== null && order?.paidAmount !== undefined ? (
            <>
              <span className="truncate">
                {t('common.paid')}: <strong className="text-slate-700 font-semibold">{formatPrimary(order.paidAmount)}</strong>
              </span>
              {order?.remainingAmount != null && Number(order.remainingAmount) > 0 && (
                <span className="truncate text-rose-600 font-medium shrink-0">
                  {t('payment.remaining', 'Rem')}: {formatPrimary(order.remainingAmount)}
                </span>
              )}
            </>
          ) : null}
        </div>
      </div>

      {/* Actions */}
      <div className="mx-3 mb-3 grid grid-cols-2 overflow-hidden rounded border border-slate-200 bg-white">

        <button
          onClick={onEdit}
          disabled={isDeleting}
          className="flex min-w-0 items-center justify-center gap-1.5 border-b border-r border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 transition-all hover:bg-blue-50 hover:text-[#9d1159] cursor-pointer"
        >
          <FileEdit size={14} className="shrink-0" />
          <span className="truncate">{t('order.edit')}</span>
        </button>

        <Link
          to={`/print/receipt/${order?.orderNo || order?.orderNumber || order?.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-w-0 items-center justify-center gap-1.5 border-b border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 transition-all hover:bg-rose-50 hover:text-rose-600"
          title={t('order.receipt')}
        >
          <Printer size={14} className="shrink-0" />
          <span className="truncate">{t('order.receipt')}</span>
        </Link>

        <Link
          to={`/print/sticker/${order?.orderNo || order?.orderNumber || order?.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-w-0 items-center justify-center gap-1.5 border-r border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 transition-all hover:bg-violet-50 hover:text-violet-600"
          title={t('order.sticker')}
        >
          <FileText size={14} className="shrink-0" />
          <span className="truncate">{t('order.sticker')}</span>
        </Link>

        <button
          type="button"
          onClick={() => onDelete(order.id)}
          disabled={!onDelete || !canDeleteOrder(order) || isDeleting || updateOrderStatusMutation.isPending}
          className="flex min-w-0 items-center justify-center gap-1.5 bg-white px-2 py-2 text-xs font-semibold text-red-500 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          title={canDeleteOrder(order) ? t('common.delete') : t('order.deleteNotAllowed')}
        >
          <Trash2 size={14} className="shrink-0" />
          <span className="truncate">{t('common.delete')}</span>
        </button>

      </div>
    </div>
  )
}
