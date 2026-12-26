import { z } from "zod";

export const paymentMethodSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    accountInfo: z.string().trim().min(2).max(2000),
    instructions: z.string().trim().max(2000).optional().nullable(),
    active: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
  })
  .strict();

export const paymentMethodPatchSchema = paymentMethodSchema.partial();
