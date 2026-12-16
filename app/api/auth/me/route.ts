import { NextResponse } from "next/server"
import { getCurrentUser, publicUser } from "@/lib/auth"
import { jsonError } from "@/lib/api"

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return jsonError("Not signed in", 401)
  return NextResponse.json({ user: publicUser(user) })
}
