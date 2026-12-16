import { NextResponse } from "next/server"
import { execute, newId, nowIso, queryOne } from "@/lib/db"
import { hashPassword, publicUser, setSessionCookie } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { safeTimeZone } from "@/lib/date"
import { signupSchema } from "@/lib/validation"
import type { User } from "@/lib/types"

export async function POST(request: Request) {
  try {
    const parsed = parseWith(signupSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    const { name, email, password, timezone } = parsed.data

    const existing = await queryOne<{ id: string }>("SELECT id FROM users WHERE email = ?", [email])
    if (existing) return jsonError("An account with this email already exists. Please log in.", 409)

    const id = newId("usr_")
    const now = nowIso()
    await execute(
      `INSERT INTO users (id, name, email, password_hash, phone, timezone, language, font_size, high_contrast, voice_rate, notify_dose, notify_caregiver, created_at)
       VALUES (?, ?, ?, ?, '', ?, 'en', 'normal', 0, 0.9, 1, 1, ?)`,
      [id, name, email, await hashPassword(password), safeTimeZone(timezone), now]
    )
    await execute(
      "INSERT INTO activity_log (id, user_id, type, title, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [newId("act_"), id, "account", "Account created", "Welcome to Last Mile Guardian", now]
    )
    const user = await queryOne<User & { password_hash: string }>("SELECT * FROM users WHERE id = ?", [id])
    if (!user) return jsonError("Could not create your account. Please try again.", 500)
    await setSessionCookie(id)
    return NextResponse.json({ user: publicUser(user) }, { status: 201 })
  } catch (error) {
    logApiError("auth/signup", error)
    return jsonError("Could not create your account right now. Please try again.", 500)
  }
}
