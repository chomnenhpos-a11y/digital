import React, { useEffect } from "react";
import { createBrowserRouter, RouterProvider, Outlet, Route, createRoutesFromElements, useLocation } from "react-router-dom";

import { SearchProvider } from "./context/SearchContext";
import { CartProvider } from "./context/CartContext";
import { ProductShareProvider } from "./context/ProductShareContext";

import { AdminAuthProvider } from "./context/AdminAuthContext";
import { CustomerAuthProvider } from "./context/CustomerAuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { appRoutes } from "./routes/AppRouter";
import ScrollToTop from "./client/components/common/ScrollToTop";
import ProductShareBar from "./client/components/common/ProductShareBar";
import useStaffReferral from "./client/features/cart/hooks/useStaffReferral";

const RootLayout = () => {
  const location = useLocation();
  useStaffReferral();

  // Keep PWA manifest, title, and icons synced with the active site (Global / Admin / Home)
  useEffect(() => {
    if (typeof window !== "undefined" && typeof window.updateShopBranding === "function") {
      window.updateShopBranding();
    }
  }, [location.pathname, location.search]);

  return (
    <ThemeProvider pathname={location.pathname}>
      <div className="w-full">
        <ProductShareProvider>
          <SearchProvider>
            <CartProvider>
              <ScrollToTop />
              <CustomerAuthProvider>
                <AdminAuthProvider>
                  <Outlet />
                </AdminAuthProvider>
              </CustomerAuthProvider>
              <ProductShareBar />
            </CartProvider>
          </SearchProvider>
        </ProductShareProvider>
      </div>
    </ThemeProvider>
  );
};

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<RootLayout />}>
      {appRoutes}
    </Route>
  )
);

export default function App() {
  return <RouterProvider router={router} />;
}
