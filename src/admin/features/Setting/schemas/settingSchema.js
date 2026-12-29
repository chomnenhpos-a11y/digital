import { z } from "zod";

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;

const socialMediaSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "validation.requiredTitle"),

  url: z
    .string()
    .trim()
    .min(1, "validation.requiredUrl")
    .url("validation.invalidUrl"),

  icon: z
    .string()
    .trim()
    .min(1, "validation.requiredIcon"),
});

export const settingSchema = z
  .object({
    shop_name: z
      .string()
      .min(1, "validation.requiredShopName"),

    shop_code: z
      .string()
      .min(1, "validation.requiredShopCode"),

    phone: z
      .string()
      .min(1, "validation.requiredPhone"),

    address: z
      .string()
      .min(1, "validation.requiredAddress"),

    chat_id: z.string().optional(),

    logo: z
      .union([z.instanceof(File), z.string(), z.null()])
      .optional(),

    cover: z
      .union([z.instanceof(File), z.string(), z.null()])
      .optional(),

    support: z
      .union([z.instanceof(File), z.string(), z.null()])
      .optional(),

    social_media: z
      .array(socialMediaSchema)
      .optional(),

    bio_shop: z
      .string()
      .optional(),

    qr_upload: z
      .union([z.instanceof(File), z.string(), z.null()])
      .optional(),

    open_time: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || TIME_PATTERN.test(val),
        "validation.invalidTimeFormat"
      ),

    close_time: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || TIME_PATTERN.test(val),
        "validation.invalidTimeFormat"
      ),

    currency_mode: z.enum(["single", "dual"]).default("dual"),

    primary_currency: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .refine(
        (val) => CURRENCY_PATTERN.test(val),
        "validation.invalidCurrencyCode"
      ),

    secondary_currency: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((val) => (val ? val.toUpperCase() : "")),

    exchange_rate: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .optional(),
  })
  .superRefine((data, ctx) => {
    const open = (data.open_time || "").trim();
    const close = (data.close_time || "").trim();

    if ((open && !close) || (!open && close)) {
      const missingField = open ? "close_time" : "open_time";
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "validation.openingHoursBothRequired",
        path: [missingField],
      });
    } else if (open && close) {
      const normalize = (t) => (t.length === 5 ? `${t}:00` : t);
      if (normalize(open) === normalize(close)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "validation.openingHoursCannotBeSame",
          path: ["close_time"],
        });
      }
    }

    if (data.currency_mode === "dual") {
      const secondary = (data.secondary_currency || "").trim().toUpperCase();
      if (!CURRENCY_PATTERN.test(secondary)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "validation.invalidCurrencyCode",
          path: ["secondary_currency"],
        });
      } else if (
        data.primary_currency &&
        data.primary_currency.toUpperCase() === secondary
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "validation.sameCurrencies",
          path: ["secondary_currency"],
        });
      }

      const rawRate = data.exchange_rate;
      const rateNum =
        rawRate === "" || rawRate === null || rawRate === undefined
          ? NaN
          : Number(rawRate);
      if (!Number.isFinite(rateNum) || rateNum <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "validation.invalidExchangeRate",
          path: ["exchange_rate"],
        });
      }
    }
  });
