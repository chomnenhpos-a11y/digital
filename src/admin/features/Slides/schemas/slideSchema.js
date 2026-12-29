import { z } from "zod";

const HEX_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

const RGB_REGEX =
  /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/;

const LINEAR_GRADIENT_REGEX =
  /^linear-gradient\(\s*(?:\d+(?:\.\d+)?deg\s*,\s*)?.+\)$/i;

const RADIAL_GRADIENT_REGEX = /^radial-gradient\(\s*.+\)$/i;

const isValidBackground = (value) =>
  HEX_REGEX.test(value) ||
  RGB_REGEX.test(value) ||
  LINEAR_GRADIENT_REGEX.test(value) ||
  RADIAL_GRADIENT_REGEX.test(value);

const hasBannerImageValue = (value) => {
  if (typeof value === "string") {
    return value.trim().length > 0;
  }
  if (value && typeof value === "object") {
    if (value.file instanceof File) return true;
    if (typeof value.url === "string" && value.url.trim().length > 0) return true;
  }
  return false;
};

const optionalString = (maxLen, maxMessage) =>
  z.string().trim().max(maxLen, maxMessage).optional().or(z.literal(""));

export const slideSchema = z
  .object({
    tag: optionalString(50, "validation.tagMax"),

    title: optionalString(150, "validation.titleMax"),

    description: optionalString(500, "validation.descriptionMax"),

    discountPercentage: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() === "" ? undefined : value,
      z.coerce
        .number({ error: "validation.discountNumber" })
        .min(0, "validation.discountMin")
        .max(100, "validation.discountMax")
        .optional()
    ),

    ctaText: optionalString(50, "validation.ctaMax"),

    backgroundType: z.enum(["color", "image"]).default("color"),

    backgroundColor: z.string().trim().optional().or(z.literal("")),

    banner_image: z.any().optional(),

    status: z.enum(["Active", "Inactive"]).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.backgroundType === "color") {
      const color = (data.backgroundColor || "").trim();
      if (!color) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["backgroundColor"],
          message: "validation.backgroundRequired",
        });
      } else if (!isValidBackground(color)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["backgroundColor"],
          message: "validation.invalidBackground",
        });
      }
    } else if (data.backgroundType === "image") {
      if (!hasBannerImageValue(data.banner_image)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["banner_image"],
          message: "validation.bannerImageRequired",
        });
      }
    }
  });

export default slideSchema;
