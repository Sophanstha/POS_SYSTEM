import { z } from 'zod';

export const createOutletSchema = z.object({
  name: z
    .string('Outlet name is required.')
    .min(1, 'Name cannot be empty.')
    .max(150, 'Name cannot exceed 150 characters.'),

  address: z.string().max(500).optional().nullable(),

  phone: z
    .string()
    .max(20, 'Phone cannot exceed 20 characters.')
    .optional()
    .nullable(),

  is_active: z.boolean().optional().default(true),
  outlet_id : z.coerce.number().optional()
});

export const updateOutletSchema = createOutletSchema.partial();

export type CreateOutletInput = z.infer<typeof createOutletSchema>;
export type UpdateOutletInput = z.infer<typeof updateOutletSchema>;