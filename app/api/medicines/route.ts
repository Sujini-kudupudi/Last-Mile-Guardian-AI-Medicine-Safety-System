import { NextResponse } from "next/server"
import { requireApiUser } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { medicineSchema } from "@/lib/validation"
import { createMedicine, getUserMedicines, logActivity } from "@/lib/data"

export async function GET() {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const medicines = await getUserMedicines(user.id)
    return NextResponse.json({ medicines })
  } catch (error) {
    logApiError("medicines GET", error)
    return jsonError("Could not load your medicines.", 500)
  }
}

export async function POST(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const parsed = parseWith(medicineSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    const input = parsed.data
    const medicine = await createMedicine(user.id, {
      name: input.name,
      dosage: input.dosage,
      frequency: input.frequency,
      timings: input.frequency === "as_needed" ? [] : input.timings,
      food: input.food,
      instructions: input.instructions,
      startDate: input.startDate,
      endDate: input.endDate || null,
      active: input.active,
    })
    await logActivity(user.id, "medicine_added", "Medicine added", `${medicine.name}${medicine.dosage ? ` ${medicine.dosage}` : ""}`)
    return NextResponse.json({ medicine }, { status: 201 })
  } catch (error) {
    logApiError("medicines POST", error)
    return jsonError("Could not save this medicine. Please try again.", 500)
  }
}
