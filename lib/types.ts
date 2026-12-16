export type Slot = "morning" | "afternoon" | "evening" | "night"
export type Frequency = "daily" | "alternate_days" | "weekly" | "as_needed"
export type FoodTiming = "before" | "after" | "with" | "any"
export type DoseStatus = "taken" | "missed" | "upcoming"
export type Severity = "contraindicated" | "major" | "moderate" | "minor" | "unknown"

export const SLOTS: Slot[] = ["morning", "afternoon", "evening", "night"]
export const SLOT_TIMES: Record<Slot, string> = {
  morning: "08:00",
  afternoon: "13:00",
  evening: "18:00",
  night: "21:00",
}
export const SLOT_LABELS: Record<Slot, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "Night",
}
export const FREQUENCY_LABELS: Record<Frequency, string> = {
  daily: "Every day",
  alternate_days: "Every other day",
  weekly: "Once a week",
  as_needed: "Only when needed",
}
export const FOOD_LABELS: Record<FoodTiming, string> = {
  before: "Before food",
  after: "After food",
  with: "With food",
  any: "With or without food",
}

export interface User {
  id: string
  name: string
  email: string
  phone: string
  timezone: string
  language: "en" | "te"
  font_size: "normal" | "large" | "xlarge"
  high_contrast: number
  voice_rate: number
  notify_dose: number
  notify_caregiver: number
  created_at: string
}

export interface Medicine {
  id: string
  user_id: string
  name: string
  dosage: string
  frequency: Frequency
  timings: Slot[]
  food: FoodTiming
  instructions: string
  start_date: string
  end_date: string | null
  active: number
  created_at: string
  updated_at: string
}

export interface MedicineInput {
  name: string
  dosage: string
  frequency: Frequency
  timings: Slot[]
  food: FoodTiming
  instructions?: string
  startDate: string
  endDate?: string | null
  active?: boolean
}

export interface DoseEvent {
  id: string
  user_id: string
  medicine_id: string
  scheduled_date: string
  slot: Slot
  taken_at: string
  note: string | null
}

export interface DoseItem {
  key: string
  medicineId: string
  medicineName: string
  dosage: string
  food: FoodTiming
  instructions: string
  slot: Slot
  date: string
  time: string
  status: DoseStatus
  takenAt: string | null
}

export interface AdherenceDay {
  date: string
  taken: number
  missed: number
  upcoming: number
  eligible: number
  total: number
  percentage: number | null
}

export interface SafetyInteraction {
  a: string
  b: string
  severity: Severity
  summary: string
  explanation: string
  nextStep: string
}

export interface SafetyFinding {
  pair: [string, string]
  level: "danger" | "warning" | "info" | "unknown"
  severity: Severity
  message: string
  explanation: string
  nextStep: string
  source: string
}

export interface SafetyResult {
  checked: string[]
  findings: SafetyFinding[]
  verifiedPairs: number
  unverifiedPairs: Array<{ a: string; b: string }>
  checkedAt: string
  dataSource: string
  disclaimer: string
}

export interface ChatSource {
  title: string
  detail: string
}

export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  sources: ChatSource[]
  createdAt: string
}

export interface CaregiverProfile {
  user_id: string
  name: string
  relation: string
  phone: string
  email: string
  alerts_enabled: number
  updated_at: string
}

export interface CaregiverAlert {
  id: string
  user_id: string
  medicine_id: string
  medicine_name: string
  scheduled_date: string
  slot: Slot
  message: string
  created_at: string
  read_at: string | null
}

export interface ActivityItem {
  id: string
  type: string
  title: string
  detail: string
  created_at: string
}

export interface PrescriptionRecord {
  id: string
  user_id: string
  file_name: string
  file_type: string
  extracted_text: string
  medicines_json: string
  confidence: number
  status: "confirmed"
  created_at: string
}

export interface DashboardData {
  user: Pick<User, "id" | "name" | "email" | "language" | "font_size" | "high_contrast" | "timezone">
  today: string
  todayDoses: DoseItem[]
  counts: { taken: number; upcoming: number; missed: number; total: number }
  adherence: { score: number | null; taken: number; eligible: number; days: AdherenceDay[] }
  upcomingDoses: DoseItem[]
  activeMedicines: number
  latestSafety: { result: SafetyResult; created_at: string } | null
  safetyAlerts: Array<{ level: "danger" | "warning" | "info"; title: string; detail: string }>
  recentActivity: ActivityItem[]
  caregiver: { configured: boolean; alertsEnabled: boolean; unreadAlerts: number }
}
