import { NextResponse } from "next/server"
import { execute, nowIso, queryOne } from "@/lib/db"
import { requireApiUser } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { caregiverSchema } from "@/lib/validation"
import { caregiverPatchSchema } from "@/lib/caregiver-validation"
import { getAdherence, getCaregiverAlerts, logActivity, syncCaregiverAlerts } from "@/lib/data"
import type { CaregiverProfile } from "@/lib/types"

export const dynamic = "force-dynamic"

export async function GET() {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    await syncCaregiverAlerts(user)
    const profile = await queryOne<CaregiverProfile>("SELECT * FROM caregiver_profiles WHERE user_id = ?", [user.id])
    const alerts = await getCaregiverAlerts(user.id)
    const adherence = await getAdherence(user.id, user.timezone, 30)
    return NextResponse.json({ profile: profile ?? null, alerts, adherence })
  } catch (error) {
    logApiError("caregiver GET", error)
    return jsonError("Could not load caregiver data.", 500)
  }
}

export async function PUT(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const parsed = parseWith(caregiverSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    const { name, relation, phone, email, alertsEnabled } = parsed.data
    if (!phone && !email) return jsonError("Add a phone number or email address for your caregiver.", 422)
    const existing = await queryOne<{ user_id: string }>("SELECT user_id FROM caregiver_profiles WHERE user_id = ?", [user.id])
    if (existing) {
      await execute(
        "UPDATE caregiver_profiles SET name = ?, relation = ?, phone = ?, email = ?, alerts_enabled = ?, updated_at = ? WHERE user_id = ?",
        [name, relation, phone, email, alertsEnabled ? 1 : 0, nowIso(), user.id]
      )
    } else {
      await execute(
        "INSERT INTO caregiver_profiles (user_id, name, relation, phone, email, alerts_enabled, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [user.id, name, relation, phone, email, alertsEnabled ? 1 : 0, nowIso()]
      )
    }
    if (!alertsEnabled) {
      await execute("UPDATE caregiver_alerts SET read_at = ? WHERE user_id = ? AND read_at IS NULL", [nowIso(), user.id])
    }
    await logActivity(user.id, "caregiver_updated", "Caregiver settings updated", `${name}${relation ? ` (${relation})` : ""}`)
    const profile = await queryOne<CaregiverProfile>("SELECT * FROM caregiver_profiles WHERE user_id = ?", [user.id])
    return NextResponse.json({ profile })
  } catch (error) {
    logApiError("caregiver PUT", error)
    return jsonError("Could not save caregiver settings.", 500)
  }
}

export async function PATCH(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const parsed = parseWith(caregiverPatchSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    if (parsed.data.all) {
      await execute("UPDATE caregiver_alerts SET read_at = ? WHERE user_id = ? AND read_at IS NULL", [nowIso(), user.id])
    } else if (parsed.data.alertId) {
      await execute("UPDATE caregiver_alerts SET read_at = ? WHERE id = ? AND user_id = ?", [nowIso(), parsed.data.alertId, user.id])
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    logApiError("caregiver PATCH", error)
    return jsonError("Could not update alerts.", 500)
  }
}
