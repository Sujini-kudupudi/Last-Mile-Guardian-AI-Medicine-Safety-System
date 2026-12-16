import { z } from "zod"

export const caregiverPatchSchema = z
  .object({
    alertId: z.string().max(80).optional(),
    all: z.boolean().optional(),
  })
  .refine((value) => Boolean(value.alertId) || value.all === true, "Provide an alert to update")
