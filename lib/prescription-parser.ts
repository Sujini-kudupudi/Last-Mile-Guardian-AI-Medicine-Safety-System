import type { FoodTiming, Frequency, Slot } from "@/lib/types"

export interface ExtractedMedicine {
  name: string
  dosage: string
  frequency: Frequency
  timings: Slot[]
  food: FoodTiming
  instructions: string
}

const HEADER_WORDS = /^(patient|name|age|sex|gender|date|address|doctor|dr\.?|reg\.?|regd|clinic|hospital|prescription|diagnosis|complaint|advice|signature|sign|follow.?up|rx)\b/i
const PREFIX_WORDS = /^(tab|tablet|cap|capsule|syp|syrup|inj|injection|susp|suspension|oint|ointment|drops|gel|cream)\.?\s+/i

function titleCase(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => (word.length <= 3 && word === word.toUpperCase() ? word : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()))
    .join(" ")
}

function detectTimings(text: string): Slot[] {
  const lower = text.toLowerCase()
  // Indian prescription notation: morning-afternoon-night, e.g. 1-0-1
  const triad = lower.match(/\b([0-2](?:\.5)?)\s*-\s*([0-2](?:\.5)?)\s*-\s*([0-2](?:\.5)?)\b/)
  if (triad) {
    const slots: Slot[] = []
    if (parseFloat(triad[1]) > 0) slots.push("morning")
    if (parseFloat(triad[2]) > 0) slots.push("afternoon")
    if (parseFloat(triad[3]) > 0) slots.push("night")
    if (slots.length > 0) return slots
  }
  const slots: Slot[] = []
  if (/\b(morning|mane|before breakfast|prabhat)\b/i.test(lower)) slots.push("morning")
  if (/\b(afternoon|midday|lunch)\b/i.test(lower)) slots.push("afternoon")
  if (/\b(evening|evening dose|dinner)\b/i.test(lower)) slots.push("evening")
  if (/\b(night|bedtime|before bed|hs|raat)\b/i.test(lower)) slots.push("night")
  if (slots.length > 0) return slots
  if (/\b(od|once daily|once a day|every day|daily)\b/i.test(lower)) return ["morning"]
  if (/\b(bd|bid|twice daily|two times)\b/i.test(lower)) return ["morning", "night"]
  if (/\b(tds|tid|thrice daily|three times)\b/i.test(lower)) return ["morning", "afternoon", "night"]
  if (/\b(qid|qds|four times)\b/i.test(lower)) return ["morning", "afternoon", "evening", "night"]
  return []
}

function detectFood(text: string): FoodTiming {
  const lower = text.toLowerCase()
  if (/\b(before food|before meals?|empty stomach|ac)\b/.test(lower)) return "before"
  if (/\b(with food|with meals?)\b/.test(lower)) return "with"
  if (/\b(after food|after meals?|post food|pc)\b/.test(lower)) return "after"
  return "any"
}

function detectFrequency(text: string, timings: Slot[]): Frequency {
  const lower = text.toLowerCase()
  if (/\b(sos|as needed|when needed|prn|only if)\b/.test(lower)) return "as_needed"
  if (/\b(alternate day|alternate days|every other day|eod|alt day)\b/.test(lower)) return "alternate_days"
  if (/\b(weekly|once a week|every week|once weekly)\b/.test(lower)) return "weekly"
  if (/\b(once daily|once a day|every day|daily)\b/.test(lower)) return "daily"
  if (/\b(od|hs|bd|bid|tds|tid|qid|qds)\b/.test(lower)) return "daily"
  return timings.length > 0 ? "daily" : "as_needed"
}

/** Deterministic, conservative text parser. It suggests details for a human to check; it never saves anything. */
export function parsePrescriptionText(text: string): { medicines: ExtractedMedicine[]; confidence: number } {
  const rawLines = text
    .split(/\r?\n|;/)
    .map((line) => line.replace(/^[\s•*\-–—\d.)]+/, "").trim())
    .filter((line) => line.length >= 3)

  const medicines: ExtractedMedicine[] = []
  for (const line of rawLines) {
    if (HEADER_WORDS.test(line) || /^\d+$/.test(line)) continue
    const dosageMatch = line.match(/\b(\d+(?:\.\d+)?)\s*(mg|mcg|µg|g|ml|iu|units?|%)\b/i)
    const countMatch = line.match(/\b(\d+)\s*(tablet|tab|cap|capsule)s?\b/i)
    const hasFrequencyHint =
      /\b(od|bd|bid|tds|tid|qid|qds|hs|sos|prn|daily|twice|thrice|once|morning|afternoon|evening|night|bedtime|before food|after food|empty stomach|with food|alternate|weekly)\b/i.test(
        line
      ) || /\b[0-2](?:\.5)?\s*-\s*[0-2](?:\.5)?\s*-\s*[0-2](?:\.5)?\b/.test(line)
    if (!dosageMatch && !countMatch && !hasFrequencyHint) continue

    const cutIndex = Math.min(
      ...[dosageMatch?.index, countMatch?.index].filter((value): value is number => typeof value === "number")
    )
    let namePart = line
    if (Number.isFinite(cutIndex)) {
      namePart = line.slice(0, cutIndex)
    } else {
      const marker = line.search(
        /\b(od|bd|bid|tds|tid|qid|qds|hs|sos|prn|daily|twice|thrice|once|morning|afternoon|evening|night|bedtime|before food|after food|empty stomach|with food|take)\b/i
      )
      if (marker > 0) namePart = line.slice(0, marker)
    }
    namePart = namePart
      .replace(/\([^)]*\)/g, " ")
      .replace(/[:\-–—]+$/g, " ")
      .replace(/\b(tab|tablet|cap|capsule|syp|syrup|inj|injection)\b\.?/gi, " ")
      .replace(/\s+/g, " ")
      .trim()
    // Drop trailing strength fragments such as "500" left before the unit.
    namePart = namePart.replace(/\s+\d+(?:\.\d+)?$/, "").trim()
    if (namePart.length < 2 || namePart.split(/\s+/).length > 5 || /\d{3,}/.test(namePart)) continue

    const dosage = dosageMatch
      ? `${dosageMatch[1]} ${dosageMatch[2].toLowerCase().replace(/^microg$/, "mcg")}`
      : countMatch
        ? `${countMatch[1]} ${countMatch[2].toLowerCase().startsWith("cap") ? (countMatch[1] === "1" ? "capsule" : "capsules") : countMatch[1] === "1" ? "tablet" : "tablets"}`
        : ""
    const timings = detectTimings(line)
    const food = detectFood(line)
    const frequency = detectFrequency(line, timings)
    const normalized: ExtractedMedicine = {
      name: titleCase(namePart.replace(PREFIX_WORDS, "")),
      dosage,
      frequency,
      timings: frequency === "as_needed" && timings.length === 0 ? [] : timings,
      food,
      instructions: line.slice(0, 500),
    }
    if (!medicines.some((item) => item.name.toLowerCase() === normalized.name.toLowerCase())) {
      medicines.push(normalized)
    }
    if (medicines.length >= 20) break
  }

  const first = medicines[0]
  let confidence = medicines.length === 0 ? 0 : 45
  if (medicines.length >= 2) confidence += 5
  if (first?.dosage) confidence += 12
  if (first && first.timings.length > 0) confidence += 12
  if (first && first.food !== "any") confidence += 8
  return { medicines, confidence: Math.min(confidence, 82) }
}
