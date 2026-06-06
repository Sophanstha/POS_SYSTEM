import { z } from "zod";

export const LoginSchema = z.object({
  email: z.string()
  .trim()
  .lowercase()
  .email("Invalid email address"),
  password: z
    .string()
    .min(7, "Passworrd is too short.")
    .max(150, "Password cannot exceed 150 characters."),
  role: z.enum(["admin", "cashier"]).default('cashier'),
});

