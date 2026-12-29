import React, { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/common/PageHeader'
import OrderFilterBar from '../components/OrderFilterBar'
import OrderCard from '../components/OrderCard'
import OrderList from '../components/OrderList'
import OrderUpdateForm from '../components/OrderUpdateForm'
import OrderPaymentDialog from '../components/OrderPaymentDialog'
import Modal from '../../../components/common/Modal'
import Pagination from '../../../components/common/Pagination'
import DataTableSkeleton from '../../../components/common/DataTableSkeleton'
import DataCardSkeletonGrid from '../../../components/common/DataCardSkeleton'
import { LayoutGrid, List, PackageX, ShoppingBag } from 'lucide-react'
import OrderExportActions from '../components/OrderExportActions'
import OrderStatsCards from '../components/OrderStatsCards'
import Swal from '../../../../lib/alert'
import { useAddOrderPaymentMutation } from '../../../../queries/orders/useOrderQueries'
import { buildAdditionalPaymentPayload } from '../../../../utils/paymentMath'
import { generateIdempotencyKey } from '../../../../services/customerOrderService'

import { useOrders } from '../hooks/useOrders'

export default function AdminOrders() {
  const { t } = useTranslation()
  const [viewMode, setViewMode] = useState('list')
  const [paymentOrder, setPaymentOrder] = useState(null)
  const paymentIdempotencyKeyRef = useRef(null)
  const addOrderPaymentMutation = useAddOrderPaymentMutation()
  const {
    orders,
    allOrders,
    paginatedOrders,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    paymentFilter,
    setPaymentFilter,
    fromDate,
    setFromDate,
    toDate,
    setToDate,
    currentPage,
    setCurrentPage,
    totalPages,
    isModalOpen,
    editingOrder,
    isSubmitting,
    isLoading,
    isDeleting,
    closeModal,
    openEditModal,
    handleUpdateSubmit,
    handleDeleteOrder
  } = useOrders(viewMode)

  const openPaymentModal = (order) => {
    if (!order || order.status === 'Cancelled' || order.paymentStatus === 'Paid') return
    paymentIdempotencyKeyRef.current = generateIdempotencyKey(`pay-${order.id}`)
    setPaymentOrder(order)
  }

  const closePaymentModal = () => {
    if (addOrderPaymentMutation.isPending) return
    setPaymentOrder(null)
    paymentIdempotencyKeyRef.current = null
  }

  const handleConfirmAdditionalPayment = async (payment) => {
    if (!paymentOrder || addOrderPaymentMutation.isPending) return
    try {
      const payload = buildAdditionalPaymentPayload({
        paymentMethod: payment.paymentMethod,
        amount: payment.amount,
      })

      await addOrderPaymentMutation.mutateAsync({
        orderId: paymentOrder.id,
        payload,
        idempotencyKey: paymentIdempotencyKeyRef.current,
      })

      setPaymentOrder(null)
      paymentIdempotencyKeyRef.current = null

      await Swal.fire({
        icon: 'success',
        title: t('common.success'),
        text: t('payment.paymentRecordedSuccess', 'Payment recorded successfully.'),
        timer: 1500,
        showConfirmButton: false,
      })
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: t('common.failed'),
        text:
          error?.response?.data?.error ||
          error?.response?.data?.message ||
          error?.message ||
          t('orders.updatePaymentStatusError'),
      })
    }
  }

  return (
    <div className="space-y-6">
      <OrderPaymentDialog
        isOpen={Boolean(paymentOrder)}
        onClose={closePaymentModal}
        onConfirm={handleConfirmAdditionalPayment}
        mode="additional"
        orderNo={paymentOrder?.orderNo || (paymentOrder?.id ? `#${paymentOrder.id}` : null)}
        totalAmount={Number(paymentOrder?.totalAmount || 0)}
        alreadyPaidAmount={Number(paymentOrder?.paidAmount || 0)}
        existingPaymentMethod={paymentOrder?.paymentMethod || null}
        allowUnpaid={false}
        isSubmitting={addOrderPaymentMutation.isPending}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        icon={ShoppingBag}
        title={editingOrder ? `#${editingOrder.orderNo}` : t('order.editOrderTitle')}
      >
        <OrderUpdateForm
          initialData={editingOrder}
          onSubmit={handleUpdateSubmit}
          onCancel={closeModal}
          isSubmitting={isSubmitting}
        />
      </Modal>

      {/* Responsive Header Section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="min-w-0">
          <PageHeader
            title={t('order.ordersTitle')}
            description={t('order.ordersSubtitle')}
          />
        </div>
      
        <div className="flex flex-wrap items-center gap-3 justify-between md:justify-end">
          
          <OrderExportActions orders={orders} fromDate={fromDate} toDate={toDate} />
          {/* View Switch (matches Product Sales Report) */}
          <button
            type="button"
            onClick={() => setViewMode((prev) => (prev === 'list' ? 'card' : 'list'))}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 transition-colors cursor-pointer"
            title={viewMode === 'list' ? t('order.viewCard') : t('order.viewList')}
          >
            {viewMode === 'list' ? <LayoutGrid size={14} /> : <List size={14} />}
            <span>{viewMode === 'list' ? t('order.viewCard') : t('order.viewList')}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary StateCards */}
      <OrderStatsCards
        orders={allOrders}
        isLoading={isLoading}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        fromDate={fromDate}
        toDate={toDate}
      />

      <OrderFilterBar
        search={search}
        onSearchChange={(e) => setSearch(e.target.value)}
        statusFilter={statusFilter}
        onStatusChange={(e) => setStatusFilter(e.target.value)}
        paymentFilter={paymentFilter}
        onPaymentChange={(e) => setPaymentFilter(e.target.value)}
        fromDate={fromDate}
        onFromDateChange={(e) => setFromDate(e.target.value)}
        toDate={toDate}
        onToDateChange={(e) => setToDate(e.target.value)}
      />

      {isLoading ? (
        viewMode === 'card' ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
            <DataCardSkeletonGrid count={8} />
          </div>
        ) : (
          <DataTableSkeleton columns={10} rows={5} />
        )
      ) : viewMode === 'list' ? (
        <div className="flex flex-col">
          <OrderList
            orders={paginatedOrders}
            onEdit={openEditModal}
            onRecordPayment={openPaymentModal}
            onDelete={handleDeleteOrder}
            isDeleting={isDeleting}
          />
          <div>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        </div>
      ) : orders.length > 0 ? (
        <div className="flex flex-col">
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
            {paginatedOrders.map(order => (
              <OrderCard
                key={order.id}
                order={order}
                onEdit={() => openEditModal(order)}
                onRecordPayment={() => openPaymentModal(order)}
                onDelete={handleDeleteOrder}
                isDeleting={isDeleting}
              />
            ))}
          </div>
          <div>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400">
          <PackageX size={64} className="mb-4 mt-20 text-slate-300" strokeWidth={1.5} />
          <h3 className="text-lg font-medium text-slate-600 mb-1">{t('order.ordersNotFound')}</h3>
          <p className="text-sm">{t('order.searchOrFilterHint')}</p>
        </div>
      )}
    </div>
  )
}
