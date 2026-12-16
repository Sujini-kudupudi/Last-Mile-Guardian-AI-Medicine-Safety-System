import { INTERACTIONS, SAFETY_DISCLAIMER, SAFETY_SOURCE, canonicalName } from "@/lib/safety-data"
import type { SafetyFinding, SafetyResult, Severity } from "@/lib/types"

const LEVEL_BY_SEVERITY: Record<Severity, SafetyFinding["level"]> = {
  contraindicated: "danger",
  major: "danger",
  moderate: "warning",
  minor: "info",
  unknown: "unknown",
}

const SEVERITY_RANK: Record<Severity, number> = {
  contraindicated: 5,
  major: 4,
  moderate: 3,
  minor: 2,
  unknown: 1,
}

/** Check a list of medicine names using only the curated local dataset. */
export function checkMedicineSafety(input: string[]): SafetyResult {
  const checkedAt = new Date().toISOString()
  const cleaned = input.map((item) => item.trim()).filter(Boolean)
  const canonical = cleaned.map((item) => canonicalName(item))
  const findings: SafetyFinding[] = []
  let verifiedPairs = 0
  const unverifiedPairs: Array<{ a: string; b: string }> = []

  // Duplicate ingredient check (e.g. "Paracetamol" and "Dolo 650")
  const seen = new Map<string, string[]>()
  cleaned.forEach((name, index) => {
    const key = canonical[index]
    seen.set(key, [...(seen.get(key) ?? []), name])
  })
  for (const [key, names] of seen.entries()) {
    if (names.length > 1) {
      verifiedPairs += 1
      findings.push({
        pair: [names[0], names[1]],
        level: "danger",
        severity: "major",
        message: `Possible duplicate ingredient: both "${names[0]}" and "${names[1]}" map to ${key}.`,
        explanation:
          "Taking two products with the same active ingredient can cause an accidental overdose, even if the brand names are different.",
        nextStep:
          "Check the ingredient list on both packs. Do not take both unless your doctor or pharmacist confirms it is safe.",
        source: "US FDA acetaminophen/paracetamol label (do not use with other products containing the same active ingredient).",
      })
    }
  }

  for (let i = 0; i < cleaned.length; i++) {
    for (let j = i + 1; j < cleaned.length; j++) {
      const a = canonical[i]
      const b = canonical[j]
      if (a === b) continue // handled by the duplicate check
      const records = INTERACTIONS.filter(
        (record) =>
          (record.a === a && record.b === b) || (record.a === b && record.b === a)
      )
      if (records.length === 0) {
        if (!unverifiedPairs.some((pair) => pair.a === a && pair.b === b)) {
          unverifiedPairs.push({ a, b })
        }
        continue
      }
      for (const record of records) {
        verifiedPairs += 1
        findings.push({
          pair: [cleaned[i], cleaned[j]],
          level: LEVEL_BY_SEVERITY[record.severity],
          severity: record.severity,
          message: record.summary,
          explanation: record.explanation,
          nextStep: record.nextStep,
          source: record.source,
        })
      }
    }
  }

  findings.sort((x, y) => SEVERITY_RANK[y.severity] - SEVERITY_RANK[x.severity])

  return {
    checked: cleaned,
    findings,
    verifiedPairs,
    unverifiedPairs,
    checkedAt,
    dataSource: SAFETY_SOURCE,
    disclaimer: SAFETY_DISCLAIMER,
  }
}

/** All dataset entries that mention the given medicine names. */
export function interactionsFor(names: string[]) {
  const canonicals = new Set(names.map(canonicalName))
  return INTERACTIONS.filter((record) => canonicals.has(record.a) || canonicals.has(record.b))
}

export function severityLabel(severity: Severity): string {
  switch (severity) {
    case "contraindicated":
      return "Do not combine"
    case "major":
      return "Major risk"
    case "moderate":
      return "Moderate risk"
    case "minor":
      return "Minor risk"
    default:
      return "Not verified"
  }
}
