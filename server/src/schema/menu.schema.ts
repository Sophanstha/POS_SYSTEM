import { z } from "zod";

export const createMenuItemSchema = z.object({
  name: z.string().min(1).max(150),

  category_id: z.coerce.number().int().positive(),

  price: z.coerce
    .number()
    .positive()
    .finite()
    .multipleOf(0.01),

  description: z.string().max(500).optional(),

  is_available: z
    .union([z.string(), z.boolean()])
    .transform((val) => val === true || val === "true")
    .optional()
    .default(true),
});

export const updateMenuItemSchema = createMenuItemSchema.partial();

export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;