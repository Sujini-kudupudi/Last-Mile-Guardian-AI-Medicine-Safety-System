import { NextResponse } from "next/server"
import { execute, newId, nowIso, parseJson, query } from "@/lib/db"
import { requireApiUser } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { safetyCheckSchema } from "@/lib/validation"
import { checkMedicineSafety } from "@/lib/safety"
import { logActivity } from "@/lib/data"
import type { SafetyResult } from "@/lib/types"

export const dynamic = "force-dynamic"

export async function GET() {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const rows = await query<{ id: string; medicines_json: string; result_json: string; created_at: string }>(
      "SELECT id, medicines_json, result_json, created_at FROM safety_checks WHERE user_id = ? ORDER BY created_at DESC LIMIT 15",
      [user.id]
    )
    const history = rows.map((row) => ({
      id: row.id,
      medicines: parseJson<string[]>(row.medicines_json, []),
      result: parseJson<SafetyResult | null>(row.result_json, null),
      createdAt: row.created_at,
    }))
    return NextResponse.json({ history })
  } catch (error) {
    logApiError("safety GET", error)
    return jsonError("Could not load safety-check history.", 500)
  }
}

export async function POST(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const parsed = parseWith(safetyCheckSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    const result = checkMedicineSafety(parsed.data.medicines)
    const id = newId("chk_")
    const createdAt = nowIso()
    await execute(
      "INSERT INTO safety_checks (id, user_id, medicines_json, result_json, created_at) VALUES (?, ?, ?, ?, ?)",
      [id, user.id, JSON.stringify(result.checked), JSON.stringify(result), createdAt]
    )
    await logActivity(
      user.id,
      "safety_check",
      "Medicine safety check",
      `${result.checked.join(" + ")} — ${result.findings.length} finding${result.findings.length === 1 ? "" : "s"}`
    )
    return NextResponse.json({ id, result })
  } catch (error) {
    logApiError("safety POST", error)
    return jsonError("Could not run the safety check. Please try again.", 500)
  }
}
