import React from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import {
  Loader2,
  AlertCircle,
  Phone,
  MapPin,
  Printer,
  Package,
  Clock,
  Truck,
  CreditCard,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import CustomerAuthShell from '../components/CustomerAuthShell';
import { useCustomerAuth } from '../../../../context/CustomerAuthContext';
import { useCustomerOrderByNoQuery } from '../../../../queries/customer/useCustomerOrderQueries';
import { usePublicSettingsQuery } from '../../../../queries/settings/useSettingQueries';
import { buildCustomerAuthPath } from '../utils/customerNavigation';
import { extractCurrencyConfig, formatDualPrice, formatDualText } from '../../../../utils/currency';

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

function formatPaymentMethod(method) {
  if (!method || typeof method !== 'string') return null;
  const normalized = method.trim().toLowerCase();
  if (!normalized) return null;
  if (normalized === 'khqr') return 'KHQR';
  if (normalized === 'bank_transfer') return 'Bank Transfer';
  if (normalized === 'cash') return 'Cash';
  return method.trim();
}

function resolveItemImageUrl(item, apiBaseUrl) {
  const raw =
    item?.product_image ||
    item?.productImage ||
    item?.image ||
    item?.product?.image ||
    '';
  if (!raw || typeof raw !== 'string') return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${apiBaseUrl}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

export default function CustomerOrderDetailPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const { orderNo } = useParams();
  const { isLoading: authLoading, isAuthenticated } = useCustomerAuth();
  const { data: order, isLoading, isError } = useCustomerOrderByNoQuery(orderNo);
  const resolvedShopCode =
    order?.shop?.code ||
    order?.shop?.shop_code ||
    order?.shop?.shopCode ||
    order?.shopCode ||
    '';
  const { data: shopSettings } = usePublicSettingsQuery(resolvedShopCode || undefined);
  const currencyConfig = extractCurrencyConfig(
    order?.shop?.primary_currency || order?.shop?.primaryCurrency
      ? order.shop
      : shopSettings
  );
  const formatMoneySafe = (val) =>
    formatDualText(val, currencyConfig, { nullFallback: '—' });
  const formatMoneyDual = (val) =>
    formatDualPrice(val, currencyConfig, { nullFallback: '—' });

  if (authLoading) {
    return (
      <CustomerAuthShell title={t('customerAuth.orderDetail', 'Order Details')} backTo="/customer/orders">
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

  const shopName =
    order?.shop?.shop_name ||
    order?.shop?.shopName ||
    order?.shop?.name ||
    order?.shop?.shop_code ||
    order?.shopCode ||
    '—';
  const shopCode =
    order?.shop?.code ||
    order?.shop?.shop_code ||
    order?.shop?.shopCode ||
    order?.shopCode ||
    '';
  const items = Array.isArray(order?.orderDetails)
    ? order.orderDetails
    : Array.isArray(order?.items)
      ? order.items
      : [];
  const totalQty = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const deliveryService =
    order?.deliveryProvider?.name || order?.deliveryMethod || null;
  const sellerName =
    order?.seller?.name || order?.seller?.sellerName || null;
  const paymentMethodLabel = formatPaymentMethod(
    order?.paymentMethod || order?.payment_method
  );
  const discount = Number(order?.discount) || 0;
  const tax = Number(order?.tax) || 0;
  const apiBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';

  return (
    <CustomerAuthShell
      title={order?.orderNo ? `${t('customerAuth.orderDetail', 'Order')} ${order.orderNo}` : t('customerAuth.orderDetail', 'Order Details')}
      backTo="/customer/orders"
    >
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      ) : isError || !order ? (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-800 p-6 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
          <p className="text-sm font-medium text-red-700 dark:text-red-300">
            {t('customerAuth.orderNotFound', 'Order not found or unavailable.')}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Header & Info Card */}
          <div className="bg-white dark:bg-[#0C1D31] border border-slate-200/90 dark:border-[#23456b] rounded-xl shadow-xs overflow-hidden">
            <div className="bg-gradient-to-r from-rose-50/80 via-white to-amber-50/50 dark:from-[#122944] dark:via-[#0C1D31] dark:to-[#10253d] px-5 py-4 border-b border-slate-100 dark:border-[#23456b] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-14 h-14 rounded-xl bg-white dark:bg-[#193554] border border-rose-100 dark:border-[#2d5480] p-2 shadow-xs flex items-center justify-center shrink-0">
                  <img
                    src="/images/OrderDetail.png"
                    alt={t('customerAuth.orderDetail', 'Order Details')}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                    {shopName}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-0.5">
                    {order.orderNo && (
                      <span className="font-mono text-[11px] font-semibold text-white bg-red-800 dark:bg-[#5092D5] px-2 py-0.5 rounded">
                        {order.orderNo}
                      </span>
                    )}
                    <p className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{order.createdAt ? new Date(order.createdAt).toLocaleString() : '—'}</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[11px] font-semibold ${getStatusBadgeClass(order.status)}`}
                >
                  {order.status || '—'}
                </span>
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[11px] font-semibold ${getPaymentBadgeClass(order.paymentStatus)}`}
                >
                  {order.paymentStatus || '—'}
                </span>
                <Link
                  to={`/print-receipt/${order.id}${shopCode ? `?shop_code=${encodeURIComponent(shopCode)}` : ''}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 dark:bg-[#5092D5] dark:hover:bg-[#3f7ec0] text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t('order.receipt', 'Receipt')}</span>
                </Link>
              </div>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              {/* Delivery Details */}
              <div className="rounded-lg bg-slate-50/70 dark:bg-[#091728] border border-slate-100 dark:border-[#23456b] p-3.5 space-y-2">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {t('order.customerInfo', 'Delivery Details')}
                </p>
                {order.customerName && (
                  <p className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{order.customerName}</span>
                  </p>
                )}
                <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{order.customerPhone || order.phone || '—'}</span>
                </p>
                <p className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{order.customerAddress || order.address || '—'}</span>
                </p>
                {deliveryService && (
                  <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <Truck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      {t('order.deliveryService', 'Delivery')}:{' '}
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {deliveryService}
                      </span>
                    </span>
                  </p>
                )}
                {sellerName && (
                  <p className="text-slate-600 dark:text-slate-400 pt-0.5">
                    {t('order.seller', 'Seller')}:{' '}
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {sellerName}
                    </span>
                  </p>
                )}
              </div>

              {/* Payment Info */}
              <div className="rounded-lg bg-slate-50/70 dark:bg-[#091728] border border-slate-100 dark:border-[#23456b] p-3.5 space-y-2">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{t('common.paymentStatus', 'Payment')}</span>
                </p>
                <div className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-300">
                  <span className="text-slate-500 dark:text-slate-400">
                    {t('payment.method', 'Method')}
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {paymentMethodLabel || t('order.none', '—')}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-300">
                  <span className="text-slate-500 dark:text-slate-400">
                    {t('common.paid', 'Paid')}
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatMoneySafe(order.paidAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-300">
                  <span className="text-slate-500 dark:text-slate-400">
                    {t('payment.remaining', 'Remaining')}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {formatMoneySafe(order.remainingAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Items & Totals Card */}
          <div className="bg-white dark:bg-[#0C1D31] border border-slate-200/90 dark:border-[#23456b] rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Package className="w-4 h-4 text-red-800 dark:text-[#7db9f5]" />
                <span>{t('order.itemsTitle', 'Items')}</span>
              </h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-[#193554] text-slate-600 dark:text-slate-300">
                {totalQty} {t('sales.items', 'items')}
              </span>
            </div>

            {items.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                {t('order.noItems', 'No items')}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#23456b]">
                {items.map((item, idx) => {
                  const unitPrice = Number(item.price ?? item.salePrice ?? 0);
                  const qty = Number(item.quantity ?? 0);
                  const fallbackId = item.product_id ?? item.productId;
                  const itemName =
                    item.product_name ||
                    item.productName ||
                    item.product?.name ||
                    item.name ||
                    (fallbackId ? `#${fallbackId}` : t('order.itemCol', 'Item'));
                  const itemImgUrl = resolveItemImageUrl(item, apiBaseUrl);

                  return (
                    <div
                      key={item.id || `${fallbackId ?? 'item'}-${idx}`}
                      className="py-3 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {itemImgUrl ? (
                          <img
                            src={itemImgUrl}
                            alt={itemName}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-[#23456b] shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-[#193554] text-slate-400 flex items-center justify-center shrink-0">
                            <Package className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {itemName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {formatMoneySafe(unitPrice)} × {qty}
                          </p>
                        </div>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white shrink-0 tabular-nums">
                        {formatMoneySafe(unitPrice * qty)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-[#23456b] space-y-2 text-sm">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>{t('order.subtotal', 'Subtotal')}</span>
                <span className="tabular-nums font-medium">{formatMoneySafe(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>{t('order.deliveryFee', 'Delivery Fee')}</span>
                <span className="tabular-nums font-medium">{formatMoneySafe(order.deliveryFee)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>{t('order.discountLabel', 'Discount')}</span>
                  <span className="tabular-nums font-medium">-{formatMoneySafe(discount)}</span>
                </div>
              )}
              {tax > 0 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>{t('order.taxLabel', 'Tax')}</span>
                  <span className="tabular-nums font-medium">{formatMoneySafe(tax)}</span>
                </div>
              )}
              <div className="flex justify-between font-extrabold text-base text-slate-900 dark:text-white pt-2 border-t border-slate-100 dark:border-[#23456b]">
                <span>{t('order.total', 'Total')}</span>
                <div className="text-right">
                  <div className="text-red-800 dark:text-[#7db9f5] tabular-nums">
                    {formatMoneyDual(order.totalAmount).primary}
                  </div>
                  {formatMoneyDual(order.totalAmount).secondary && (
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatMoneyDual(order.totalAmount).secondary}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </CustomerAuthShell>
  );
}
