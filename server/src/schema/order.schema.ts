// validations/order.validation.ts
import { z } from "zod";

export const createOrderSchema = z
  .object({
    table_id: z.number().int().positive().optional(),

    type: z.enum(["dine-in", "takeaway"]),

    items: z
      .array(
        z.object({
          menu_item_id: z.number().int().positive(),
          quantity: z.number().int().positive(),
          note: z.string().max(255).optional(),
        })
      )
      .min(1, "At least one item is required"),
  })
  .superRefine((data, ctx) => {
    if (data.type === "dine-in" && !data.table_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["table_id"],
        message: "Table is required for dine-in orders",
      });
    }
  });

export type CreateOrderInput = z.infer<typeof createOrderSchema>;