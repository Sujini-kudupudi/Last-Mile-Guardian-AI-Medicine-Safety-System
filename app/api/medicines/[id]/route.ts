import { NextResponse } from "next/server"
import { execute, queryOne } from "@/lib/db"
import { requireApiUser } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { medicinePatchSchema, medicineSchema } from "@/lib/validation"
import { logActivity } from "@/lib/data"
import { hydrateMedicine, type MedicineRow } from "@/lib/schedule"

type Context = { params: Promise<{ id: string }> }

export async function GET(_request: Request, context: Context) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const { id } = await context.params
    const row = await queryOne<MedicineRow>("SELECT * FROM medicines WHERE id = ? AND user_id = ?", [id, user.id])
    if (!row) return jsonError("Medicine not found.", 404)
    return NextResponse.json({ medicine: hydrateMedicine(row) })
  } catch (error) {
    logApiError("medicine GET", error)
    return jsonError("Could not load this medicine.", 500)
  }
}

export async function PATCH(request: Request, context: Context) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const { id } = await context.params
    const existingRow = await queryOne<MedicineRow>("SELECT * FROM medicines WHERE id = ? AND user_id = ?", [id, user.id])
    if (!existingRow) return jsonError("Medicine not found.", 404)
    const parsed = parseWith(medicinePatchSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    const existing = hydrateMedicine(existingRow)
    const patch = parsed.data
    const merged = {
      name: patch.name ?? existing.name,
      dosage: patch.dosage ?? existing.dosage,
      frequency: patch.frequency ?? existing.frequency,
      timings: patch.timings ?? existing.timings,
      food: patch.food ?? existing.food,
      instructions: patch.instructions ?? existing.instructions,
      startDate: patch.startDate ?? existing.start_date,
      endDate: patch.endDate === undefined ? existing.end_date : patch.endDate || null,
      active: patch.active ?? Boolean(existing.active),
    }
    const full = parseWith(medicineSchema, merged)
    if (!full.success) return full.response
    const value = full.data
    const timings = value.frequency === "as_needed" ? [] : value.timings
    await execute(
      `UPDATE medicines SET name = ?, dosage = ?, frequency = ?, timings = ?, food = ?, instructions = ?, start_date = ?, end_date = ?, active = ?, updated_at = ? WHERE id = ? AND user_id = ?`,
      [
        value.name,
        value.dosage,
        value.frequency,
        JSON.stringify(timings),
        value.food,
        value.instructions,
        value.startDate,
        value.endDate || null,
        value.active ? 1 : 0,
        new Date().toISOString(),
        id,
        user.id,
      ]
    )
    if (!value.active) {
      await execute("DELETE FROM caregiver_alerts WHERE user_id = ? AND medicine_id = ? AND scheduled_date >= ?", [user.id, id, new Date().toISOString().slice(0, 10)])
    }
    await logActivity(user.id, "medicine_updated", "Medicine updated", value.name)
    const updated = await queryOne<MedicineRow>("SELECT * FROM medicines WHERE id = ? AND user_id = ?", [id, user.id])
    return NextResponse.json({ medicine: updated ? hydrateMedicine(updated) : null })
  } catch (error) {
    logApiError("medicine PATCH", error)
    return jsonError("Could not update this medicine. Please try again.", 500)
  }
}

export async function DELETE(_request: Request, context: Context) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const { id } = await context.params
    const row = await queryOne<{ name: string }>("SELECT name FROM medicines WHERE id = ? AND user_id = ?", [id, user.id])
    if (!row) return jsonError("Medicine not found.", 404)
    await execute("DELETE FROM dose_events WHERE medicine_id = ? AND user_id = ?", [id, user.id])
    await execute("DELETE FROM caregiver_alerts WHERE medicine_id = ? AND user_id = ?", [id, user.id])
    await execute("DELETE FROM medicines WHERE id = ? AND user_id = ?", [id, user.id])
    await logActivity(user.id, "medicine_deleted", "Medicine removed", row.name)
    return NextResponse.json({ ok: true })
  } catch (error) {
    logApiError("medicine DELETE", error)
    return jsonError("Could not delete this medicine. Please try again.", 500)
  }
}
