import { NextResponse } from "next/server"
import { requireApiUser } from "@/lib/auth"
import { jsonError, logApiError, parseWith, readJson } from "@/lib/api"
import { assistantSchema } from "@/lib/validation"
import { answerQuestion, clearChatHistory, getChatHistory, saveChatTurn } from "@/lib/assistant"

export const dynamic = "force-dynamic"

const globalLimiter = globalThis as unknown as { __lmgChatHits?: Map<string, number[]> }

function allowChat(userId: string): boolean {
  if (!globalLimiter.__lmgChatHits) globalLimiter.__lmgChatHits = new Map()
  const now = Date.now()
  const hits = (globalLimiter.__lmgChatHits.get(userId) ?? []).filter((time) => now - time < 60_000)
  if (hits.length >= 20) return false
  hits.push(now)
  globalLimiter.__lmgChatHits.set(userId, hits)
  return true
}

export async function GET() {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const messages = await getChatHistory(user.id, 60)
    return NextResponse.json({
      messages,
      aiConfigured: Boolean(process.env.OPENAI_API_KEY),
      disclaimer:
        "Answers come from your saved medicine data and a small verified dataset. This assistant does not diagnose or prescribe. Always confirm with your doctor or pharmacist.",
    })
  } catch (error) {
    logApiError("assistant GET", error)
    return jsonError("Could not load chat history.", 500)
  }
}

export async function POST(request: Request) {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    const parsed = parseWith(assistantSchema, await readJson(request))
    if (!parsed.success) return parsed.response
    if (!allowChat(user.id)) return jsonError("You are sending messages too quickly. Please wait a minute and try again.", 429)
    const answer = await answerQuestion(user, parsed.data.message)
    const saved = await saveChatTurn(user.id, parsed.data.message, answer)
    return NextResponse.json({ ...saved, mode: answer.mode })
  } catch (error) {
    logApiError("assistant POST", error)
    return jsonError("The assistant could not answer right now. Please try again.", 500)
  }
}

export async function DELETE() {
  const user = await requireApiUser()
  if (!user) return jsonError("Please log in to continue.", 401)
  try {
    await clearChatHistory(user.id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    logApiError("assistant DELETE", error)
    return jsonError("Could not clear chat history.", 500)
  }
}
