export const ADMIN_ROUTE_ACCESS = {
  dashboard: ["System", "Admin"],
  orders: ["System", "Admin", "User"],
  productSales: ["System", "Admin"],
  saleForm: ["System", "Admin", "User"],
  qrCode: ["System", "Admin", "User"],
  products: ["System", "Admin"],
  stockTransactions: ["System", "Admin"],
  users: ["System", "Admin"],
  categories: ["System", "Admin"],
  promotions: ["System", "Admin"],
  deliveryProviders: ["System", "Admin"],
  settings: ["System", "Admin", "User"],
};

export function normalizeRole(role) {
  return (role ?? "").toString().trim();
}

export function canAccessAdminRoute(routeKey, role) {
  const allowedRoles = ADMIN_ROUTE_ACCESS[routeKey];

  if (!allowedRoles) return false;

  return allowedRoles.includes(normalizeRole(role));
}
