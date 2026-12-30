import axiosClient from '../api/axiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

/**
 * Staff/Admin authentication service supporting Email OTP and 30-day Trusted Device cookies.
 * Explicitly enables `withCredentials: true` so the browser stores and transmits
 * the HttpOnly `trusted_device` cookie across origins.
 */
export const authService = {
  login: async ({ email, password }) => {
    const response = await axiosClient.post(
      API_ENDPOINTS.AUTH.LOGIN,
      { email, password },
      { withCredentials: true }
    );
    return response.data;
  },

  verifyOtp: async ({ email, otp, otpType, deviceName }) => {
    const payload = {
      email,
      otp,
      ...(otpType ? { otpType } : {}),
      ...(deviceName ? { deviceName } : {}),
    };
    const response = await axiosClient.post(
      API_ENDPOINTS.AUTH.VERIFY_OTP,
      payload,
      { withCredentials: true }
    );
    return response.data;
  },

  resendOtp: async ({ email, otpType }) => {
    const payload = {
      email,
      ...(otpType ? { otpType } : {}),
    };
    const response = await axiosClient.post(
      API_ENDPOINTS.AUTH.RESEND_OTP,
      payload,
      { withCredentials: true }
    );
    return response.data;
  },
};
