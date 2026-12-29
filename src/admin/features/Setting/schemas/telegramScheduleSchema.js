import { z } from "zod";

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

export const REPORT_TYPE_VALUES = ["product_sales", "orders"];
export const FILE_FORMAT_VALUES = ["pdf", "xlsx"];
export const REPORT_PERIOD_VALUES = ["today", "yesterday"];
export const LANGUAGE_CODE_VALUES = ["km", "en"];

export const telegramScheduleSchema = z.object({
  report_types: z
    .array(z.enum(REPORT_TYPE_VALUES))
    .min(1, "validation.selectAtLeastOneReportType"),
  file_format: z.enum(FILE_FORMAT_VALUES, {
    message: "validation.invalidFileFormat",
  }),
  report_period: z.enum(REPORT_PERIOD_VALUES, {
    message: "validation.invalidReportPeriod",
  }),
  language_code: z.enum(LANGUAGE_CODE_VALUES, {
    message: "validation.invalidLanguageCode",
  }),
  send_time: z
    .string()
    .trim()
    .min(1, "validation.requiredSendTime")
    .refine((val) => TIME_PATTERN.test(val), "validation.invalidTimeFormat"),
  is_active: z.boolean(),
});
