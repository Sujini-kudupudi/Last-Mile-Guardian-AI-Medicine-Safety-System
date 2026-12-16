import { NextResponse } from "next/server"
import { requireApiUser } from "@/lib/auth"
import { jsonError, logApiError } from "@/lib/api"
import { getAdherence } from "@/lib/data"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const url = new URL(request.url)
    const requested = Number(url.searchParams.get("days") ?? 7)
    const days = [7, 14, 30, 60].includes(requested) ? requested : 7
    const data = await getAdherence(user.id, user.timezone, days)
    return NextResponse.json(data)
  } catch (error) {
    logApiError("adherence GET", error)
    return jsonError("Could not load adherence data.", 500)
  }
}
