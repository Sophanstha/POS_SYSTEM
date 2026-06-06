import { z } from "zod";

export const UserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name cannot be empty.")
    .max(150, "Name cannot exceed 150 characters."),

  email: z.string().trim().toLowerCase().email("Invalid email address"),

  password: z
    .string()
    .min(7, "Password is too short.")
    .max(150, "Password cannot exceed 150 characters."),

  mobileNumber: z
    .string()
    .trim()
    .regex(/^(98|97)\d{8}$/, "Please enter a valid Nepal mobile number."),
  role: z.enum(["admin", "cashier", "superadmin"]).default("cashier"),
  outlet_id: z.coerce
    .number()
    .int("order id must be an integer.")
    .positive("order id must be a positive number."),
});

export type UserInput = z.infer<typeof UserSchema>;
