import { z } from "zod";

export const stockTransactionItemSchema = z.object({
  product_id: z
    .string()
    .min(1, { message: "stockTransactions.validation.productRequired" }),
  quantity: z.coerce
    .number({ invalid_type_error: "stockTransactions.validation.quantityMin" })
    .int({ message: "stockTransactions.validation.quantityInt" })
    .min(1, { message: "stockTransactions.validation.quantityMin" })
    .max(100000, { message: "stockTransactions.validation.quantityMax" }),
});

export const stockTransactionSchema = z
  .object({
    transaction_type: z.enum(["STOCK_IN", "STOCK_OUT", "RETURN", "WASTE"]),
    note: z
      .string()
      .max(500, { message: "stockTransactions.validation.noteMax" })
      .optional()
      .or(z.literal("")),
    items: z
      .array(stockTransactionItemSchema)
      .min(1, { message: "stockTransactions.validation.itemsMin" }),
  })
  .superRefine((data, ctx) => {
    const seen = new Set();
    data.items.forEach((item, index) => {
      if (!item.product_id) return;
      if (seen.has(item.product_id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["items", index, "product_id"],
          message: "stockTransactions.validation.duplicateProduct",
        });
      } else {
        seen.add(item.product_id);
      }
    });
  });
