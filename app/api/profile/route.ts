import { NextResponse } from "next/server"
import { execute, queryOne } from "@/lib/db"
import { publicUser, requireApiUser } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { profileUpdateSchema } from "@/lib/validation"
import { safeTimeZone } from "@/lib/date"
import { logActivity } from "@/lib/data"
import type { User } from "@/lib/types"

export async function PATCH(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const parsed = parseWith(profileUpdateSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    const value = parsed.data
    const fields: string[] = []
    const params: unknown[] = []
    if (value.name !== undefined) {
      fields.push("name = ?")
      params.push(value.name)
    }
    if (value.phone !== undefined) {
      fields.push("phone = ?")
      params.push(value.phone)
    }
    if (value.timezone !== undefined) {
      fields.push("timezone = ?")
      params.push(safeTimeZone(value.timezone))
    }
    if (fields.length === 0) return NextResponse.json({ user: publicUser(user) })
    params.push(user.id)
    await execute(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`, params)
    await logActivity(user.id, "profile", "Profile updated", "Personal details changed")
    const updated = await queryOne<User>("SELECT * FROM users WHERE id = ?", [user.id])
    return NextResponse.json({ user: updated ? publicUser(updated) : publicUser(user) })
  } catch (error) {
    logApiError("profile PATCH", error)
    return jsonError("Could not update your profile. Please try again.", 500)
  }
}
