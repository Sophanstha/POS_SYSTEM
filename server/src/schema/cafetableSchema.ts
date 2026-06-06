import z from "zod";

export const cafeTableSchema = z.object({
  table_number: z.coerce
    .number()
    .int("table_number must be an integer.")
    .positive("table_number must be a positive number."),
  capacity: z.coerce
    .number()
    .int("table_number must be an integer.")
    .positive("table_number must be a positive number.")
    .default(4),
  status: z.enum(["free", "pack"]).default("free"),
  outlet_id : z.coerce.number()
  .int("order id must be an integer.")
    .positive("order id must be a positive number.")
});
