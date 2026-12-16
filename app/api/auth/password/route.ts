import { NextResponse } from "next/server"
import { execute, nowIso, queryOne } from "@/lib/db"
import { hashPassword, requireApiUser, verifyPassword } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { passwordChangeSchema } from "@/lib/validation"
import type { User } from "@/lib/types"

export async function POST(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const parsed = parseWith(passwordChangeSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    const row = await queryOne<User & { password_hash: string }>("SELECT * FROM users WHERE id = ?", [user.id])
    if (!row || !(await verifyPassword(parsed.data.currentPassword, row.password_hash))) {
      return jsonError("Your current password is incorrect.", 400)
    }
    await execute("UPDATE users SET password_hash = ? WHERE id = ?", [await hashPassword(parsed.data.newPassword), user.id])
    await execute(
      "INSERT INTO activity_log (id, user_id, type, title, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [crypto.randomUUID(), user.id, "account", "Password changed", "Your password was updated", nowIso()]
    )
    return NextResponse.json({ ok: true })
  } catch (error) {
    logApiError("auth/password", error)
    return jsonError("Could not change your password right now. Please try again.", 500)
  }
}
