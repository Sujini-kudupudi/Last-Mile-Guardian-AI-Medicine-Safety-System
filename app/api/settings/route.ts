import { NextResponse } from "next/server"
import { execute, queryOne } from "@/lib/db"
import { publicUser, requireApiUser } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { settingsSchema } from "@/lib/validation"
import { safeTimeZone } from "@/lib/date"
import { logActivity } from "@/lib/data"
import type { User } from "@/lib/types"

export const dynamic = "force-dynamic"

export async function GET() {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  return NextResponse.json({ user: publicUser(user) })
}

export async function PATCH(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const parsed = parseWith(settingsSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    const value = parsed.data
    const fields: string[] = []
    const params: unknown[] = []
    const set = (column: string, next: unknown) => {
      fields.push(`${column} = ?`)
      params.push(next)
    }
    if (value.name !== undefined) set("name", value.name)
    if (value.phone !== undefined) set("phone", value.phone)
    if (value.timezone !== undefined) set("timezone", safeTimeZone(value.timezone))
    if (value.language !== undefined) set("language", value.language)
    if (value.fontSize !== undefined) set("font_size", value.fontSize)
    if (value.highContrast !== undefined) set("high_contrast", value.highContrast ? 1 : 0)
    if (value.voiceRate !== undefined) set("voice_rate", value.voiceRate)
    if (value.notifyDose !== undefined) set("notify_dose", value.notifyDose ? 1 : 0)
    if (value.notifyCaregiver !== undefined) set("notify_caregiver", value.notifyCaregiver ? 1 : 0)
    if (fields.length === 0) return NextResponse.json({ user: publicUser(user) })
    params.push(user.id)
    await execute(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`, params)
    await logActivity(user.id, "settings", "Settings updated", "Profile, accessibility, or notification preferences changed")
    const updated = await queryOne<User>("SELECT * FROM users WHERE id = ?", [user.id])
    return NextResponse.json({ user: updated ? publicUser(updated) : publicUser(user) })
  } catch (error) {
    logApiError("settings PATCH", error)
    return jsonError("Could not save your settings. Please try again.", 500)
  }
}
