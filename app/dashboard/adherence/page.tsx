'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  Loader2,
  RefreshCw,
  TrendingUp,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { DoseRow, markDoseTaken, undoDoseTaken } from '@/components/dose-row'
import { Button } from '@/components/ui/button'
import { apiFetch } from '@/lib/client'
import { cn } from '@/lib/utils'
import type { AdherenceDay, DoseItem } from '@/lib/types'

interface AdherenceResponse {
  today: string
  days: AdherenceDay[]
  score: number | null
  taken: number
  eligible: number
  missed: number
}

const DATE_FMT: Intl.DateTimeFormatOptions = { timeZone: 'UTC' }

function formatDay(dateKey: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat('en-IN', { ...DATE_FMT, ...options }).format(new Date(`${dateKey}T12:00:00Z`))
}

function weekdayShort(dateKey: string) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', weekday: 'short' }).format(new Date(`${dateKey}T12:00:00Z`))
}

/** Monday = 0 ... Sunday = 6 */
function mondayIndex(dateKey: string) {
  const day = new Date(`${dateKey}T12:00:00Z`).getUTCDay()
  return day === 0 ? 6 : day - 1
}

export default function AdherencePage() {
  const [range, setRange] = useState<7 | 30>(7)
  const [data, setData] = useState<AdherenceResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [dayDoses, setDayDoses] = useState<DoseItem[]>([])
  const [dayLoading, setDayLoading] = useState(false)
  const [dayError, setDayError] = useState<string | null>(null)
  const [busyKey, setBusyKey] = useState<string | null>(null)

  const loadAdherence = useCallback(async (days: 7 | 30) => {
    setError(null)
    setLoading(true)
    try {
      const result = await apiFetch<AdherenceResponse>(`/api/adherence?days=${days}`)
      setData(result)
      setSelectedDate((current) => {
        if (current && result.days.some((day) => day.date === current)) return current
        return result.today
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your adherence history.')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadDay = useCallback(async (date: string) => {
    setDayError(null)
    setDayLoading(true)
    try {
      const result = await apiFetch<{ date: string; doses: DoseItem[] }>(`/api/doses?date=${date}`)
      setDayDoses(result.doses)
    } catch (err) {
      setDayError(err instanceof Error ? err.message : 'Could not load doses for this day.')
      setDayDoses([])
    } finally {
      setDayLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAdherence(range)
  }, [range, loadAdherence])

  useEffect(() => {
    if (selectedDate) void loadDay(selectedDate)
  }, [selectedDate, loadDay])

  const refreshAll = async () => {
    await loadAdherence(range)
    if (selectedDate) await loadDay(selectedDate)
  }

  const handleMark = async (dose: DoseItem) => {
    setBusyKey(dose.key)
    try {
      await markDoseTaken(dose)
      toast.success(`${dose.medicineName} marked as taken`)
      await refreshAll()
    } finally {
      setBusyKey(null)
    }
  }

  const handleUndo = async (dose: DoseItem) => {
    setBusyKey(dose.key)
    try {
      await undoDoseTaken(dose)
      toast.success(`${dose.medicineName} unmarked`)
      await refreshAll()
    } finally {
      setBusyKey(null)
    }
  }

  const upcomingTotal = useMemo(() => data?.days.reduce((sum, day) => sum + day.upcoming, 0) ?? 0, [data])
  const selectedDay = data?.days.find((day) => day.date === selectedDate) ?? null
  const chartMax = 100

  const shiftSelected = (delta: number) => {
    if (!data || !selectedDate) return
    const index = data.days.findIndex((day) => day.date === selectedDate)
    const next = data.days[index + delta]
    if (next) setSelectedDate(next.date)
  }

  if (loading && !data) {
    return (
      <div className="space-y-5" aria-busy="true">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-white/70" />)}</div>
        <div className="h-80 animate-pulse rounded-2xl bg-white/70" />
        <div className="h-52 animate-pulse rounded-2xl bg-white/70" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="surface-card mx-auto max-w-lg p-8 text-center">
        <XCircle className="mx-auto size-10 text-red-600" />
        <h2 className="mt-3 text-xl font-extrabold text-navy">Could not load adherence</h2>
        <p className="mt-2 text-muted-foreground">{error ?? 'Please try again.'}</p>
        <Button onClick={() => void loadAdherence(range)} className="mt-4 h-11 rounded-xl bg-navy font-bold text-white"><RefreshCw className="size-4" /> Try again</Button>
      </div>
    )
  }

  const hasAnyDoses = data.days.some((day) => day.total > 0)
  const leadingBlanks = range === 30 && data.days[0] ? mondayIndex(data.days[0].date) : 0

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-navy sm:text-3xl">Adherence tracker</h2>
          <p className="mt-2 max-w-2xl text-[0.98rem] text-muted-foreground">
            See which doses were taken, missed, or are still upcoming. Select any day to view its doses and mark them as taken.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-border bg-white p-1" role="group" aria-label="Adherence period">
          {([7, 30] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRange(value)}
              aria-pressed={range === value}
              className={cn('inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-bold transition-colors', range === value ? 'bg-navy text-white' : 'text-muted-foreground hover:text-navy')}
            >
              {value === 7 ? 'Last 7 days' : 'Last 30 days'}
              {loading && range === value && <Loader2 className="size-3.5 animate-spin" />}
            </button>
          ))}
        </div>
      </section>

      {/* Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Adherence summary">
        <div className="surface-card p-5">
          <div className="flex items-center justify-between"><span className="text-sm font-semibold text-muted-foreground">Completion rate</span><span className="flex size-9 items-center justify-center rounded-xl bg-teal-soft text-teal-dark"><TrendingUp className="size-4.5" /></span></div>
          <p className={cn('mt-3 font-display text-3xl font-extrabold', data.score === null ? 'text-muted-foreground' : data.score >= 85 ? 'text-teal-dark' : data.score >= 60 ? 'text-amber-700' : 'text-red-700')}>{data.score === null ? '—' : `${data.score}%`}</p>
          <p className="mt-2 text-xs font-medium text-muted-foreground">{data.score === null ? 'No due doses in this period' : `${data.taken} of ${data.eligible} due doses marked as taken`}</p>
        </div>
        <div className="surface-card p-5">
          <div className="flex items-center justify-between"><span className="text-sm font-semibold text-muted-foreground">Taken</span><span className="flex size-9 items-center justify-center rounded-xl bg-teal-soft text-teal-dark"><CheckCircle2 className="size-4.5" /></span></div>
          <p className="mt-3 font-display text-3xl font-extrabold text-navy">{data.taken}</p>
          <p className="mt-2 text-xs font-medium text-muted-foreground">Doses marked as taken</p>
        </div>
        <div className="surface-card p-5">
          <div className="flex items-center justify-between"><span className="text-sm font-semibold text-muted-foreground">Missed</span><span className={cn('flex size-9 items-center justify-center rounded-xl', data.missed > 0 ? 'bg-red-50 text-red-600' : 'bg-muted text-muted-foreground')}><CircleAlert className="size-4.5" /></span></div>
          <p className={cn('mt-3 font-display text-3xl font-extrabold', data.missed > 0 ? 'text-red-700' : 'text-navy')}>{data.missed}</p>
          <p className="mt-2 text-xs font-medium text-muted-foreground">Due doses with no taken mark</p>
        </div>
        <div className="surface-card p-5">
          <div className="flex items-center justify-between"><span className="text-sm font-semibold text-muted-foreground">Upcoming</span><span className="flex size-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Clock3 className="size-4.5" /></span></div>
          <p className="mt-3 font-display text-3xl font-extrabold text-navy">{upcomingTotal}</p>
          <p className="mt-2 text-xs font-medium text-muted-foreground">Doses still due in this period</p>
        </div>
      </section>

      {!hasAnyDoses ? (
        <section className="surface-card p-8 text-center sm:p-12">
          <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><CalendarDays className="size-8" /></span>
          <h3 className="mt-5 font-display text-2xl font-extrabold text-navy">No scheduled doses in this period</h3>
          <p className="mx-auto mt-2 max-w-md text-[0.98rem] leading-relaxed text-muted-foreground">
            Adherence is calculated from active medicines that have scheduled times. Add a medicine to start building your history.
          </p>
          <Link href="/dashboard/medicines?new=1" className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-navy px-5 text-base font-bold text-white hover:bg-navy/90">Add a medicine</Link>
        </section>
      ) : (
        <>
          {/* Calendar / history */}
          <section className="surface-card p-5 sm:p-6" aria-labelledby="history-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="history-heading" className="font-display text-xl font-extrabold text-navy">{range === 7 ? 'Last 7 days' : 'Last 30 days'}</h2>
                <p className="mt-1 text-sm text-muted-foreground">Select a day to open its dose list. Today is outlined in teal.</p>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-semibold text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-teal" /> All taken</span>
                <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-amber-400" /> Partly taken</span>
                <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-red-500" /> Missed</span>
                <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-slate-300" /> No due doses</span>
              </div>
            </div>

            {range === 7 ? (
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                {data.days.map((day) => (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => setSelectedDate(day.date)}
                    aria-pressed={selectedDate === day.date}
                    aria-label={`${formatDay(day.date, { weekday: 'long', day: 'numeric', month: 'long' })}: ${day.percentage === null ? 'no due doses' : `${day.taken} of ${day.eligible} taken, ${day.missed} missed`}`}
                    className={cn(
                      'rounded-2xl border-2 p-3.5 text-left transition-colors hover:border-teal/60',
                      selectedDate === day.date ? 'border-teal bg-teal-soft/60' : day.date === data.today ? 'border-teal/40 bg-white' : 'border-border bg-white'
                    )}
                  >
                    <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{weekdayShort(day.date)}</p>
                    <p className="mt-0.5 text-lg font-extrabold text-navy">{formatDay(day.date, { day: 'numeric', month: 'short' })}</p>
                    <span className={cn('mt-2 inline-flex rounded-full px-2 py-0.5 text-xs font-bold', day.percentage === null ? 'bg-slate-100 text-slate-600' : day.percentage === 100 ? 'bg-teal text-white' : day.missed > 0 && day.taken === 0 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800')}>
                      {day.percentage === null ? 'No doses' : `${day.percentage}%`}
                    </span>
                    <p className="mt-2 text-xs font-medium text-muted-foreground">{day.taken} taken · {day.missed} missed{day.upcoming > 0 ? ` · ${day.upcoming} due` : ''}</p>
                    <div className="mt-2.5 flex h-16 items-end gap-1" aria-hidden="true">
                      <span className={cn('w-full rounded-t-md bg-teal', day.taken === 0 && 'opacity-20')} style={{ height: `${Math.max(6, (day.taken / Math.max(1, day.total)) * 100)}%` }} />
                      <span className={cn('w-full rounded-t-md bg-red-400', day.missed === 0 && 'opacity-15')} style={{ height: `${Math.max(6, (day.missed / Math.max(1, day.total)) * 100)}%` }} />
                      <span className={cn('w-full rounded-t-md bg-amber-300', day.upcoming === 0 && 'opacity-15')} style={{ height: `${Math.max(6, (day.upcoming / Math.max(1, day.total)) * 100)}%` }} />
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-5">
                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label) => (
                    <span key={label} className="pb-1 text-center text-[0.68rem] font-bold tracking-wide text-muted-foreground uppercase">{label}</span>
                  ))}
                  {Array.from({ length: leadingBlanks }).map((_, index) => <span key={`blank-${index}`} aria-hidden="true" />)}
                  {data.days.map((day) => {
                    const tone = day.percentage === null
                      ? 'bg-[#f1f5f8] text-muted-foreground border-transparent'
                      : day.percentage === 100
                        ? 'bg-teal text-white border-teal'
                        : day.missed > 0 && day.taken === 0
                          ? 'bg-red-100 text-red-900 border-red-200'
                          : 'bg-amber-100 text-amber-900 border-amber-200'
                    return (
                      <button
                        key={day.date}
                        type="button"
                        onClick={() => setSelectedDate(day.date)}
                        aria-pressed={selectedDate === day.date}
                        aria-label={`${formatDay(day.date, { weekday: 'long', day: 'numeric', month: 'long' })}: ${day.percentage === null ? 'no due doses' : `${day.taken} of ${day.eligible} taken, ${day.missed} missed`}`}
                        title={day.percentage === null ? 'No due doses' : `${day.taken} taken, ${day.missed} missed, ${day.upcoming} upcoming`}
                        className={cn(
                          'flex aspect-square flex-col items-center justify-center rounded-xl border-2 transition-all hover:scale-[1.03]',
                          tone,
                          selectedDate === day.date ? 'border-navy ring-2 ring-navy/20 ring-offset-1' : day.date === data.today ? 'border-teal ring-2 ring-teal/25 ring-offset-1' : ''
                        )}
                      >
                        <span className="font-display text-base leading-none font-extrabold sm:text-lg">{formatDay(day.date, { day: 'numeric' })}</span>
                        <span className="mt-1 text-[0.6rem] leading-none font-bold opacity-85 sm:text-[0.68rem]">{day.percentage === null ? '—' : `${day.percentage}%`}</span>
                      </button>
                    )
                  })}
                </div>
                <p className="mt-4 text-xs text-muted-foreground">Each square is one day. The number is the day of the month; the small text is the completion rate for due doses.</p>
              </div>
            )}
          </section>

          {/* Selected day doses */}
          <section className="surface-card p-5 sm:p-6" aria-labelledby="selected-day-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><CalendarCheck2 className="size-5" /></span>
                <div>
                  <h2 id="selected-day-heading" className="font-display text-xl font-extrabold text-navy">
                    {selectedDate ? formatDay(selectedDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Select a day'}
                    {selectedDate === data.today && <span className="ml-2 rounded-full bg-teal-soft px-2 py-0.5 align-middle text-xs font-bold text-teal-dark">Today</span>}
                  </h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {selectedDay && selectedDay.total > 0
                      ? `${selectedDay.taken} taken · ${selectedDay.missed} missed · ${selectedDay.upcoming} upcoming`
                      : 'No scheduled doses on this day'}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => shiftSelected(-1)} disabled={!selectedDate || data.days.findIndex((day) => day.date === selectedDate) <= 0} className="h-10 rounded-xl px-3 text-sm font-bold" aria-label="Previous day">
                  <ChevronLeft className="size-4" /> <span className="hidden sm:inline">Previous</span>
                </Button>
                <Button type="button" variant="outline" onClick={() => shiftSelected(1)} disabled={!selectedDate || data.days.findIndex((day) => day.date === selectedDate) >= data.days.length - 1} className="h-10 rounded-xl px-3 text-sm font-bold" aria-label="Next day">
                  <span className="hidden sm:inline">Next</span> <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>

            <div className="mt-5">
              {dayLoading ? (
                <div className="flex items-center gap-2 rounded-xl bg-[#f8fafc] px-4 py-6 text-sm font-semibold text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading doses for this day…</div>
              ) : dayError ? (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{dayError}</p>
              ) : dayDoses.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border bg-[#f8fafc] px-4 py-6 text-center text-sm text-muted-foreground">No doses were scheduled for this day. That may be a gap between courses, an end date, or an every-other-day / weekly schedule.</p>
              ) : (
                <div className="space-y-2.5">
                  {dayDoses.map((dose) => (
                    <DoseRow key={dose.key} dose={dose} busy={busyKey === dose.key} onMarkTaken={handleMark} onUndo={handleUndo} />
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
