import {
  MISSED_GRACE_MINUTES,
  addDays,
  diffDays,
  slotMinutes,
  weekdayOf,
} from "@/lib/date"
import {
  FOOD_LABELS,
  SLOT_LABELS,
  SLOT_TIMES,
  type AdherenceDay,
  type DoseEvent,
  type DoseItem,
  type DoseStatus,
  type Frequency,
  type Medicine,
  type Slot,
} from "@/lib/types"
import { parseJson } from "@/lib/db"

export interface MedicineRow extends Omit<Medicine, "timings"> {
  timings: string
}

export function hydrateMedicine(row: MedicineRow): Medicine {
  const timings = parseJson<Slot[]>(row.timings, [])
  return {
    ...row,
    active: Number(row.active),
    timings: timings.filter((slot) => ["morning", "afternoon", "evening", "night"].includes(slot)),
  }
}

export function isScheduledOn(medicine: Medicine, dateKey: string): boolean {
  if (!medicine.active) return false
  if (medicine.frequency === "as_needed") return false
  if (dateKey < medicine.start_date) return false
  if (medicine.end_date && dateKey > medicine.end_date) return false
  const offset = diffDays(medicine.start_date, dateKey)
  switch (medicine.frequency) {
    case "daily":
      return true
    case "alternate_days":
      return offset % 2 === 0
    case "weekly":
      return offset % 7 === 0
    default:
      return false
  }
}

export function eventKey(medicineId: string, date: string, slot: Slot | string): string {
  return `${medicineId}|${date}|${slot}`
}

export function indexEvents(events: DoseEvent[]): Map<string, DoseEvent> {
  const map = new Map<string, DoseEvent>()
  for (const event of events) {
    map.set(eventKey(event.medicine_id, event.scheduled_date, event.slot), event)
  }
  return map
}

export function computeDoseStatus(
  dateKey: string,
  slot: Slot,
  today: string,
  nowMinutes: number,
  taken: boolean
): DoseStatus {
  if (taken) return "taken"
  if (dateKey < today) return "missed"
  if (dateKey > today) return "upcoming"
  return nowMinutes > slotMinutes(slot) + MISSED_GRACE_MINUTES ? "missed" : "upcoming"
}

export function buildDayDoses(
  medicines: Medicine[],
  eventsByKey: Map<string, DoseEvent>,
  dateKey: string,
  today: string,
  nowMinutes: number
): DoseItem[] {
  const doses: DoseItem[] = []
  for (const medicine of medicines) {
    if (!isScheduledOn(medicine, dateKey)) continue
    for (const slot of medicine.timings) {
      const event = eventsByKey.get(eventKey(medicine.id, dateKey, slot))
      doses.push({
        key: `${medicine.id}|${dateKey}|${slot}`,
        medicineId: medicine.id,
        medicineName: medicine.name,
        dosage: medicine.dosage,
        food: medicine.food,
        instructions: medicine.instructions,
        slot,
        date: dateKey,
        time: SLOT_TIMES[slot],
        status: computeDoseStatus(dateKey, slot, today, nowMinutes, Boolean(event)),
        takenAt: event?.taken_at ?? null,
      })
    }
  }
  const slotOrder: Record<Slot, number> = { morning: 0, afternoon: 1, evening: 2, night: 3 }
  return doses.sort(
    (a, b) => slotOrder[a.slot] - slotOrder[b.slot] || a.medicineName.localeCompare(b.medicineName)
  )
}

export function buildUpcomingDoses(
  medicines: Medicine[],
  eventsByKey: Map<string, DoseEvent>,
  today: string,
  nowMinutes: number,
  days = 7,
  limit = 8
): DoseItem[] {
  const upcoming: DoseItem[] = []
  for (let offset = 0; offset <= days && upcoming.length < limit; offset++) {
    const dateKey = addDays(today, offset)
    const dayDoses = buildDayDoses(medicines, eventsByKey, dateKey, today, nowMinutes)
    for (const dose of dayDoses) {
      if (dose.status === "upcoming") upcoming.push(dose)
      if (upcoming.length >= limit) break
    }
  }
  return upcoming
}

export function buildAdherenceDays(
  medicines: Medicine[],
  eventsByKey: Map<string, DoseEvent>,
  today: string,
  nowMinutes: number,
  numberOfDays: number
): AdherenceDay[] {
  const days: AdherenceDay[] = []
  for (let offset = numberOfDays - 1; offset >= 0; offset--) {
    const dateKey = addDays(today, -offset)
    const doses = buildDayDoses(medicines, eventsByKey, dateKey, today, nowMinutes)
    const taken = doses.filter((dose) => dose.status === "taken").length
    const missed = doses.filter((dose) => dose.status === "missed").length
    const upcoming = doses.filter((dose) => dose.status === "upcoming").length
    const eligible = taken + missed
    days.push({
      date: dateKey,
      taken,
      missed,
      upcoming,
      eligible,
      total: doses.length,
      percentage: eligible > 0 ? Math.round((taken / eligible) * 100) : null,
    })
  }
  return days
}

export function scoreFromDays(days: AdherenceDay[]): {
  score: number | null
  taken: number
  eligible: number
} {
  const taken = days.reduce((sum, day) => sum + day.taken, 0)
  const eligible = days.reduce((sum, day) => sum + day.eligible, 0)
  return { score: eligible > 0 ? Math.round((taken / eligible) * 100) : null, taken, eligible }
}

export function medicineScheduleText(medicine: Medicine): string {
  const times = medicine.timings.map((slot) => SLOT_LABELS[slot]).join(", ")
  const parts = [
    `${medicine.dosage ? `${medicine.dosage}, ` : ""}${times || "as needed"}`,
    FOOD_LABELS[medicine.food].toLowerCase(),
  ]
  return parts.join(", ")
}

export function frequencyLabel(frequency: Frequency): string {
  switch (frequency) {
    case "daily":
      return "Every day"
    case "alternate_days":
      return "Every other day"
    case "weekly":
      return "Once a week"
    default:
      return "Only when needed"
  }
}

export function isScheduledDateValidForEdit(dateKey: string, today: string): boolean {
  const diff = diffDays(today, dateKey)
  return diff >= -60 && diff <= 90
}

export function weeklyScore(medicines: Medicine[], events: DoseEvent[], today: string, nowMinutes: number) {
  const days = buildAdherenceDays(medicines, indexEvents(events), today, nowMinutes, 7)
  return { days, ...scoreFromDays(days) }
}

export function dayLabel(dateKey: string): string {
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "UTC" }).format(
    new Date(`${dateKey}T12:00:00Z`)
  )
}

export function startOfWeekKey(dateKey: string): string {
  // Monday-based week
  const weekday = weekdayOf(dateKey)
  const offset = weekday === 0 ? -6 : 1 - weekday
  return addDays(dateKey, offset)
}
