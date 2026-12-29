/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { customerAuthService } from '../services/customerAuthService.js';
import { clearCustomerCsrfToken } from '../api/customerAxiosClient.js';
import { customerKeys } from '../queries/customer/customerKeys.js';

export const CUSTOMER_AUTH_STATUS = {
  LOADING: 'loading',
  SIGNED_OUT: 'signed_out',
  SIGNED_IN: 'signed_in',
  UNAVAILABLE: 'unavailable',
};

export const CustomerAuthContext = createContext(null);

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error('useCustomerAuth must be used inside CustomerAuthProvider');
  }
  return ctx;
}

export function CustomerAuthProvider({ children }) {
  const queryClient = useQueryClient();

  const [status, setStatus] = useState(CUSTOMER_AUTH_STATUS.LOADING);
  const [customer, setCustomer] = useState(null);
  const [expiresAt, setExpiresAt] = useState(null);
  const [error, setError] = useState(null);

  // Deduplicates concurrent startup/session restore calls (e.g. React StrictMode)
  const restorePromiseRef = useRef(null);
  // Monotonic epoch prevents stale in-flight responses from repopulating after logout/account switch
  const sessionEpochRef = useRef(0);

  const clearPrivateCustomerCache = useCallback(async () => {
    await queryClient.cancelQueries({ queryKey: customerKeys.all });
    queryClient.removeQueries({ queryKey: customerKeys.all });
  }, [queryClient]);

  const clearLocalSession = useCallback(async () => {
    sessionEpochRef.current += 1;
    clearCustomerCsrfToken();
    setCustomer(null);
    setExpiresAt(null);
    setError(null);
    setStatus(CUSTOMER_AUTH_STATUS.SIGNED_OUT);
    await clearPrivateCustomerCache();
  }, [clearPrivateCustomerCache]);

  const restoreSession = useCallback(async () => {
    if (restorePromiseRef.current) {
      return restorePromiseRef.current;
    }

    const requestEpoch = sessionEpochRef.current;

    const run = (async () => {
      try {
        const result = await customerAuthService.me();
        if (sessionEpochRef.current !== requestEpoch) {
          return null;
        }
        if (result?.customer?.id) {
          setCustomer(result.customer);
          setStatus(CUSTOMER_AUTH_STATUS.SIGNED_IN);
          setError(null);
          queryClient.setQueryData(customerKeys.session(), result.customer);
          queryClient.setQueryData(customerKeys.profile(result.customer.id), result.customer);
          return result.customer;
        }
        clearCustomerCsrfToken();
        setCustomer(null);
        setExpiresAt(null);
        setStatus(CUSTOMER_AUTH_STATUS.SIGNED_OUT);
        return null;
      } catch (err) {
        if (sessionEpochRef.current !== requestEpoch) {
          return null;
        }
        const httpStatus = err?.response?.status;
        if (httpStatus === 401 || httpStatus === 403) {
          clearCustomerCsrfToken();
          setCustomer(null);
          setExpiresAt(null);
          setError(null);
          setStatus(CUSTOMER_AUTH_STATUS.SIGNED_OUT);
          return null;
        }
        // Network error or 5xx: mark temporarily unavailable without assuming signed out
        setError(err);
        setStatus(CUSTOMER_AUTH_STATUS.UNAVAILABLE);
        return null;
      } finally {
        restorePromiseRef.current = null;
      }
    })();

    restorePromiseRef.current = run;
    return run;
  }, [queryClient]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    const handleCustomerUnauthorized = () => {
      clearLocalSession();
    };

    window.addEventListener('customer:unauthorized', handleCustomerUnauthorized);
    return () => {
      window.removeEventListener('customer:unauthorized', handleCustomerUnauthorized);
    };
  }, [clearLocalSession]);

  const login = useCallback(
    async ({ email, password }) => {
      await clearPrivateCustomerCache();
      sessionEpochRef.current += 1;
      const loginEpoch = sessionEpochRef.current;

      const result = await customerAuthService.login({ email, password });

      if (sessionEpochRef.current !== loginEpoch) {
        return null;
      }

      setCustomer(result.customer);
      setExpiresAt(result.expiresAt || null);
      setError(null);
      setStatus(CUSTOMER_AUTH_STATUS.SIGNED_IN);
      if (result.customer?.id) {
        queryClient.setQueryData(customerKeys.session(), result.customer);
        queryClient.setQueryData(customerKeys.profile(result.customer.id), result.customer);
      }
      return result;
    },
    [clearPrivateCustomerCache, queryClient]
  );

  const register = useCallback(async (payload) => {
    return customerAuthService.register(payload);
  }, []);

  const logout = useCallback(async () => {
    sessionEpochRef.current += 1;
    let serverLogoutFailed = false;
    let logoutError = null;

    try {
      await customerAuthService.logout();
    } catch (err) {
      // 401 means session is already gone on server
      if (err?.response?.status !== 401) {
        serverLogoutFailed = true;
        logoutError = err;
      }
    } finally {
      clearCustomerCsrfToken();
      setCustomer(null);
      setExpiresAt(null);
      setError(null);
      setStatus(CUSTOMER_AUTH_STATUS.SIGNED_OUT);
      await clearPrivateCustomerCache();
    }

    return { serverLogoutFailed, error: logoutError };
  }, [clearPrivateCustomerCache]);

  const updateProfile = useCallback(
    async (payload) => {
      const requestEpoch = sessionEpochRef.current;
      const updated = await customerAuthService.updateProfile(payload);
      if (sessionEpochRef.current === requestEpoch && updated) {
        setCustomer(updated);
        queryClient.setQueryData(customerKeys.session(), updated);
        queryClient.setQueryData(customerKeys.profile(updated.id), updated);
      }
      return updated;
    },
    [queryClient]
  );

  const changePassword = useCallback(
    async (payload) => {
      const response = await customerAuthService.changePassword(payload);
      await clearLocalSession();
      return response;
    },
    [clearLocalSession]
  );

  const value = useMemo(
    () => ({
      status,
      customer,
      expiresAt,
      error,
      isLoading: status === CUSTOMER_AUTH_STATUS.LOADING,
      isAuthenticated: status === CUSTOMER_AUTH_STATUS.SIGNED_IN && Boolean(customer?.id),
      isUnavailable: status === CUSTOMER_AUTH_STATUS.UNAVAILABLE,
      restoreSession,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      clearLocalSession,
    }),
    [
      status,
      customer,
      expiresAt,
      error,
      restoreSession,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      clearLocalSession,
    ]
  );

  return (
    <CustomerAuthContext.Provider value={value}>
      {children}
    </CustomerAuthContext.Provider>
  );
}
