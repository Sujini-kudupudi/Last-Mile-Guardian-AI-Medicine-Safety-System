import "server-only"
import OpenAI from "openai"
import { execute, newId, nowIso, parseJson, query, queryOne } from "@/lib/db"
import { dateInTimeZone, formatDateKey, minutesInTimeZone } from "@/lib/date"
import {
  buildAdherenceDays,
  buildDayDoses,
  buildUpcomingDoses,
  indexEvents,
  scoreFromDays,
} from "@/lib/schedule"
import { SAFETY_SOURCE, canonicalName, displayCanonical } from "@/lib/safety-data"
import { checkMedicineSafety, interactionsFor, severityLabel } from "@/lib/safety"
import { getDoseEvents, getUserMedicines } from "@/lib/data"
import { FOOD_LABELS, SLOT_LABELS, type ChatMessage, type ChatSource, type DoseItem, type Medicine, type SafetyResult, type User } from "@/lib/types"

export interface AssistantAnswer {
  content: string
  sources: ChatSource[]
  mode: "openai" | "local"
}

const EMERGENCY_PATTERN =
  /(chest pain|can'?t breathe|cannot breathe|difficulty breathing|not breathing|unconscious|passed out|overdose|took too many|suicid|severe bleeding|vomiting blood|anaphyla|swelling of (the )?(face|throat)|slurred speech|face drooping|weakness on one side|seizure|fainted)/i

const INTERACTION_PATTERN =
  /(interact|safe to take|take .* together|together|combine|combination|mix|along with|contraindicat|can i take .* with|is it safe.*with|with alcohol)/i

const SCHEDULE_PATTERN = /(today|schedule|doses|what .*take|next dose|upcoming|when .*take|which medicine.*now|medicine plan)/i
const MISSED_PATTERN = /(missed|forgot|skip|late dose|didn'?t take|did not take)/i
const ADHERENCE_PATTERN = /(adheren|score|progress|how am i doing|completion|weekly|this week)/i
const MED_LIST_PATTERN = /(my medicines|my medications|medicine list|what medicines|which medicines|list .*med|all my meds|current medications)/i
const CAREGIVER_PATTERN = /(caregiver|family member|my son|my daughter|attendant)/i
const PRESCRIPTION_PATTERN = /(prescription|ocr|upload)/i
const GREETING_PATTERN = /^(hi|hii+|hello|hey|namaste|vanakkam|good (morning|afternoon|evening))\b/i

// Small set of general, non-diagnostic education notes used when no LLM key is configured.
const GENERAL_TOPICS: Array<{ pattern: RegExp; title: string; text: string; source: string }> = [
  {
    pattern: /(missed|forgot|skip|late)/i,
    title: "What to do after a missed dose",
    text: "Take the missed dose as soon as you remember, unless it is almost time for the next dose. Never take two doses at the same time to catch up. Some medicines, such as blood thinners, diabetes medicines, and heart medicines, need special instructions. Ask your doctor or pharmacist about those.",
    source: "General medication safety guidance (US FDA: Medicine Disposal and Safe Use; WHO Medication Without Harm).",
  },
  {
    pattern: /(paracetamol|acetaminophen|dolo|crocin|calpol)/i,
    title: "Paracetamol daily limit",
    text: "For adults, the maximum daily dose of paracetamol from all sources is usually 4,000 mg (4 g). Many combination cold and pain products also contain paracetamol. Check every label so you do not take two products with the same ingredient. People with liver disease or regular alcohol use may need a lower limit, so ask your doctor.",
    source: "US FDA acetaminophen label (maximum daily dose and liver warning).",
  },
  {
    pattern: /(antibiotic|amoxicillin|azithromycin|cephalexin|doxycycline)/i,
    title: "Taking antibiotics safely",
    text: "Finish the full course exactly as prescribed, even if you feel better. Do not save leftover antibiotics or share them. Ask your pharmacist about spacing antibiotics from calcium, iron, or antacids, because some antibiotics bind to them.",
    source: "General medication safety guidance (WHO: antimicrobial resistance; US FDA antibiotic use guidance).",
  },
  {
    pattern: /(blood pressure|bp|amlodipine|telmisartan|losartan|ramipril|enalapril|lisinopril|hypertension)/i,
    title: "Blood pressure medicines",
    text: "Take blood pressure medicines at the same time each day. Do not stop them suddenly, even if you feel fine, because blood pressure can rise again. Stand up slowly if you feel dizzy. Keep a log of home readings for your doctor.",
    source: "General medication safety guidance (US FDA high blood pressure information).",
  },
  {
    pattern: /(diabetes|sugar|metformin|insulin|glimepiride|hypoglyc)/i,
    title: "Diabetes medicines",
    text: "Take diabetes medicines with or without food as your label says. Know the signs of low blood sugar: shaking, sweating, confusion, fast heartbeat, and hunger. If you can swallow safely, take fast sugar such as glucose tablets or fruit juice, then eat a snack. Ask your doctor for your personal low-sugar plan.",
    source: "General medication safety guidance (US FDA diabetes medicines information).",
  },
  {
    pattern: /(store|storage|expiry|expired|fridge|refrigerat)/i,
    title: "Storing medicines",
    text: "Keep medicines in a dry, cool place away from direct sunlight unless the label says to refrigerate them. Keep them in the original labelled container, out of reach of children. Do not use expired medicines. Check with a pharmacist before flushing medicines; some can be returned to a take-back point.",
    source: "US FDA: Where and How to Dispose of Unused Medicines; medicine storage label guidance.",
  },
  {
    pattern: /(food|before food|after food|empty stomach|with food)/i,
    title: "Food and medicine timing",
    text: "Follow the food instruction on your prescription and label. 'Before food' usually means 30 to 60 minutes before eating. 'After food' usually means with or soon after a meal. Some medicines, such as levothyroxine, need a longer gap. Ask your pharmacist if your label is unclear.",
    source: "General medication safety guidance (US FDA: Taking Medicines Safely).",
  },
]

/** Find known medicine/substance names mentioned in free text. */
export function detectItemsInText(text: string): string[] {
  const lower = text.toLowerCase()
  const found: string[] = []
  const aliases = [
    "acetylsalicylic acid",
    "isosorbide mononitrate",
    "isosorbide dinitrate",
    "potassium chloride",
    "ferrous sulfate",
    "ferrous fumarate",
    "calcium carbonate",
    "glyceryl trinitrate",
    "potassium supplement",
    "potassium-sparing diuretic",
    "ace inhibitor",
    "acetaminophen",
    "paracetamol",
    "nitroglycerin",
    "clarithromycin",
    "spironolactone",
    "levothyroxine",
    "methotrexate",
    "ciprofloxacin",
    "sertraline",
    "escitalopram",
    "citalopram",
    "paroxetine",
    "omeprazole",
    "clopidogrel",
    "alprazolam",
    "oxycodone",
    "tramadol",
    "simvastatin",
    "ibuprofen",
    "naproxen",
    "fluoxetine",
    "phenelzine",
    "tranylcypromine",
    "selegiline",
    "amiodarone",
    "warfarin",
    "metformin",
    "clarithro",
    "sildenafil",
    "tizanidine",
    "digoxin",
    "lithium",
    "aspirin",
    "alcohol",
    "nitrates",
    "thyronorm",
    "eltroxin",
    "calcium",
    "glucophage",
    "glycomet",
    "diazepam",
    "lorazepam",
    "clonazepam",
    "morphine",
    "codeine",
    "fentanyl",
    "opioid",
    "iron",
    "viagra",
    "cordarone",
    "ecosprin",
    "disprin",
    "ciplox",
    "biaxin",
    "zanaflex",
    "lanoxin",
    "plavix",
    "losec",
    "maoi",
    "ssri",
    "zn",
    "dolo",
    "crocin",
    "calpol",
    "brufen",
    "tylenol",
    "advil",
    "ultram",
    "zocor",
    "beer",
    "wine",
    "whisky",
    "whiskey",
    "vodka",
    "liquor",
    "enalapril",
    "lisinopril",
    "ramipril",
    "naprosyn",
    "xanax",
  ].sort((a, b) => b.length - a.length)
  for (const alias of aliases) {
    if (alias.length <= 3) continue
    const pattern = new RegExp(`(^|[^a-z])${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`, "i")
    if (pattern.test(lower)) {
      const canonical = canonicalName(alias)
      if (!found.includes(canonical)) found.push(canonical)
    }
  }
  return found
}

const NON_DRUG_COMPANIONS = new Set([
  "food",
  "meal",
  "meals",
  "water",
  "milk",
  "juice",
  "coffee",
  "tea",
  "breakfast",
  "lunch",
  "dinner",
  "empty stomach",
  "my",
  "my medicines",
  "my meds",
  "medicines",
  "meds",
  "tablets",
  "them",
  "it",
  "this",
])

/** Pull an item after "with ..." that is not in the known-name list, so it can be reported as unverified. */
function extractCompanionItems(question: string, already: string[]): string[] {
  const found: string[] = []
  const pattern = /\bwith\s+([a-z][a-z0-9\s-]{1,48})/gi
  let match: RegExpExecArray | null
  while ((match = pattern.exec(question)) !== null) {
    let phrase = match[1]
      .replace(/[?.!,;].*$/, " ")
      .replace(/\b(today|now|safely|safe|okay|ok|interact|together|work|be taken|at the same time)\b.*$/i, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase()
    if (!phrase || NON_DRUG_COMPANIONS.has(phrase)) continue
    if (/^(my|the|a|an|some|any)\b/.test(phrase)) continue
    if (phrase.split(" ").length > 5) phrase = phrase.split(" ").slice(0, 5).join(" ")
    const canonical = canonicalName(phrase)
    if (!canonical || NON_DRUG_COMPANIONS.has(canonical)) continue
    if (already.some((item) => canonicalName(item) === canonical)) continue
    if (found.some((item) => canonicalName(item) === canonical)) continue
    found.push(phrase)
  }
  return found
}

async function loadMessages(userId: string, limit = 20): Promise<ChatMessage[]> {
  const rows = await query<{
    id: string
    role: "user" | "assistant"
    content: string
    sources_json: string
    created_at: string
  }>(
    `SELECT id, role, content, sources_json, created_at FROM (
       SELECT * FROM chat_messages WHERE user_id = ? ORDER BY created_at DESC LIMIT ?
     ) recent ORDER BY created_at ASC`,
    [userId, limit]
  )
  return rows.map((row) => ({
    id: row.id,
    role: row.role,
    content: row.content,
    sources: parseJson<ChatSource[]>(row.sources_json, []),
    createdAt: row.created_at,
  }))
}

export async function getChatHistory(userId: string, limit = 40): Promise<ChatMessage[]> {
  return loadMessages(userId, limit)
}

export async function clearChatHistory(userId: string): Promise<void> {
  await execute("DELETE FROM chat_messages WHERE user_id = ?", [userId])
}

function doseLine(dose: DoseItem): string {
  return `${SLOT_LABELS[dose.slot]} (${dose.time}) — ${dose.medicineName}${dose.dosage ? ` ${dose.dosage}` : ""} — ${FOOD_LABELS[dose.food]}`
}

function statusLabel(status: DoseItem["status"]): string {
  if (status === "taken") return "taken"
  if (status === "missed") return "not marked as taken"
  return "upcoming"
}

function safetyReply(items: string[], result: SafetyResult): { content: string; sources: ChatSource[] } {
  if (items.length < 2) {
    return {
      content:
        "I need at least two medicine or substance names to check a combination. For example: \"Can I take ibuprofen with warfarin?\" You can also open the Safety Checker to check several medicines at once.",
      sources: [{ title: "Safety Checker", detail: "Checks pairs against the built-in verified interaction dataset." }],
    }
  }
  const lines: string[] = []
  lines.push(`I checked ${items.join(", ")} against the built-in interaction dataset.`)
  if (result.findings.length > 0) {
    for (const finding of result.findings) {
      lines.push("")
      lines.push(`${severityLabel(finding.severity).toUpperCase()} — ${finding.pair[0]} + ${finding.pair[1]}: ${finding.message}.`)
      lines.push(finding.explanation)
      lines.push(`Next step: ${finding.nextStep}`)
      lines.push(`Source: ${finding.source}`)
    }
  } else {
    lines.push("")
    lines.push("No verified interaction was found in this dataset for the pairs checked. This does NOT prove the combination is safe.")
  }
  if (result.unverifiedPairs.length > 0) {
    lines.push("")
    lines.push(
      `I could not verify: ${result.unverifiedPairs.map((pair) => `${pair.a} + ${pair.b}`).join("; ")}. The dataset has no entry for these pairs, so I will not guess. Ask your pharmacist about them.`
    )
  }
  lines.push("")
  lines.push("This is safety information, not a prescription. Do not start, stop, or change a medicine without your doctor or pharmacist.")

  const sources: ChatSource[] = [
    { title: "Built-in interaction dataset", detail: SAFETY_SOURCE },
    ...result.findings.slice(0, 3).map((finding) => ({ title: `Interaction: ${finding.pair[0]} + ${finding.pair[1]}`, detail: finding.source })),
  ]
  return { content: lines.join("\n"), sources }
}

function buildContext(
  user: User,
  medicines: Medicine[],
  today: string,
  todayDoses: DoseItem[],
  upcoming: DoseItem[],
  weekScore: { score: number | null; taken: number; eligible: number },
  latestSafety: { result: SafetyResult; created_at: string } | null
): string {
  const lines: string[] = []
  lines.push(`Patient profile: ${user.name}; local date ${today} (${user.timezone}); language preference ${user.language === "te" ? "Telugu" : "English"}.`)
  if (medicines.length === 0) {
    lines.push("Active medicines: none recorded.")
  } else {
    lines.push("Active medicines:")
    for (const medicine of medicines) {
      lines.push(
        `- ${medicine.name}${medicine.dosage ? ` ${medicine.dosage}` : ""}; ${medicine.timings.map((slot) => SLOT_LABELS[slot]).join(", ") || "only when needed"}; ${FOOD_LABELS[medicine.food]}; from ${medicine.start_date}${medicine.end_date ? ` to ${medicine.end_date}` : ""}; ${medicine.instructions || "no extra instructions"}`
      )
    }
  }
  lines.push(
    `Today's doses: ${todayDoses.length === 0 ? "none scheduled" : todayDoses.map((dose) => `${dose.medicineName} ${dose.slot} (${statusLabel(dose.status)})`).join("; ")}.`
  )
  lines.push(
    `Next doses: ${upcoming.length === 0 ? "none in the next 7 days" : upcoming.slice(0, 4).map((dose) => `${formatDateKey(dose.date)} ${dose.slot} ${dose.medicineName}`).join("; ")}.`
  )
  lines.push(
    `7-day adherence: ${weekScore.score === null ? "not enough data" : `${weekScore.score}% (${weekScore.taken} of ${weekScore.eligible} due doses taken)`}.`
  )
  if (latestSafety) {
    const summary = latestSafety.result.findings
      .slice(0, 3)
      .map((finding) => `${finding.pair.join(" + ")}: ${finding.message} (${severityLabel(finding.severity)}; source: ${finding.source})`)
      .join(" | ")
    lines.push(`Latest safety check (${latestSafety.created_at.slice(0, 10)}): ${summary || "no verified finding"}. Unverified pairs: ${latestSafety.result.unverifiedPairs.map((pair) => `${pair.a} + ${pair.b}`).join(", ") || "none"}.`)
  } else {
    lines.push("Latest safety check: none recorded.")
  }
  const relevant = interactionsFor(medicines.map((medicine) => medicine.name))
  if (relevant.length > 0) {
    lines.push("Relevant dataset entries for the patient's medicines (verified local dataset):")
    for (const record of relevant.slice(0, 6)) {
      lines.push(`- ${displayCanonical(record.a)} + ${displayCanonical(record.b)}: ${record.summary} (${record.severity}); source: ${record.source}`)
    }
  } else {
    lines.push("Relevant dataset entries for the patient's medicines: none.")
  }
  return lines.join("\n")
}

async function askOpenAI(
  user: User,
  question: string,
  context: string,
  history: ChatMessage[],
  sources: ChatSource[]
): Promise<AssistantAnswer | null> {
  if (!process.env.OPENAI_API_KEY) return null
  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.2,
      max_tokens: 420,
      messages: [
        {
          role: "system",
          content:
            "You are Last Mile Guardian's medicine safety assistant. Give short, plain-language answers for older adults and caregivers. Rules: Never diagnose, never prescribe or change doses. For personal schedule, adherence, or interaction facts, use only the PATIENT CONTEXT. If the context does not contain the answer, say you cannot verify it and tell the user to ask a doctor or pharmacist. For interaction questions, never claim a combination is safe; only report verified dataset entries and clearly list unverified pairs. Use numbered citations like [1] that match the provided SOURCES. Keep answers under 170 words. End with a one-line reminder to confirm with a pharmacist or doctor. Do not use markdown tables.\n\nPATIENT CONTEXT:\n" +
            context +
            "\n\nSOURCES:\n" +
            sources.map((source, index) => `[${index + 1}] ${source.title}: ${source.detail}`).join("\n"),
        },
        ...history.slice(-6).map((message) => ({
          role: message.role,
          content: message.content.slice(0, 500),
        })),
        { role: "user", content: question },
      ],
    })
    const content = completion.choices[0]?.message?.content?.trim()
    if (!content) return null
    return { content, sources, mode: "openai" }
  } catch (error) {
    console.error("[assistant] OpenAI request failed:", error instanceof Error ? error.message : error)
    return null
  }
}

export async function answerQuestion(user: User, question: string): Promise<AssistantAnswer> {
  const now = nowIso()
  const today = dateInTimeZone(user.timezone)
  const nowMinutes = minutesInTimeZone(user.timezone)
  const from = addDaysKey(today, -6)
  const to = addDaysKey(today, 7)

  const medicines = await getUserMedicines(user.id, true)
  const events = await getDoseEvents(user.id, addDaysKey(today, -34), to)
  const eventsByKey = indexEvents(events)
  const todayDoses = buildDayDoses(medicines, eventsByKey, today, today, nowMinutes)
  const upcoming = buildUpcomingDoses(medicines, eventsByKey, today, nowMinutes, 7, 4)
  const weekDays = buildAdherenceDays(medicines, eventsByKey, today, nowMinutes, 7)
  const weekScore = scoreFromDays(weekDays)
  const latestRow = await queryOne<{ result_json: string; created_at: string }>(
    "SELECT result_json, created_at FROM safety_checks WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
    [user.id]
  )
  const latestSafety = latestRow
    ? { result: parseJson<SafetyResult>(latestRow.result_json, { checked: [], findings: [], verifiedPairs: 0, unverifiedPairs: [], checkedAt: latestRow.created_at, dataSource: SAFETY_SOURCE, disclaimer: "" }), created_at: latestRow.created_at }
    : null
  const history = (await loadMessages(user.id, 8)).slice(0, -0).slice(-6)
  const profileSource: ChatSource = {
    title: "Your medicine profile",
    detail: `From your saved medicines and dose records in Last Mile Guardian (read at ${now}).`,
  }
  const scheduleSource: ChatSource = {
    title: "Your schedule and adherence records",
    detail: "Calculated from your saved medicine times and marked doses.",
  }

  // Emergency intent always returns immediately.
  if (EMERGENCY_PATTERN.test(question)) {
    return {
      content:
        "This may be a medical emergency. Please call your local emergency number now (112 in India, 911 in the US, or your local service) or go to the nearest emergency department. Do not wait for an online answer.\n\nIf someone is unconscious or not breathing normally, call for emergency help and follow the dispatcher's instructions. Bring the medicine packs with you if it is safe to do so.",
      sources: [{ title: "Emergency guidance", detail: "General first-step guidance. Local emergency services provide instructions for your situation." }],
      mode: "local",
    }
  }

  const itemsFromQuestion = detectItemsInText(question)
  const mentionsMyMeds = /(my medicines|my meds|all my|current medicines|everything i take|my current)/i.test(question)

  // Interaction intent: always handled deterministically from the verified dataset.
  if (INTERACTION_PATTERN.test(question) || (itemsFromQuestion.length >= 2 && /(can i|should i|safe|okay|ok to|take)/i.test(question))) {
    const items = [...itemsFromQuestion]
    if (items.length < 3 && !mentionsMyMeds) {
      for (const companion of extractCompanionItems(question, items)) {
        if (items.length < 15) items.push(companion)
      }
    }
    if (mentionsMyMeds || (items.length === 1 && /(my medicines|my meds|with my)/i.test(question)) || (items.length === 0 && /(interact|my medicines|my meds)/i.test(question))) {
      for (const medicine of medicines) {
        const canonical = canonicalName(medicine.name)
        if (!items.includes(canonical)) items.push(canonical)
      }
    }
    if (items.length >= 2) {
      const result = checkMedicineSafety(items)
      await execute(
        "INSERT INTO safety_checks (id, user_id, medicines_json, result_json, created_at) VALUES (?, ?, ?, ?, ?)",
        [newId("chk_"), user.id, JSON.stringify(items), JSON.stringify(result), nowIso()]
      )
      await execute(
        "INSERT INTO activity_log (id, user_id, type, title, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        [newId("act_"), user.id, "safety_check", "Safety check from chat", items.join(" + ").slice(0, 180), nowIso()]
      )
      const reply = safetyReply(items.map((item) => (canonicalName(item) === item ? displayCanonical(item) : item.replace(/\b\w/g, (char) => char.toUpperCase()))), result)
      return { ...reply, mode: "local" }
    }
    return {
      content:
        "Tell me which medicines or substances you want to check. For example: \"Can I take ibuprofen with warfarin?\" If you mean your saved medicines, ask: \"Do my medicines interact with each other?\"",
      sources: [{ title: "Built-in interaction dataset", detail: SAFETY_SOURCE }],
      mode: "local",
    }
  }

  if (GREETING_PATTERN.test(question.trim()) && question.trim().split(/\s+/).length <= 4) {
    return {
      content: `Hello ${user.name.split(" ")[0]}. I can help you with today's medicine schedule, missed doses, your adherence score, or a safety check on a combination of medicines. What would you like to know?`,
      sources: [],
      mode: "local",
    }
  }

  // Which of my medicines are relevant to the question (for "what is X" type questions).
  const userMedMatch = medicines.filter((medicine) => {
    const canonical = canonicalName(medicine.name)
    return itemsFromQuestion.includes(canonical) || question.toLowerCase().includes(medicine.name.toLowerCase())
  })

  if (MISSED_PATTERN.test(question)) {
    const missed = todayDoses.filter((dose) => dose.status === "missed")
    const topic = GENERAL_TOPICS[0]
    const lines: string[] = []
    if (missed.length > 0) {
      lines.push(`You have ${missed.length} dose${missed.length === 1 ? "" : "s"} not marked as taken today:`)
      for (const dose of missed) lines.push(`- ${doseLine(dose)}`)
      lines.push("")
      lines.push("If you took it, mark it as taken on your dashboard so your record stays correct. If you did not take it, follow the guidance below and check with your pharmacist for medicines such as blood thinners, insulin, or heart medicines.")
    } else {
      lines.push(`Nothing is currently marked as missed today (${formatDateKey(today)}).`)
    }
    lines.push("")
    lines.push(topic.text)
    lines.push("")
    lines.push("This is general guidance, not a diagnosis. Confirm with your doctor or pharmacist.")
    return {
      content: lines.join("\n"),
      sources: [profileSource, { title: topic.title, detail: topic.source }],
      mode: "local",
    }
  }

  if (ADHERENCE_PATTERN.test(question)) {
    const parts: string[] = []
    if (weekScore.score === null) {
      parts.push("You have no due doses recorded in the last 7 days yet, so I cannot calculate an adherence score. Add a medicine on the Medicines page to start tracking.")
    } else {
      parts.push(`Your 7-day adherence is ${weekScore.score}%: you marked ${weekScore.taken} of ${weekScore.eligible} due doses as taken.`)
      const missedDays = weekDays.filter((day) => day.missed > 0)
      if (missedDays.length > 0) {
        parts.push(`Days with missed doses: ${missedDays.map((day) => `${formatDateKey(day.date, { year: undefined })} (${day.missed})`).join(", ")}.`)
      } else {
        parts.push("No missed doses in the last 7 days. Keep marking each dose as you take it.")
      }
    }
    parts.push("")
    parts.push("This is calculated only from doses you mark as taken in the app. It is not a medical assessment.")
    return {
      content: parts.join("\n"),
      sources: [scheduleSource],
      mode: "local",
    }
  }

  if (MED_LIST_PATTERN.test(question) && !/(interact|safe)/i.test(question)) {
    if (medicines.length === 0) {
      return {
        content:
          "You have no active medicines saved yet. Go to Medicines to add one, or upload a prescription on the Prescription page.",
        sources: [profileSource],
        mode: "local",
      }
    }
    const lines = [`You have ${medicines.length} active medicine${medicines.length === 1 ? "" : "s"}:`]
    for (const medicine of medicines) {
      lines.push(
        `- ${medicine.name}${medicine.dosage ? ` ${medicine.dosage}` : ""}: ${medicine.timings.map((slot) => SLOT_LABELS[slot]).join(", ") || "only when needed"}, ${FOOD_LABELS[medicine.food].toLowerCase()}${medicine.instructions ? `. ${medicine.instructions}` : ""}`
      )
    }
    lines.push("", "Open the Medicines page to edit any details.")
    return { content: lines.join("\n"), sources: [profileSource], mode: "local" }
  }

  if (SCHEDULE_PATTERN.test(question) || (userMedMatch.length > 0 && /(when|what time|how many|dose|dosage|take)/i.test(question))) {
    const lines: string[] = []
    if (userMedMatch.length > 0 && itemsFromQuestion.length > 0 && !/(today|schedule|next|upcoming)/i.test(question)) {
      for (const medicine of userMedMatch) {
        lines.push(
          `Your saved plan for ${medicine.name}${medicine.dosage ? ` ${medicine.dosage}` : ""}: ${medicine.timings.map((slot) => `${SLOT_LABELS[slot]} (${slotTimeText(slot)})`).join(", ") || "only when needed"}; ${FOOD_LABELS[medicine.food].toLowerCase()}.${medicine.instructions ? ` Instructions: ${medicine.instructions}` : ""}`
        )
      }
      lines.push("", "I can only repeat the plan saved in Last Mile Guardian. I cannot tell you whether your dose is right for you. Check your prescription label or ask your doctor or pharmacist.")
      return { content: lines.join("\n"), sources: [profileSource], mode: "local" }
    }
    if (todayDoses.length === 0) {
      lines.push(`No doses are scheduled for today (${formatDateKey(today)}).`)
      if (medicines.length === 0) lines.push("You have no active medicines saved. Add a medicine on the Medicines page or upload a prescription.")
      else lines.push("This can happen if a medicine is set to only-when-needed, has not started yet, or has finished.")
    } else {
      lines.push(`Today's schedule (${formatDateKey(today)}):`)
      for (const dose of todayDoses) lines.push(`- ${doseLine(dose)} — ${statusLabel(dose.status)}`)
      lines.push("")
      lines.push(`Progress: ${todayDoses.filter((dose) => dose.status === "taken").length} of ${todayDoses.length} doses marked as taken.`)
    }
    if (upcoming.length > 0) {
      lines.push("", "Next doses:")
      for (const dose of upcoming.slice(0, 3)) {
        const weekday = new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "UTC" }).format(new Date(`${dose.date}T12:00:00Z`))
        lines.push(`- ${weekday}, ${formatDateKey(dose.date)}: ${doseLine(dose)}`)
      }
    }
    return { content: lines.join("\n"), sources: [scheduleSource, profileSource], mode: "local" }
  }

  if (CAREGIVER_PATTERN.test(question)) {
    const alertCount = await queryOne<{ count: number | string }>(
      "SELECT COUNT(*) AS count FROM caregiver_alerts WHERE user_id = ? AND read_at IS NULL",
      [user.id]
    )
    const profile = await queryOne<{ name: string; alerts_enabled: number }>("SELECT name, alerts_enabled FROM caregiver_profiles WHERE user_id = ?", [user.id])
    return {
      content: profile?.name
        ? `Your caregiver is ${profile.name}. Caregiver alerts are ${profile.alerts_enabled ? "on" : "off"}. There are ${Number(alertCount?.count ?? 0)} recorded missed-dose alert${Number(alertCount?.count ?? 0) === 1 ? "" : "s"} waiting for review on the Caregiver page. Important: the app records alerts inside Last Mile Guardian and does not send SMS or email messages by itself.`
        : "You have not added a caregiver yet. Open the Caregiver page to save a caregiver contact and turn on missed-dose alerts. The app records missed-dose alerts for review; it does not send SMS or email messages unless a real notification service is connected.",
      sources: [{ title: "Caregiver settings", detail: "Saved caregiver profile and missed-dose alert records in Last Mile Guardian." }],
      mode: "local",
    }
  }

  if (PRESCRIPTION_PATTERN.test(question)) {
    return {
      content:
        "Open the Prescription page to upload a photo of your prescription. The app reads the text with on-device OCR, then shows suggested medicine details for you to check and edit. OCR can make mistakes, so nothing is saved until you confirm it. PDF files can be uploaded and stored, but OCR currently works only on images.",
      sources: [{ title: "Prescription workflow", detail: "Last Mile Guardian OCR runs in your browser, then you confirm or edit before saving." }],
      mode: "local",
    }
  }

  const topic = GENERAL_TOPICS.find((entry) => entry.pattern.test(question))
  if (topic) {
    const extra = userMedMatch.length > 0 ? `\n\nIn your saved plan: ${userMedMatch.map((medicine) => `${medicine.name}${medicine.dosage ? ` ${medicine.dosage}` : ""} — ${medicine.timings.map((slot) => SLOT_LABELS[slot]).join(", ") || "only when needed"}`).join("; ")}. Check your own label for the exact instructions.` : ""
    return {
      content: `${topic.text}${extra}\n\nThis is general education, not a diagnosis. Confirm with your doctor or pharmacist.`,
      sources: [{ title: topic.title, detail: topic.source }, ...(extra ? [profileSource] : [])],
      mode: "local",
    }
  }

  // General questions: use OpenAI when configured (with patient context and sources).
  const context = buildContext(user, medicines, today, todayDoses, upcoming, weekScore, latestSafety)
  const generalSources: ChatSource[] = [profileSource, scheduleSource]
  const openaiAnswer = await askOpenAI(user, question, context, history, generalSources)
  if (openaiAnswer) return openaiAnswer

  // Local fallback: no LLM configured or the LLM call failed. Never guess about general medical facts.
  const hasKey = Boolean(process.env.OPENAI_API_KEY)
  const lines: string[] = []
  lines.push(
    hasKey
      ? "The AI service could not be reached, so I am answering from your saved data only."
      : "I can answer from your saved medicine data. A general AI service is not connected on this server, so I will not guess about diagnosis, side effects, or medicines that are not in my safety dataset."
  )
  lines.push("")
  if (todayDoses.length > 0) {
    const taken = todayDoses.filter((dose) => dose.status === "taken").length
    lines.push(`Today (${formatDateKey(today)}): ${taken} of ${todayDoses.length} doses marked as taken.`)
    for (const dose of todayDoses.slice(0, 4)) lines.push(`- ${doseLine(dose)} — ${statusLabel(dose.status)}`)
  } else {
    lines.push("You have no doses scheduled for today.")
  }
  lines.push("")
  lines.push("You can ask me: \"What is my schedule today?\", \"How is my adherence?\", \"I missed a dose, what should I do?\", or \"Can I take ibuprofen with warfarin?\"")
  return {
    content: lines.join("\n"),
    sources: [scheduleSource, profileSource],
    mode: "local",
  }
}

function addDaysKey(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function slotTimeText(slot: Medicine["timings"][number]): string {
  switch (slot) {
    case "morning":
      return "08:00"
    case "afternoon":
      return "13:00"
    case "evening":
      return "18:00"
    default:
      return "21:00"
  }
}

export async function saveChatTurn(
  userId: string,
  question: string,
  answer: AssistantAnswer
): Promise<{ userMessage: ChatMessage; assistantMessage: ChatMessage }> {
  const userMessage: ChatMessage = {
    id: newId("msg_"),
    role: "user",
    content: question,
    sources: [],
    createdAt: nowIso(),
  }
  const assistantMessage: ChatMessage = {
    id: newId("msg_"),
    role: "assistant",
    content: answer.content,
    sources: answer.sources,
    createdAt: nowIso(),
  }
  // Keep user and assistant timestamps distinct so ordering is stable.
  assistantMessage.createdAt = new Date(Date.now() + 1).toISOString()
  await execute(
    "INSERT INTO chat_messages (id, user_id, role, content, sources_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [userMessage.id, userId, "user", userMessage.content, "[]", userMessage.createdAt]
  )
  await execute(
    "INSERT INTO chat_messages (id, user_id, role, content, sources_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [assistantMessage.id, userId, "assistant", answer.content, JSON.stringify(answer.sources), assistantMessage.createdAt]
  )
  return { userMessage, assistantMessage }
}

