import { NextResponse } from "next/server"
import { requireApiUser } from "@/lib/auth"
import { jsonError, logApiError } from "@/lib/api"
import { getDashboardData, syncCaregiverAlerts } from "@/lib/data"

export const dynamic = "force-dynamic"

export async function GET() {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    await syncCaregiverAlerts(user)
    const data = await getDashboardData(user)
    return NextResponse.json(data)
  } catch (error) {
    logApiError("dashboard GET", error)
    return jsonError("Could not load your dashboard.", 500)
  }
}
