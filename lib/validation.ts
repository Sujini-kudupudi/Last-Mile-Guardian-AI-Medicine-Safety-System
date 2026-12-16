import { z } from "zod"
import { isValidDateKey } from "@/lib/date"

const dateKey = z.string().refine(isValidDateKey, "Use a valid date (YYYY-MM-DD)")
const slotEnum = z.enum(["morning", "afternoon", "evening", "night"])

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(160),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
  timezone: z.string().max(64).optional(),
})

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password").max(72),
})

export const medicineSchema = z
  .object({
    name: z.string().trim().min(1, "Medicine name is required").max(100),
    dosage: z.string().trim().max(60).optional().default(""),
    frequency: z.enum(["daily", "alternate_days", "weekly", "as_needed"]).default("daily"),
    timings: z.array(slotEnum).max(4).optional().default([]),
    food: z.enum(["before", "after", "with", "any"]).default("after"),
    instructions: z.string().trim().max(500).optional().default(""),
    startDate: dateKey,
    endDate: z.union([dateKey, z.literal(""), z.null()]).optional(),
    active: z.boolean().optional().default(true),
  })
  .superRefine((value, ctx) => {
    if (value.frequency !== "as_needed" && value.timings.length === 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["timings"], message: "Choose at least one time of day" })
    }
    if (value.endDate && value.endDate < value.startDate) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endDate"], message: "End date must be on or after the start date" })
    }
  })

export const medicinePatchSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    dosage: z.string().trim().max(60).optional(),
    frequency: z.enum(["daily", "alternate_days", "weekly", "as_needed"]).optional(),
    timings: z.array(slotEnum).max(4).optional(),
    food: z.enum(["before", "after", "with", "any"]).optional(),
    instructions: z.string().trim().max(500).optional(),
    startDate: dateKey.optional(),
    endDate: z.union([dateKey, z.literal(""), z.null()]).optional(),
    active: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "No fields to update")

export const doseSchema = z.object({
  medicineId: z.string().min(1).max(80),
  date: dateKey,
  slot: slotEnum,
})

export const safetyCheckSchema = z.object({
  medicines: z
    .array(z.string().trim().min(1).max(100))
    .min(2, "Enter at least two medicines or substances")
    .max(15, "Check up to 15 items at a time"),
})

export const assistantSchema = z.object({
  message: z.string().trim().min(1, "Type a question first").max(1500, "Please keep your question under 1500 characters"),
})

export const settingsSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  timezone: z.string().trim().max(64).optional(),
  language: z.enum(["en", "te"]).optional(),
  fontSize: z.enum(["normal", "large", "xlarge"]).optional(),
  highContrast: z.boolean().optional(),
  voiceRate: z.number().min(0.6).max(1.4).optional(),
  notifyDose: z.boolean().optional(),
  notifyCaregiver: z.boolean().optional(),
})

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  timezone: z.string().trim().max(64).optional(),
})

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password"),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(72),
})

export const caregiverSchema = z.object({
  name: z.string().trim().min(2, "Caregiver name is required").max(80),
  relation: z.string().trim().max(60).optional().default(""),
  phone: z.string().trim().max(30).optional().default(""),
  email: z.union([z.string().trim().email("Enter a valid email address").max(160), z.literal("")]).optional().default(""),
  alertsEnabled: z.boolean().default(true),
})

export const prescriptionSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  fileType: z.string().trim().max(80).optional().default(""),
  extractedText: z.string().trim().min(1, "Extracted text is required").max(6000),
  confidence: z.number().min(0).max(100).optional().default(0),
  medicines: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Medicine name is required").max(100),
        dosage: z.string().trim().max(60).optional().default(""),
        frequency: z.enum(["daily", "alternate_days", "weekly", "as_needed"]).optional().default("daily"),
        timings: z.array(slotEnum).optional().default([]),
        food: z.enum(["before", "after", "with", "any"]).optional().default("after"),
        instructions: z.string().trim().max(500).optional().default(""),
      })
    )
    .min(1, "Add at least one medicine before saving")
    .max(30),
})
