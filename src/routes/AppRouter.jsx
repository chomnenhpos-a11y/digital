import React from 'react'
import { Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute'
import RoleRoute from './RoleRoute'
import ShopRouteGuard from './ShopRouteGuard'
import ErrorBoundary from '../components/ErrorBoundary'
import NotFoundPage from '../components/NotFoundPage'
import Home from "../client/features/home/pages/Home"
import ProductDetail from "../client/features/products/pages/ProductDetail"

import Receipt from "../client/features/receipt/pages/Receipt"
import CustomerLoginPage from "../client/features/customer/pages/CustomerLoginPage"
import CustomerRegisterPage from "../client/features/customer/pages/CustomerRegisterPage"
import CustomerProfilePage from "../client/features/customer/pages/CustomerProfilePage"
import CustomerOrdersPage from "../client/features/customer/pages/CustomerOrdersPage"
import CustomerOrderDetailPage from "../client/features/customer/pages/CustomerOrderDetailPage"
import CustomerChangePasswordPage from "../client/features/customer/pages/CustomerChangePasswordPage"
import GlobalPage from "../global/feature/overview/GlobalPage"
import GlobalLogin from "../global/feature/auth/GlobalLogin"
import GlobalRegister from "../global/feature/auth/GlobalRegister"
import GlobalForgotPassword from "../global/feature/auth/GlobalForgotPassword"
import GlobalResetPassword from "../global/feature/auth/GlobalResetPassword"

// Admin Layout & Pages
import AdminLayout from '../admin/components/layout/AdminLayout'
import AdminCategories from '../admin/features/Categories/pages/AdminCategories'
import AdminSaleForm from '../admin/features/SalesForm/pages/AdminSaleForm'
import AdminProductsSale from '../admin/features/ProductsSale/pages/AdminProductsSale.jsx'
import AdminOrders from '../admin/features/Order/pages/AdminOrders'
import AdminProducts from '../admin/features/Products/pages/AdminProducts'
import AdminProductBarcodes from '../admin/features/Products/pages/AdminProductBarcodes'
import AdminProductBarcodePage from '../admin/features/Products/pages/AdminProductBarcodePage'
import AdminStockTransactions from '../admin/features/StockTransactions/pages/AdminStockTransactions'
import AdminStockTransactionDetail from '../admin/features/StockTransactions/pages/AdminStockTransactionDetail'
import AdminSlides from '../admin/features/Slides/pages/AdminSlides'
import AdminDashboard from '../admin/features/Dashboard/pages/AdminDashboard'
import AdminUsers from '../admin/features/Users/pages/AdminUsers'
import AdminSettings from '../admin/features/Setting/pages/AdminSettings'
import AdminReceiptPage from '../admin/features/Order/pages/AdminReceiptPage'
import AdminStickerPage from '../admin/features/Order/pages/AdminStickerPage'
import AdminQRCode from '../admin/features/QRCode/pages/AdminQRCode'
import AdminDeliveryProviders from '../admin/features/Delivery_Providers/pages/AdminDeliveryProviders'
import { ADMIN_ROUTE_ACCESS } from './adminRouteAccess'

// Wrap a page in ErrorBoundary — resets on each unique key (page name)
function Safe({ name, children }) {
  return <ErrorBoundary key={name}>{children}</ErrorBoundary>
}

export const appRoutes = (
  <>
    {/* Global Entry Point */}
    <Route path="/" element={<GlobalPage />} />
    <Route path="/login" element={<GlobalLogin />} />
    <Route path="/signin" element={<Navigate to="/login" replace />} />
    <Route path="/register" element={<GlobalRegister />} />
    <Route path="/forgot-password" element={<GlobalForgotPassword />} />
    <Route path="/reset-password" element={<GlobalResetPassword />} />
    <Route path="/signup" element={<Navigate to="/register" replace />} />

    {/* Customer Global Account Routes (explicitly before /:shop_code to avoid collisions) */}
    <Route path="/customer/login" element={<CustomerLoginPage />} />
    <Route path="/customer/register" element={<CustomerRegisterPage />} />
    <Route path="/customer/profile" element={<CustomerProfilePage />} />
    <Route path="/customer/orders" element={<CustomerOrdersPage />} />
    <Route path="/customer/orders/:orderNo" element={<CustomerOrderDetailPage />} />
    <Route path="/customer/change-password" element={<CustomerChangePasswordPage />} />

    {/* Existing Digital E-Commerce (Moved to /:shop_code with shop validation) */}
    <Route path="/:shop_code" element={<ShopRouteGuard />}>
      <Route index element={<Home />} />
      <Route path="products/:id" element={<ProductDetail />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
    <Route path="/print-receipt/:orderId" element={<Receipt />} />

    {/* Dedicated Print Routes (Protected, Outside Dashboard Layout) */}
    <Route path="/print" element={<ProtectedRoute />}>
      <Route element={<RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.orders} fallback="/login" />}>
        <Route path="receipt/:id" element={<AdminReceiptPage />} />
        <Route path="receipt" element={<AdminReceiptPage />} />
        <Route path="sticker/:id" element={<AdminStickerPage />} />
        <Route path="sticker" element={<AdminStickerPage />} />
      </Route>
      <Route element={<RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.products} fallback="/login" />}>
        <Route path="barcode/:id" element={<AdminProductBarcodePage />} />
      </Route>
    </Route>

    {/* Compatible Aliases with Auth & Role Protection */}
    <Route
      path="/admin/print-receipt/:No"
      element={
        <ProtectedRoute>
          <RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.orders} fallback="/login">
            <AdminReceiptPage />
          </RoleRoute>
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/print-sticker/:id"
      element={
        <ProtectedRoute>
          <RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.orders} fallback="/login">
            <AdminStickerPage />
          </RoleRoute>
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/print-barcode/:id"
      element={
        <ProtectedRoute>
          <RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.products} fallback="/login">
            <AdminProductBarcodePage />
          </RoleRoute>
        </ProtectedRoute>
      }
    />
    <Route path="/dashboard" element={<Navigate to="/admin" replace />} />

    <Route path="/admin" element={<ProtectedRoute />}>
      <Route element={<AdminLayout />}>
        {/* Pages accessible by ALL roles (including 'user') */}
        <Route path="orders" element={<Safe name="orders"><AdminOrders /></Safe>} />
        <Route path="sale-form" element={<Safe name="sale-form"><AdminSaleForm /></Safe>} />
        <Route path="qr-code" element={<Safe name="qr-code"><AdminQRCode /></Safe>} />

        {/* admin / superadmin only pages */}
        <Route element={<RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.dashboard} fallback="/admin" />}>
          <Route index element={<Safe name="dashboard"><AdminDashboard /></Safe>} />
        </Route>
        <Route element={<RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.products} fallback="/admin" />}>
          <Route path="products" element={<Safe name="products"><AdminProducts /></Safe>} />
          <Route path="products/barcodes" element={<Safe name="product-barcodes"><AdminProductBarcodes /></Safe>} />
        </Route>
        <Route element={<RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.stockTransactions} fallback="/admin" />}>
          <Route path="stock-transactions" element={<Safe name="stock-transactions"><AdminStockTransactions /></Safe>} />
          <Route path="stock-transactions/:id" element={<Safe name="stock-transaction-detail"><AdminStockTransactionDetail /></Safe>} />
        </Route>
        <Route element={<RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.users} fallback="/admin" />}>
          <Route path="users" element={<Safe name="users"><AdminUsers /></Safe>} />
        </Route>
        <Route element={<RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.categories} fallback="/admin" />}>
          <Route path="categories" element={<Safe name="categories"><AdminCategories /></Safe>} />
        </Route>
        <Route element={<RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.promotions} fallback="/admin" />}>
          <Route path="promotions" element={<Safe name="promotions"><AdminSlides /></Safe>} />
        </Route>
        <Route element={<RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.deliveryProviders} fallback="/admin" />}>
          <Route path="delivery-providers" element={<Safe name="delivery-providers"><AdminDeliveryProviders /></Safe>} />
        </Route>
        <Route element={<RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.settings} fallback="/admin" />}>
          <Route path="settings" element={<Safe name="settings"><AdminSettings /></Safe>} />
        </Route>
        <Route element={<RoleRoute allowedRoles={ADMIN_ROUTE_ACCESS.productSales} fallback="/admin" />}>
          <Route path="product-sales" element={<Safe name="product-sales"><AdminProductsSale /></Safe>} />
        </Route>
      </Route>
      {/* Admin 404 — full screen (no sidebar), still auth-protected */}
      <Route path="*" element={<NotFoundPage />} />
    </Route>

    {/* Global 404 — full screen */}
    <Route path="*" element={<NotFoundPage />} />
  </>
);
