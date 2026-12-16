import { NextResponse } from "next/server"
import OpenAI from "openai"
import { z } from "zod"
import { requireApiUser } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { parsePrescriptionText, type ExtractedMedicine } from "@/lib/prescription-parser"

const parseSchema = z.object({
  text: z.string().trim().min(3, "Add or extract some prescription text first").max(6000),
})

const aiSchema = z.object({
  medicines: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(100),
        dosage: z.string().trim().max(60).optional().default(""),
        frequency: z.enum(["daily", "alternate_days", "weekly", "as_needed"]).optional().default("daily"),
        timings: z.array(z.enum(["morning", "afternoon", "evening", "night"])).optional().default([]),
        food: z.enum(["before", "after", "with", "any"]).optional().default("any"),
        instructions: z.string().trim().max(500).optional().default(""),
      })
    )
    .max(20),
  confidence: z.number().min(0).max(100).optional().default(0),
})

export async function POST(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const parsed = parseWith(parseSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    const text = parsed.data.text
    const local = parsePrescriptionText(text)

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ ...local, mode: "local" })
    }

    try {
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
      const completion = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0,
        max_tokens: 900,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Extract medicine details from prescription text. Return ONLY JSON: {\"medicines\":[{\"name\":\"\",\"dosage\":\"\",\"frequency\":\"daily|alternate_days|weekly|as_needed\",\"timings\":[\"morning|afternoon|evening|night\"],\"food\":\"before|after|with|any\",\"instructions\":\"\"}],\"confidence\":0-100}. Rules: copy only what the text supports; never invent a medicine, dose, or timing. Leave dosage empty if unclear and set timings [] if unclear. Use frequency as_needed if the text says SOS/PRN or gives no schedule. Keep instructions close to the original wording. confidence reflects how legible and complete the text is.",
          },
          { role: "user", content: text },
        ],
      })
      const content = completion.choices[0]?.message?.content
      if (!content) throw new Error("Empty AI response")
      const validated = aiSchema.safeParse(JSON.parse(content))
      if (!validated.success) throw new Error("AI response did not match the expected format")
      return NextResponse.json({
        medicines: validated.data.medicines as ExtractedMedicine[],
        confidence: Math.round(validated.data.confidence),
        mode: "openai",
      })
    } catch (aiError) {
      logApiError("prescriptions/parse AI fallback", aiError)
      return NextResponse.json({ ...local, mode: "local", aiFallback: true })
    }
  } catch (error) {
    logApiError("prescriptions/parse", error)
    return jsonError("Could not read medicine details from this text. Please add them by hand.", 500)
  }
}
