import { NextResponse } from "next/server"
import { ZodError, type ZodTypeAny, type z } from "zod"

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status })
}

export function jsonOk(data: unknown, status = 200) {
  return NextResponse.json(data, { status })
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    return null
  }
}

export function parseWith<S extends ZodTypeAny>(
  schema: S,
  data: unknown
): { success: true; data: z.infer<S> } | { success: false; response: NextResponse } {
  try {
    return { success: true, data: schema.parse(data) }
  } catch (error) {
    if (error instanceof ZodError) {
      const message = error.issues.map((issue) => issue.message).join(". ")
      return { success: false, response: jsonError(message, 422) }
    }
    return { success: false, response: jsonError("Invalid request data", 422) }
  }
}

export function logApiError(scope: string, error: unknown) {
  console.error(`[${scope}]`, error instanceof Error ? error.message : error)
}
