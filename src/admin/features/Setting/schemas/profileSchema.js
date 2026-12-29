import { z } from "zod";

export const profileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "validation.requiredName")
      .max(100, "validation.maxLength100"),
    email: z
      .string()
      .trim()
      .min(1, "validation.requiredUsernameOrEmail")
      .email("validation.invalidEmail")
      .max(100, "validation.usernameMaxLength"),
    profile: z
      .union([z.instanceof(File), z.string(), z.null()])
      .optional(),
    password: z
      .string()
      .max(100, "validation.passwordMaxLength")
      .optional()
      .or(z.literal("")),
    confirmPassword: z
      .string()
      .max(100, "validation.confirmPasswordMaxLength")
      .optional()
      .or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    const pwd = data.password || "";
    const confirmPwd = data.confirmPassword || "";
    if (pwd || confirmPwd) {
      if (pwd.length < 6) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "validation.passwordMinLength",
          path: ["password"],
        });
      }
      if (pwd !== confirmPwd) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "users.passwordsDoNotMatch",
          path: ["confirmPassword"],
        });
      }
    }
  });
