import { NextResponse } from "next/server"
import { execute, newId, nowIso, parseJson, query } from "@/lib/db"
import { requireApiUser } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { prescriptionSchema } from "@/lib/validation"
import { createMedicine, logActivity } from "@/lib/data"
import { dateInTimeZone } from "@/lib/date"

export const dynamic = "force-dynamic"

export async function GET() {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const rows = await query<{
      id: string
      file_name: string
      file_type: string
      extracted_text: string
      medicines_json: string
      confidence: number
      status: string
      created_at: string
    }>("SELECT * FROM prescriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 30", [user.id])
    const prescriptions = rows.map((row) => ({
      ...row,
      medicines: parseJson<unknown[]>(row.medicines_json, []),
    }))
    return NextResponse.json({ prescriptions })
  } catch (error) {
    logApiError("prescriptions GET", error)
    return jsonError("Could not load your prescriptions.", 500)
  }
}

export async function POST(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const parsed = parseWith(prescriptionSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    const data = parsed.data
    const today = dateInTimeZone(user.timezone)
    const createdMedicines = []
    for (const item of data.medicines) {
      const medicine = await createMedicine(user.id, {
        name: item.name,
        dosage: item.dosage,
        frequency: item.frequency,
        timings: item.frequency === "as_needed" ? [] : item.timings,
        food: item.food,
        instructions: item.instructions,
        startDate: today,
        endDate: null,
        active: true,
      })
      createdMedicines.push(medicine)
    }
    const id = newId("rx_")
    await execute(
      `INSERT INTO prescriptions (id, user_id, file_name, file_type, extracted_text, medicines_json, confidence, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)`,
      [id, user.id, data.fileName, data.fileType, data.extractedText, JSON.stringify(createdMedicines), Math.round(data.confidence), nowIso()]
    )
    await logActivity(
      user.id,
      "prescription_saved",
      "Prescription confirmed",
      `${data.fileName} — ${createdMedicines.length} medicine${createdMedicines.length === 1 ? "" : "s"} added after review`
    )
    return NextResponse.json({ id, medicines: createdMedicines }, { status: 201 })
  } catch (error) {
    logApiError("prescriptions POST", error)
    return jsonError("Could not save this prescription. Please try again.", 500)
  }
}
