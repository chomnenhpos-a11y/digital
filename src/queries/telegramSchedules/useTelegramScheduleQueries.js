import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { telegramScheduleService } from "../../services/telegramScheduleService";
import { telegramScheduleKeys } from "./telegramScheduleKeys";

export function useTelegramScheduleQuery(options = {}) {
  return useQuery({
    queryKey: telegramScheduleKeys.detail(),
    queryFn: ({ signal }) => telegramScheduleService.getSchedule({ signal }),
    select: (res) => res?.data ?? null,
    retry: (failureCount, error) => {
      const status = error?.response?.status;
      if (status === 401 || status === 403 || status === 404) return false;
      return failureCount < 1;
    },
    ...options,
  });
}

export function useCreateTelegramScheduleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: telegramScheduleService.createSchedule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: telegramScheduleKeys.all });
    },
  });
}

export function useUpdateTelegramScheduleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: telegramScheduleService.updateSchedule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: telegramScheduleKeys.all });
    },
  });
}

export function useToggleTelegramScheduleStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (isActive) => telegramScheduleService.toggleStatus(isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: telegramScheduleKeys.all });
    },
  });
}

export function useTestTelegramScheduleMutation() {
  return useMutation({
    mutationFn: (dryRun = false) =>
      telegramScheduleService.testSchedule(dryRun),
  });
}
