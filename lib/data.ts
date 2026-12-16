import "server-only"
import { execute, newId, nowIso, parseJson, query, queryOne } from "@/lib/db"
import { addDays, dateInTimeZone, minutesInTimeZone } from "@/lib/date"
import {
  buildAdherenceDays,
  buildDayDoses,
  buildUpcomingDoses,
  hydrateMedicine,
  indexEvents,
  scoreFromDays,
  type MedicineRow,
} from "@/lib/schedule"
import type {
  ActivityItem,
  AdherenceDay,
  CaregiverAlert,
  CaregiverProfile,
  DashboardData,
  DoseEvent,
  DoseItem,
  Medicine,
  MedicineInput,
  SafetyResult,
  User,
} from "@/lib/types"

export async function createMedicine(userId: string, input: MedicineInput): Promise<Medicine> {
  const id = newId("med_")
  const now = nowIso()
  await execute(
    `INSERT INTO medicines (id, user_id, name, dosage, frequency, timings, food, instructions, start_date, end_date, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      input.name,
      input.dosage ?? "",
      input.frequency,
      JSON.stringify(input.timings),
      input.food,
      input.instructions ?? "",
      input.startDate,
      input.endDate || null,
      input.active === false ? 0 : 1,
      now,
      now,
    ]
  )
  const row = await queryOne<MedicineRow>("SELECT * FROM medicines WHERE id = ? AND user_id = ?", [id, userId])
  if (!row) throw new Error("Medicine was not saved")
  return hydrateMedicine(row)
}

export async function getUserMedicines(userId: string, activeOnly = false): Promise<Medicine[]> {
  const rows = await query<MedicineRow>(
    `SELECT * FROM medicines WHERE user_id = ?${activeOnly ? " AND active = 1" : ""} ORDER BY created_at DESC`,
    [userId]
  )
  return rows.map(hydrateMedicine)
}

export async function getDoseEvents(userId: string, fromDate: string, toDate: string): Promise<DoseEvent[]> {
  return query<DoseEvent>(
    "SELECT * FROM dose_events WHERE user_id = ? AND scheduled_date >= ? AND scheduled_date <= ? ORDER BY taken_at DESC",
    [userId, fromDate, toDate]
  )
}

export async function logActivity(
  userId: string,
  type: string,
  title: string,
  detail = ""
): Promise<void> {
  await execute(
    "INSERT INTO activity_log (id, user_id, type, title, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [newId("act_"), userId, type, title, detail, nowIso()]
  )
}

export async function getTodayDoses(user: User): Promise<{
  today: string
  nowMinutes: number
  doses: DoseItem[]
  medicines: Medicine[]
}> {
  const today = dateInTimeZone(user.timezone)
  const nowMinutes = minutesInTimeZone(user.timezone)
  const medicines = await getUserMedicines(user.id, true)
  const events = await getDoseEvents(user.id, addDays(today, -1), addDays(today, 7))
  const doses = buildDayDoses(medicines, indexEvents(events), today, today, nowMinutes)
  return { today, nowMinutes, doses, medicines }
}

/** Create caregiver alerts for missed doses in the last 7 days. These are records, not sent messages. */
export async function syncCaregiverAlerts(user: User): Promise<number> {
  if (!user.notify_caregiver) return 0
  const profile = await queryOne<CaregiverProfile>(
    "SELECT * FROM caregiver_profiles WHERE user_id = ?",
    [user.id]
  )
  if (!profile || !profile.alerts_enabled || !profile.name) return 0

  const today = dateInTimeZone(user.timezone)
  const nowMinutes = minutesInTimeZone(user.timezone)
  const from = addDays(today, -6)
  const medicines = await getUserMedicines(user.id, true)
  const events = indexEvents(await getDoseEvents(user.id, from, today))

  let created = 0
  for (let offset = 6; offset >= 0; offset--) {
    const dateKey = addDays(today, -offset)
    const doses = buildDayDoses(medicines, events, dateKey, today, nowMinutes)
    for (const dose of doses) {
      if (dose.status !== "missed") continue
      const message = `${dose.medicineName}${dose.dosage ? ` (${dose.dosage})` : ""} was not marked as taken for the ${dose.slot} dose on ${dateKey}.`
      const changed = await execute(
        `INSERT INTO caregiver_alerts (id, user_id, medicine_id, medicine_name, scheduled_date, slot, message, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (medicine_id, scheduled_date, slot) DO NOTHING`,
        [newId("cal_"), user.id, dose.medicineId, dose.medicineName, dose.date, dose.slot, message, nowIso()]
      )
      created += changed
    }
  }
  return created
}

export async function getDashboardData(user: User): Promise<DashboardData> {
  const today = dateInTimeZone(user.timezone)
  const nowMinutes = minutesInTimeZone(user.timezone)
  const medicines = await getUserMedicines(user.id, true)
  const events = await getDoseEvents(user.id, addDays(today, -34), addDays(today, 8))
  const eventsByKey = indexEvents(events)

  const todayDoses = buildDayDoses(medicines, eventsByKey, today, today, nowMinutes)
  const counts = {
    taken: todayDoses.filter((dose) => dose.status === "taken").length,
    upcoming: todayDoses.filter((dose) => dose.status === "upcoming").length,
    missed: todayDoses.filter((dose) => dose.status === "missed").length,
    total: todayDoses.length,
  }
  const weekDays = buildAdherenceDays(medicines, eventsByKey, today, nowMinutes, 7)
  const weekScore = scoreFromDays(weekDays)
  const upcomingDoses = buildUpcomingDoses(medicines, eventsByKey, today, nowMinutes, 7, 8)

  const latestRow = await queryOne<{ result_json: string; created_at: string }>(
    "SELECT result_json, created_at FROM safety_checks WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
    [user.id]
  )
  let latestSafety: DashboardData["latestSafety"] = null
  if (latestRow) {
    const parsed = parseJson<SafetyResult | null>(latestRow.result_json, null)
    if (parsed?.checked) latestSafety = { result: parsed, created_at: latestRow.created_at }
  }

  const safetyAlerts: DashboardData["safetyAlerts"] = []
  if (counts.missed > 0) {
    safetyAlerts.push({
      level: "warning",
      title: `${counts.missed} missed dose${counts.missed === 1 ? "" : "s"} today`,
      detail: "Mark it as taken if you took it, or contact your caregiver. Do not double the next dose.",
    })
  }
  if (latestSafety) {
    for (const finding of latestSafety.result.findings) {
      if (finding.level === "danger" || finding.level === "warning") {
        safetyAlerts.push({
          level: finding.level,
          title: `${finding.pair[0]} + ${finding.pair[1]}: ${finding.message}`,
          detail: finding.nextStep,
        })
      }
    }
  }
  if (medicines.length >= 2 && !latestSafety) {
    safetyAlerts.push({
      level: "info",
      title: "You have not run a safety check yet",
      detail: `Check your ${medicines.length} current medicines for known interactions.`,
    })
  }

  const recentActivity = await query<ActivityItem>(
    "SELECT id, type, title, detail, created_at FROM activity_log WHERE user_id = ? ORDER BY created_at DESC LIMIT 8",
    [user.id]
  )
  const caregiverProfile = await queryOne<CaregiverProfile>(
    "SELECT * FROM caregiver_profiles WHERE user_id = ?",
    [user.id]
  )
  const unread = await queryOne<{ count: number | string }>(
    "SELECT COUNT(*) AS count FROM caregiver_alerts WHERE user_id = ? AND read_at IS NULL",
    [user.id]
  )

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      language: user.language,
      font_size: user.font_size,
      high_contrast: Number(user.high_contrast),
      timezone: user.timezone,
    },
    today,
    todayDoses,
    counts,
    adherence: {
      score: weekScore.score,
      taken: weekScore.taken,
      eligible: weekScore.eligible,
      days: weekDays,
    },
    upcomingDoses,
    activeMedicines: medicines.length,
    latestSafety,
    safetyAlerts,
    recentActivity,
    caregiver: {
      configured: Boolean(caregiverProfile?.name),
      alertsEnabled: Boolean(caregiverProfile?.alerts_enabled && caregiverProfile?.name),
      unreadAlerts: Number(unread?.count ?? 0),
    },
  }
}

export async function getAdherence(userId: string, tz: string, days: number): Promise<{
  today: string
  days: AdherenceDay[]
  score: number | null
  taken: number
  eligible: number
  missed: number
}> {
  const today = dateInTimeZone(tz)
  const nowMinutes = minutesInTimeZone(tz)
  const from = addDays(today, -(days - 1))
  const medicines = await getUserMedicines(userId, true)
  const events = await getDoseEvents(userId, addDays(from, -1), addDays(today, 7))
  const list = buildAdherenceDays(medicines, indexEvents(events), today, nowMinutes, days)
  const score = scoreFromDays(list)
  return {
    today,
    days: list,
    score: score.score,
    taken: score.taken,
    eligible: score.eligible,
    missed: list.reduce((sum, day) => sum + day.missed, 0),
  }
}

export async function getCaregiverAlerts(userId: string): Promise<CaregiverAlert[]> {
  return query<CaregiverAlert>(
    "SELECT * FROM caregiver_alerts WHERE user_id = ? ORDER BY scheduled_date DESC, created_at DESC LIMIT 60",
    [userId]
  )
}
