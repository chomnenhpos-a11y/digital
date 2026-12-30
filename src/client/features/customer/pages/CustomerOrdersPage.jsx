import React, { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  Package,
  Store,
  Clock,
  ChevronRight,
  ChevronLeft,
  Loader2,
  AlertCircle,
  Printer,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import CustomerAuthShell from '../components/CustomerAuthShell';
import { useCustomerAuth } from '../../../../context/CustomerAuthContext';
import { useCustomerOrdersQuery } from '../../../../queries/customer/useCustomerOrderQueries';
import { usePublicSettingsQuery } from '../../../../queries/settings/useSettingQueries';
import { buildCustomerAuthPath, getLastShopPath } from '../utils/customerNavigation';
import { extractCurrencyConfig, formatDualPrice, formatDualText } from '../../../../utils/currency';

function extractShopCodeFromPath(path) {
  if (!path || typeof path !== 'string') return '';
  const segment = path.split('?')[0].split('/').filter(Boolean)[0];
  return segment ? decodeURIComponent(segment) : '';
}

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Completed':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
    case 'Delivering':
      return 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800';
    case 'Pickup':
      return 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800';
    case 'Cancelled':
      return 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800';
    default:
      return 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800';
  }
}

function getPaymentBadgeClass(paymentStatus) {
  if (paymentStatus === 'Paid') {
    return 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
  }
  if (paymentStatus === 'Partial') {
    return 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800';
  }
  return 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800';
}

export default function CustomerOrdersPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const { isLoading: authLoading, isAuthenticated } = useCustomerAuth();
  const [page, setPage] = useState(1);
  const limit = 10;

  const { data, isLoading, isError, refetch } = useCustomerOrdersQuery({ page, limit });
  const fallbackShopCode = extractShopCodeFromPath(getLastShopPath());
  const { data: fallbackSettings } = usePublicSettingsQuery(fallbackShopCode || undefined);

  if (authLoading) {
    return (
      <CustomerAuthShell title={t('customerAuth.myOrders', 'My Orders')}>
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      </CustomerAuthShell>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={buildCustomerAuthPath('/customer/login', { returnTo: location.pathname })}
        replace
      />
    );
  }

  const orders = data?.orders || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);

  return (
    <CustomerAuthShell
      title={t('customerAuth.myOrders', 'My Orders')}
      subtitle={t(
        'customerAuth.myOrdersSubtitle',
        'View your orders and receipts across all shops.'
      )}
      maxWidthClass="max-w-7xl"
    >
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      ) : isError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-800 p-6 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
          <p className="text-sm text-red-700 dark:text-red-300">
            {t('customerAuth.ordersLoadError', 'Could not load your orders right now.')}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-1.5 rounded bg-red-800 text-white text-xs font-semibold hover:bg-red-900 cursor-pointer"
          >
            {t('common.retry', 'Retry')}
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 dark:border-[#23456b] bg-white dark:bg-[#0C1D31] p-10 text-center">
          <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {t('customerAuth.noOrdersYet', 'You have not placed any orders yet.')}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 md:gap-4">
            {orders.map((order) => {
              const shopName =
                order.shop?.shop_name ||
                order.shop?.shopName ||
                order.shop?.name ||
                order.shop?.shop_code ||
                order.shopCode ||
                '—';
              const shopCode =
                order.shop?.code ||
                order.shop?.shop_code ||
                order.shop?.shopCode ||
                order.shopCode ||
                '';
              const itemsCount = Array.isArray(order.orderDetails)
                ? order.orderDetails.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
                : 0;
              const currencyConfig = extractCurrencyConfig(
                order.shop?.primary_currency || order.shop?.primaryCurrency
                  ? order.shop
                  : fallbackSettings
              );
              const totalFmt = formatDualPrice(order.totalAmount, currencyConfig, { nullFallback: '—' });
              const paidText = formatDualText(order.paidAmount, currencyConfig, { nullFallback: '—' });

              return (
                <div
                  key={order.id}
                  className="bg-white dark:bg-[#0C1D31] border border-slate-200/90 dark:border-[#23456b] rounded-xl overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-[#5092D5] transition-all duration-200 flex flex-col"
                >
                  {/* Card Top Header with OrderDetail.png */}
                  <div className="bg-gradient-to-r from-rose-50/80 via-white to-amber-50/50 dark:from-[#122944] dark:via-[#0C1D31] dark:to-[#10253d] px-4 py-3 border-b border-slate-100 dark:border-[#23456b] flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#193554] border border-rose-100 dark:border-[#2d5480] p-1.5 shadow-xs flex items-center justify-center shrink-0">
                      <img
                        src="/images/OrderDetail.png"
                        alt={t('customerAuth.orderDetail', 'Order Details')}
                        loading="lazy"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <span
                        title={order.orderNo || `#${order.id}`}
                        className="block font-mono text-xs sm:text-[13px] font-bold tracking-tight text-slate-900 dark:text-white truncate"
                      >
                        {order.orderNo || `#${order.id}`}
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] leading-tight font-semibold tracking-wide ${getStatusBadgeClass(order.status)}`}
                        >
                          {order.status || '—'}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] leading-tight font-semibold tracking-wide ${getPaymentBadgeClass(order.paymentStatus)}`}
                        >
                          {order.paymentStatus || '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 flex flex-col flex-1">
                    <div className="flex flex-wrap md:flex-col items-center md:items-start gap-3 md:gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-3">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 min-w-0 max-w-full">
                        <Store className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{shopName}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11px]">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{order.createdAt ? new Date(order.createdAt).toLocaleString() : '—'}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11px]">
                        <Package className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {itemsCount} {t('sales.items', 'items')}
                        </span>
                      </span>
                    </div>

                    <div className="mt-auto pt-3 border-t border-slate-100 dark:border-[#23456b] flex items-baseline justify-between gap-2">
                      <div>
                        <div className="text-base font-extrabold text-red-800 dark:text-[#7db9f5] tabular-nums">
                          {totalFmt.primary}
                        </div>
                        {totalFmt.secondary && (
                          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                            {totalFmt.secondary}
                          </div>
                        )}
                      </div>
                      {order.paidAmount !== null && order.paidAmount !== undefined && (
                        <div className="text-[11px] text-slate-400 dark:text-slate-400 shrink-0">
                          {t('common.paid', 'Paid')}:{' '}
                          <span className="font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                            {paidText}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-[#23456b] flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/print-receipt/${order.id}${shopCode ? `?shop_code=${encodeURIComponent(shopCode)}` : ''}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2 py-1 -ml-2 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#193554] hover:text-red-800 dark:hover:text-[#7db9f5] transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{t('order.receipt', 'Receipt')}</span>
                      </Link>

                      <Link
                        to={`/customer/orders/${encodeURIComponent(order.orderNo || order.id)}`}
                        className="inline-flex items-center gap-0.5 px-2 py-1 -mr-2 rounded-md text-xs font-semibold text-red-800 dark:text-[#7db9f5] hover:bg-red-50 dark:hover:bg-[#193554] transition-colors"
                      >
                        <span>{t('customerAuth.viewDetails', 'View Details')}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-200 dark:border-[#3A6899] bg-white dark:bg-[#0C1D31] text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{t('common.previous', 'Previous')}</span>
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-200 dark:border-[#3A6899] bg-white dark:bg-[#0C1D31] text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                <span>{t('common.next', 'Next')}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </CustomerAuthShell>
  );
}
