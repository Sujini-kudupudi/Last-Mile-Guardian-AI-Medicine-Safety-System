'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CalendarCheck2,
  CheckCircle2,
  CircleAlert,
  Clock3,
  HeartHandshake,
  Info,
  Loader2,
  Pill,
  Plus,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { DoseRow, markDoseTaken, undoDoseTaken } from '@/components/dose-row'
import { VoiceReader } from '@/components/voice-reader'
import { apiFetch } from '@/lib/client'
import { relativeTime } from '@/lib/date'
import { englishMedicineText, teluguMedicineText } from '@/lib/voice-text'
import { cn } from '@/lib/utils'
import type { DashboardData, DoseItem, Medicine } from '@/lib/types'
import { SLOT_TIMES } from '@/lib/types'

function scoreTone(score: number | null) {
  if (score === null) return { ring: '#94a3b8', text: 'text-muted-foreground', label: 'No data yet', bg: 'bg-slate-100' }
  if (score >= 85) return { ring: '#13a89e', text: 'text-teal-dark', label: 'On track', bg: 'bg-teal-soft' }
  if (score >= 60) return { ring: '#d97706', text: 'text-amber-700', label: 'Needs attention', bg: 'bg-amber-50' }
  return { ring: '#dc2626', text: 'text-red-700', label: 'Needs support', bg: 'bg-red-50' }
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyKey, setBusyKey] = useState<string | null>(null)

  const load = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true)
    setError(null)
    try {
      const [dashboard, meds] = await Promise.all([
        apiFetch<DashboardData>('/api/dashboard'),
        apiFetch<{ medicines: Medicine[] }>('/api/medicines'),
      ])
      setData(dashboard)
      setMedicines(meds.medicines.filter((medicine) => medicine.active && medicine.frequency !== 'as_needed'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(true)
  }, [load])

  const handleMark = async (dose: DoseItem) => {
    setBusyKey(dose.key)
    try {
      await markDoseTaken(dose)
      toast.success(`${dose.medicineName} marked as taken`)
      await load()
    } finally {
      setBusyKey(null)
    }
  }

  const handleUndo = async (dose: DoseItem) => {
    setBusyKey(dose.key)
    try {
      await undoDoseTaken(dose)
      toast.success(`${dose.medicineName} unmarked`)
      await load()
    } finally {
      setBusyKey(null)
    }
  }

  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }, [])

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <div className="h-28 animate-pulse rounded-2xl bg-white/70" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.55fr_1fr]">
          <div className="h-96 animate-pulse rounded-2xl bg-white/70" />
          <div className="h-96 animate-pulse rounded-2xl bg-white/70" />
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="surface-card mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-red-50 text-red-600"><XCircle className="size-7" /></span>
        <h2 className="mt-4 text-xl font-extrabold text-navy">We could not load your dashboard</h2>
        <p className="mt-2 text-muted-foreground">{error ?? 'Please try again.'}</p>
        <button onClick={() => void load(true)} className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-navy px-5 text-sm font-bold text-white">
          <RefreshCw className="size-4" /> Try again
        </button>
      </div>
    )
  }

  const { counts, adherence } = data
  const tone = scoreTone(adherence.score)
  const firstName = data.user.name.split(' ')[0]
  const formattedToday = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${data.today}T12:00:00Z`)
  )
  const progress = counts.total > 0 ? Math.round((counts.taken / counts.total) * 100) : 0
  const circumference = 2 * Math.PI * 42
  const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-white p-5 shadow-[0_18px_45px_-36px_rgba(16,36,58,0.5)] sm:p-7">
        <div className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-teal/10 blur-2xl" aria-hidden="true" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-bold tracking-[0.12em] text-teal-dark uppercase">{formattedToday}</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-navy sm:text-[1.9rem]">
              {greeting}, {firstName}.
            </h2>
            <p className="mt-2 max-w-2xl text-[0.98rem] leading-relaxed text-muted-foreground">
              {counts.total === 0
                ? 'You have no doses scheduled for today. Add a medicine or upload a prescription to build your plan.'
                : counts.missed > 0
                  ? `You have marked ${counts.taken} of ${counts.total} doses today. ${counts.missed} dose${counts.missed === 1 ? '' : 's'} passed without a mark — check the list below.`
                  : counts.upcoming === 0
                    ? `All ${counts.total} doses for today are marked as taken. Well done.`
                    : `You have marked ${counts.taken} of ${counts.total} doses today. ${counts.upcoming} still to come.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/medicines?new=1" className="inline-flex h-11 items-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white transition-colors hover:bg-navy/90">
              <Plus className="size-4" /> Add medicine
            </Link>
            <Link href="/dashboard/prescriptions" className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold text-navy transition-colors hover:bg-teal-soft">
              <ScanLine className="size-4" /> Upload prescription
            </Link>
            <Link href="/dashboard/safety" className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold text-navy transition-colors hover:bg-teal-soft">
              <ShieldCheck className="size-4" /> Check safety
            </Link>
            <Link href="/dashboard/assistant" className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold text-navy transition-colors hover:bg-teal-soft">
              <Bot className="size-4" /> Ask assistant
            </Link>
          </div>
        </div>
      </section>

      {/* Stat cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Today's summary">
        <div className="surface-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted-foreground">Today&apos;s progress</span>
            <span className="flex size-9 items-center justify-center rounded-xl bg-teal-soft text-teal-dark"><CheckCircle2 className="size-4.5" /></span>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-navy">{counts.taken}<span className="text-lg font-bold text-muted-foreground"> / {counts.total}</span></p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Today's dose completion">
            <div className="h-full rounded-full bg-teal transition-[width] duration-500" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-xs font-medium text-muted-foreground">{counts.total === 0 ? 'No doses scheduled today' : `${progress}% of today's doses marked as taken`}</p>
        </div>
        <div className="surface-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted-foreground">Adherence score (7 days)</span>
            <span className="flex size-9 items-center justify-center rounded-xl bg-teal-soft text-teal-dark"><TrendingUp className="size-4.5" /></span>
          </div>
          <p className={cn('mt-3 font-display text-3xl font-extrabold', tone.text)}>{adherence.score === null ? '—' : `${adherence.score}%`}</p>
          <p className="mt-2 text-xs font-medium text-muted-foreground">
            {adherence.score === null ? 'Add scheduled medicines to start tracking' : `${adherence.taken} of ${adherence.eligible} due doses marked as taken`}
          </p>
        </div>
        <div className={cn('surface-card p-5', counts.missed > 0 && 'border-red-200')}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted-foreground">Missed doses today</span>
            <span className={cn('flex size-9 items-center justify-center rounded-xl', counts.missed > 0 ? 'bg-red-50 text-red-600' : 'bg-muted text-muted-foreground')}><CircleAlert className="size-4.5" /></span>
          </div>
          <p className={cn('mt-3 font-display text-3xl font-extrabold', counts.missed > 0 ? 'text-red-700' : 'text-navy')}>{counts.missed}</p>
          <p className="mt-2 text-xs font-medium text-muted-foreground">{counts.missed > 0 ? 'Mark as taken if you took it. Do not double the next dose.' : 'No missed doses recorded today'}</p>
        </div>
        <div className="surface-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted-foreground">Upcoming doses today</span>
            <span className="flex size-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Clock3 className="size-4.5" /></span>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-navy">{counts.upcoming}</p>
          <p className="mt-2 text-xs font-medium text-muted-foreground">{counts.upcoming > 0 ? 'Still to come today' : counts.total === 0 ? 'Nothing scheduled' : 'No more doses left today'}</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.55fr_1fr]">
        {/* Left column */}
        <div className="min-w-0 space-y-5">
          {/* Today's schedule */}
          <section className="surface-card p-5 sm:p-6" aria-labelledby="today-schedule-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="today-schedule-heading" className="font-display text-xl font-extrabold text-navy">Today&apos;s medicine schedule</h2>
                <p className="mt-1 text-sm text-muted-foreground">Mark each dose as you take it. A dose counts as missed one hour after its time if it is not marked.</p>
              </div>
              {medicines.length > 0 && (
                <VoiceReader
                  compact
                  defaultLanguage={data.user.language}
                  getEnglishText={() => englishMedicineText(medicines)}
                  getTeluguText={() => teluguMedicineText(medicines)}
                />
              )}
            </div>

            {data.todayDoses.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-border bg-[#f8fafc] p-8 text-center">
                <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><Pill className="size-6" /></span>
                <h3 className="mt-4 text-lg font-bold text-navy">No doses scheduled for today</h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                  Add a medicine with a time of day, or upload a prescription. Only medicines that are active and due today appear here.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <Link href="/dashboard/medicines?new=1" className="inline-flex h-11 items-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white"><Plus className="size-4" /> Add your first medicine</Link>
                  <Link href="/dashboard/prescriptions" className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold text-navy"><ScanLine className="size-4" /> Upload prescription</Link>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {(['morning', 'afternoon', 'evening', 'night'] as const).map((slot) => {
                  const slotDoses = data.todayDoses.filter((dose) => dose.slot === slot)
                  if (slotDoses.length === 0) return null
                  return (
                    <div key={slot}>
                      <div className="mb-2 flex items-center gap-2">
                        <span className="text-xs font-bold tracking-[0.1em] text-muted-foreground uppercase">{slot} · {SLOT_TIMES[slot]}</span>
                        <span className="h-px flex-1 bg-border" />
                      </div>
                      <div className="space-y-2.5">
                        {slotDoses.map((dose) => (
                          <DoseRow key={dose.key} dose={dose} busy={busyKey === dose.key} onMarkTaken={handleMark} onUndo={handleUndo} />
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Weekly adherence chart */}
          <section className="surface-card p-5 sm:p-6" aria-labelledby="weekly-adherence-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="weekly-adherence-heading" className="font-display text-xl font-extrabold text-navy">Weekly adherence</h2>
                <p className="mt-1 text-sm text-muted-foreground">Taken doses compared with due doses over the last 7 days.</p>
              </div>
              <Link href="/dashboard/adherence" className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-dark hover:underline">Full history <ArrowRight className="size-4" /></Link>
            </div>
            <div className="mt-6 flex h-44 items-end gap-2 sm:gap-4">
              {adherence.days.map((day) => {
                const pct = day.percentage
                const barHeight = pct === null ? 4 : Math.max(6, pct)
                const weekday = dayLetters[new Date(`${day.date}T12:00:00Z`).getUTCDay()]
                return (
                  <div key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-2" title={`${day.date}: ${pct === null ? 'no due doses' : `${pct}% (${day.taken}/${day.eligible})`}`}>
                    <span className="text-xs font-bold text-navy">{pct === null ? '—' : `${pct}%`}</span>
                    <div className="flex h-28 w-full max-w-12 items-end rounded-t-xl bg-[#eef3f6]" aria-hidden="true">
                      <div
                        className={cn('w-full rounded-t-xl transition-[height] duration-500', pct === null ? 'bg-slate-300' : pct >= 85 ? 'bg-teal' : pct >= 60 ? 'bg-amber-400' : 'bg-red-400')}
                        style={{ height: `${barHeight}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-muted-foreground">{weekday}</span>
                  </div>
                )
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-teal" /> 85% or more</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-amber-400" /> 60–84%</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-red-400" /> Below 60%</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-slate-300" /> No due doses</span>
            </div>
          </section>

          {/* Upcoming doses */}
          <section className="surface-card p-5 sm:p-6" aria-labelledby="upcoming-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="upcoming-heading" className="font-display text-xl font-extrabold text-navy">Upcoming doses</h2>
                <p className="mt-1 text-sm text-muted-foreground">The next scheduled doses from today onward.</p>
              </div>
              <CalendarCheck2 className="size-5 text-teal-dark" />
            </div>
            {data.upcomingDoses.length === 0 ? (
              <p className="mt-5 rounded-xl border border-dashed border-border bg-[#f8fafc] px-4 py-5 text-sm text-muted-foreground">
                No upcoming doses in the next 7 days. This can happen when medicines have no times set, have ended, or are marked only when needed.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {data.upcomingDoses.map((dose) => (
                  <li key={dose.key} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#eef4f7] text-navy"><Clock3 className="size-4" /></span>
                      <div className="min-w-0">
                        <p className="truncate text-[0.95rem] font-bold text-navy">{dose.medicineName}{dose.dosage ? ` ${dose.dosage}` : ''}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${dose.date}T12:00:00Z`))} · {dose.slot} · {dose.time}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">Upcoming</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right column */}
        <div className="min-w-0 space-y-5">
          {/* Adherence score */}
          <section className="surface-card p-5 sm:p-6" aria-labelledby="score-heading">
            <h2 id="score-heading" className="font-display text-lg font-extrabold text-navy">Health adherence score</h2>
            <div className="mt-4 flex items-center gap-5">
              <div className="relative size-28 shrink-0">
                <svg viewBox="0 0 100 100" className="size-28 -rotate-90" role="img" aria-label={adherence.score === null ? 'Adherence score not available' : `Adherence score ${adherence.score} percent`}>
                  <circle cx="50" cy="50" r="42" fill="none" stroke="#e8eef2" strokeWidth="9" />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke={tone.ring}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${((adherence.score ?? 0) / 100) * circumference} ${circumference}`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={cn('font-display text-2xl font-extrabold', tone.text)}>{adherence.score === null ? '—' : adherence.score}</span>
                  <span className="text-[0.65rem] font-bold tracking-wide text-muted-foreground uppercase">of 100</span>
                </div>
              </div>
              <div>
                <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-bold', tone.bg, tone.text)}>{tone.label}</span>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Based only on doses you marked as taken in the last 7 days. It is not a medical assessment.
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#f8fafc] p-3 text-center">
              <div><p className="font-display text-lg font-extrabold text-teal-dark">{counts.taken}</p><p className="text-[0.68rem] font-semibold text-muted-foreground">Taken today</p></div>
              <div><p className="font-display text-lg font-extrabold text-navy">{data.activeMedicines}</p><p className="text-[0.68rem] font-semibold text-muted-foreground">Active medicines</p></div>
              <div><p className="font-display text-lg font-extrabold text-amber-700">{counts.upcoming}</p><p className="text-[0.68rem] font-semibold text-muted-foreground">Due later today</p></div>
            </div>
          </section>

          {/* Safety alerts */}
          <section className="surface-card p-5 sm:p-6" aria-labelledby="safety-alerts-heading">
            <div className="flex items-center justify-between gap-3">
              <h2 id="safety-alerts-heading" className="font-display text-lg font-extrabold text-navy">Medicine safety alerts</h2>
              <ShieldCheck className="size-5 text-teal-dark" />
            </div>
            {data.safetyAlerts.length === 0 ? (
              <div className="mt-4 flex items-start gap-3 rounded-xl bg-teal-soft/60 p-3.5">
                <Sparkles className="mt-0.5 size-4.5 shrink-0 text-teal-dark" />
                <p className="text-sm leading-relaxed text-teal-dark">No safety alerts right now. Run a safety check when you add a new medicine.</p>
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {data.safetyAlerts.map((alert, index) => (
                  <li
                    key={index}
                    className={cn(
                      'rounded-xl border p-3.5',
                      alert.level === 'danger' ? 'border-red-200 bg-red-50' : alert.level === 'warning' ? 'border-amber-200 bg-amber-50' : 'border-border bg-[#f8fafc]'
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      {alert.level === 'danger' ? <AlertTriangle className="mt-0.5 size-4.5 shrink-0 text-red-700" /> : alert.level === 'warning' ? <CircleAlert className="mt-0.5 size-4.5 shrink-0 text-amber-700" /> : <Info className="mt-0.5 size-4.5 shrink-0 text-muted-foreground" />}
                      <div>
                        <p className={cn('text-sm font-bold', alert.level === 'danger' ? 'text-red-900' : alert.level === 'warning' ? 'text-amber-900' : 'text-navy')}>{alert.title}</p>
                        <p className={cn('mt-1 text-xs leading-relaxed', alert.level === 'danger' ? 'text-red-800' : alert.level === 'warning' ? 'text-amber-800' : 'text-muted-foreground')}>{alert.detail}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/dashboard/safety" className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-teal-dark hover:underline">
              Open safety checker <ArrowRight className="size-4" />
            </Link>
          </section>

          {/* Caregiver */}
          <section className="surface-card p-5 sm:p-6" aria-labelledby="caregiver-card-heading">
            <div className="flex items-center justify-between gap-3">
              <h2 id="caregiver-card-heading" className="font-display text-lg font-extrabold text-navy">Caregiver</h2>
              <HeartHandshake className="size-5 text-teal-dark" />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {data.caregiver.configured
                ? data.caregiver.alertsEnabled
                  ? data.caregiver.unreadAlerts > 0
                    ? `${data.caregiver.unreadAlerts} missed-dose alert${data.caregiver.unreadAlerts === 1 ? '' : 's'} recorded for caregiver review. No message has been sent automatically.`
                    : 'A caregiver is saved and alerts are on. There are no new missed-dose records.'
                  : 'A caregiver is saved, but missed-dose alerts are turned off.'
                : 'No caregiver saved yet. Add a trusted contact so missed doses are easy to review together.'}
            </p>
            <Link href="/dashboard/caregiver" className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-teal-dark hover:underline">
              {data.caregiver.configured ? 'Open caregiver view' : 'Add a caregiver'} <ArrowRight className="size-4" />
            </Link>
          </section>

          {/* Recent activity */}
          <section className="surface-card p-5 sm:p-6" aria-labelledby="activity-heading">
            <div className="flex items-center justify-between gap-3">
              <h2 id="activity-heading" className="font-display text-lg font-extrabold text-navy">Recent activity</h2>
              <Activity className="size-5 text-teal-dark" />
            </div>
            {data.recentActivity.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">No activity yet. Actions such as adding a medicine or marking a dose will appear here.</p>
            ) : (
              <ul className="mt-4 space-y-3.5">
                {data.recentActivity.slice(0, 6).map((item) => (
                  <li key={item.id} className="flex gap-3">
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-teal" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-navy">{item.title}</p>
                      {item.detail && <p className="truncate text-xs text-muted-foreground">{item.detail}</p>}
                      <p className="mt-0.5 text-[0.68rem] font-medium text-muted-foreground/80">{relativeTime(item.created_at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
