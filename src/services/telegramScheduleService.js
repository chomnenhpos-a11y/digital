import axiosClient from "../api/axiosClient";
import { API_ENDPOINTS } from "../api/endpoints";

export const telegramScheduleService = {
  getSchedule: async (config = {}) => {
    try {
      const response = await axiosClient.get(
        API_ENDPOINTS.TELEGRAM_SCHEDULES.BASE,
        config
      );
      return response.data;
    } catch (error) {
      console.error("Telegram Schedule API Error [getSchedule]:", {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },

  createSchedule: async (payload) => {
    try {
      const response = await axiosClient.post(
        API_ENDPOINTS.TELEGRAM_SCHEDULES.BASE,
        payload
      );
      return response.data;
    } catch (error) {
      console.error("Telegram Schedule API Error [createSchedule]:", {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },

  updateSchedule: async (payload) => {
    try {
      const response = await axiosClient.put(
        API_ENDPOINTS.TELEGRAM_SCHEDULES.BASE,
        payload
      );
      return response.data;
    } catch (error) {
      console.error("Telegram Schedule API Error [updateSchedule]:", {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },

  toggleStatus: async (is_active) => {
    try {
      const response = await axiosClient.patch(
        API_ENDPOINTS.TELEGRAM_SCHEDULES.STATUS,
        { is_active: Boolean(is_active) }
      );
      return response.data;
    } catch (error) {
      console.error("Telegram Schedule API Error [toggleStatus]:", {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },

  testSchedule: async (dryRun = false) => {
    try {
      const response = await axiosClient.post(
        API_ENDPOINTS.TELEGRAM_SCHEDULES.TEST,
        { dry_run: Boolean(dryRun) },
        { timeout: 60000 }
      );
      return response.data;
    } catch (error) {
      console.error("Telegram Schedule API Error [testSchedule]:", {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },
};
