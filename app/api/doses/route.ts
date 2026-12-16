import { NextResponse } from "next/server"
import { execute, newId, nowIso, queryOne } from "@/lib/db"
import { requireApiUser } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { doseSchema } from "@/lib/validation"
import { dateInTimeZone, diffDays, isValidDateKey, minutesInTimeZone } from "@/lib/date"
import { getDoseEvents, getUserMedicines, logActivity } from "@/lib/data"
import { buildDayDoses, hydrateMedicine, indexEvents, isScheduledOn, type MedicineRow } from "@/lib/schedule"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const url = new URL(request.url)
    const date = url.searchParams.get("date") ?? ""
    if (!isValidDateKey(date)) return jsonError("Use a valid date (YYYY-MM-DD).", 400)
    const today = dateInTimeZone(user.timezone)
    const offset = diffDays(today, date)
    if (offset < -60 || offset > 1) {
      return jsonError("Dose details are available for the last 60 days and tomorrow only.", 400)
    }
    const medicines = await getUserMedicines(user.id, true)
    const events = indexEvents(await getDoseEvents(user.id, date, date))
    const doses = buildDayDoses(medicines, events, date, today, minutesInTimeZone(user.timezone))
    return NextResponse.json({ date, today, doses })
  } catch (error) {
    logApiError("doses GET", error)
    return jsonError("Could not load doses for this day.", 500)
  }
}

export async function POST(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const parsed = parseWith(doseSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    const { medicineId, date, slot } = parsed.data
    const today = dateInTimeZone(user.timezone)
    const offset = diffDays(today, date)
    if (offset < -60 || offset > 1) {
      return jsonError("You can only mark doses from the last 60 days or tomorrow.", 400)
    }
    const row = await queryOne<MedicineRow>("SELECT * FROM medicines WHERE id = ? AND user_id = ?", [medicineId, user.id])
    if (!row) return jsonError("Medicine not found.", 404)
    const medicine = hydrateMedicine(row)
    if (!isScheduledOn(medicine, date) || !medicine.timings.includes(slot)) {
      return jsonError("This medicine is not scheduled for that date and time.", 400)
    }
    const existing = await queryOne<{ id: string }>(
      "SELECT id FROM dose_events WHERE medicine_id = ? AND scheduled_date = ? AND slot = ?",
      [medicineId, date, slot]
    )
    const now = nowIso()
    if (existing) {
      await execute("UPDATE dose_events SET taken_at = ?, note = 'taken' WHERE id = ?", [now, existing.id])
    } else {
      await execute(
        "INSERT INTO dose_events (id, user_id, medicine_id, scheduled_date, slot, taken_at, note) VALUES (?, ?, ?, ?, ?, ?, 'taken')",
        [newId("dose_"), user.id, medicineId, date, slot, now]
      )
    }
    // A taken dose is no longer a missed dose.
    await execute("DELETE FROM caregiver_alerts WHERE medicine_id = ? AND scheduled_date = ? AND slot = ?", [medicineId, date, slot])
    await logActivity(user.id, "dose_taken", "Dose marked as taken", `${medicine.name} — ${slot} on ${date}`)
    return NextResponse.json({ ok: true, takenAt: now })
  } catch (error) {
    logApiError("doses POST", error)
    return jsonError("Could not save this dose. Please try again.", 500)
  }
}

export async function DELETE(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const url = new URL(request.url)
    const medicineId = url.searchParams.get("medicineId") ?? ""
    const date = url.searchParams.get("date") ?? ""
    const slot = url.searchParams.get("slot") ?? ""
    if (!medicineId || !isValidDateKey(date) || !["morning", "afternoon", "evening", "night"].includes(slot)) {
      return jsonError("Invalid dose reference.", 400)
    }
    const medicine = await queryOne<{ name: string }>("SELECT name FROM medicines WHERE id = ? AND user_id = ?", [medicineId, user.id])
    if (!medicine) return jsonError("Medicine not found.", 404)
    await execute(
      "DELETE FROM dose_events WHERE user_id = ? AND medicine_id = ? AND scheduled_date = ? AND slot = ?",
      [user.id, medicineId, date, slot]
    )
    await logActivity(user.id, "dose_undone", "Dose unmarked", `${medicine.name} — ${slot} on ${date}`)
    return NextResponse.json({ ok: true })
  } catch (error) {
    logApiError("doses DELETE", error)
    return jsonError("Could not undo this dose. Please try again.", 500)
  }
}
