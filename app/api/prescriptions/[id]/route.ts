import { NextResponse } from "next/server"
import { execute, queryOne } from "@/lib/db"
import { requireApiUser } from "@/lib/auth"
import { jsonError, logApiError } from "@/lib/api"

type Context = { params: Promise<{ id: string }> }

export async function DELETE(_request: Request, context: Context) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const { id } = await context.params
    const row = await queryOne<{ file_name: string }>("SELECT file_name FROM prescriptions WHERE id = ? AND user_id = ?", [id, user.id])
    if (!row) return jsonError("Prescription not found.", 404)
    // The confirmed medicines stay in the medicine list; only the upload record is removed.
    await execute("DELETE FROM prescriptions WHERE id = ? AND user_id = ?", [id, user.id])
    return NextResponse.json({ ok: true })
  } catch (error) {
    logApiError("prescription DELETE", error)
    return jsonError("Could not remove this prescription record.", 500)
  }
}
