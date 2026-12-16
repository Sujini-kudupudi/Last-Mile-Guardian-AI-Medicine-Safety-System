import { NextResponse } from "next/server"
import { queryOne } from "@/lib/db"
import { publicUser, setSessionCookie, verifyPassword } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { loginSchema } from "@/lib/validation"
import type { User } from "@/lib/types"

export async function POST(request: Request) {
  try {
    const parsed = parseWith(loginSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    const { email, password } = parsed.data
    const user = await queryOne<User & { password_hash: string }>("SELECT * FROM users WHERE email = ?", [email])
    // Use the same message for unknown email and wrong password.
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return jsonError("Email or password is incorrect.", 401)
    }
    await setSessionCookie(user.id)
    return NextResponse.json({ user: publicUser(user) })
  } catch (error) {
    logApiError("auth/login", error)
    return jsonError("Could not log in right now. Please try again.", 500)
  }
}
