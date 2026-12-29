import { z } from "zod";

export const saleFormSchema = z.object({
  phone: z
    .string()
    .trim()
    .transform((val) => val.replace(/\s+/g, ""))
    .transform((val) => (val.startsWith("0") ? val.slice(1) : val))
    .refine((val) => /^\d{8,9}$/.test(val), "common.invalidPhoneLength")
    .transform((val) => `+855${val}`),

  address: z
    .string()
    .trim()
    .min(2, "validation.requiredAddress"),

  deliveryFee: z
    .coerce
    .number()
    .min(0, "validation.shippingFeeNegative")
    .optional(),

  deliveryProviderId: z
    .union([z.string(), z.number()])
    .refine(
      (val) => val !== null && val !== undefined && String(val).trim() !== "" && Number(val) > 0,
      "cart.pleaseSelectDeliveryProvider"
    ),
});

export const posSaleFormSchema = z.object({});
