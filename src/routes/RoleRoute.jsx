import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function RoleRoute({
  allowedRoles = ['System', 'Admin'],
  fallback = '/admin',
}) {
  const { user, isInitializing } = useAuth();

  if (isInitializing) return null;

  const role = (user?.role ?? '').toString().trim();

  if (!allowedRoles.includes(role)) {
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}
