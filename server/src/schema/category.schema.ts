// import { z } from "zod";

// export const categorySchema = z.object({
//   id: z.number().int().positive(),
//   name: z.string().min(1).max(100),
//   created_at: z.coerce.date().default(() => new Date()),
// });

// export const createCategorySchema = categorySchema.omit({
//   id: true,
//   created_at: true,
// });

// // TypeScript types inferred from the schema
// export type Category = z.infer<typeof categorySchema>;
// export type CreateCategoryDto = z.infer<typeof createCategorySchema>;


import { z } from "zod";

export const categorySchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1, "Name is required").max(100, "Name too long").trim(),
  image_url: z.string().url("Invalid image URL"),
  created_at: z.coerce.date().default(() => new Date()),
});

export const createCategorySchema = categorySchema.pick({ name: true });

// image_url optional on update — only replace if a new file is uploaded
export const updateCategorySchema = categorySchema.pick({ name: true });

export type Category = z.infer<typeof categorySchema>;
export type CreateCategoryDto = z.infer<typeof createCategorySchema>;
export type UpdateCategoryDto = z.infer<typeof updateCategorySchema>;