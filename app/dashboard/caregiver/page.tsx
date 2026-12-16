'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  BellRing,
  CheckCheck,
  Clock3,
  HeartHandshake,
  Info,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  TrendingUp,
  UserRound,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { apiFetch } from '@/lib/client'
import { cn } from '@/lib/utils'
import { SLOT_LABELS, type AdherenceDay, type CaregiverAlert, type CaregiverProfile } from '@/lib/types'

interface CaregiverResponse {
  profile: CaregiverProfile | null
  alerts: CaregiverAlert[]
  adherence: {
    today: string
    days: AdherenceDay[]
    score: number | null
    taken: number
    eligible: number
    missed: number
  }
}

export default function CaregiverPage() {
  const [data, setData] = useState<CaregiverResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [relation, setRelation] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [alertsEnabled, setAlertsEnabled] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [marking, setMarking] = useState<string | null>(null)

  const applyData = (result: CaregiverResponse) => {
    setData(result)
    const profile = result.profile
    setName(profile?.name ?? '')
    setRelation(profile?.relation ?? '')
    setPhone(profile?.phone ?? '')
    setEmail(profile?.email ?? '')
    setAlertsEnabled(profile ? Boolean(profile.alerts_enabled) : true)
  }

  const load = useCallback(async () => {
    setError(null)
    try {
      const result = await apiFetch<CaregiverResponse>('/api/caregiver')
      applyData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load caregiver information.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormError(null)
    if (name.trim().length < 2) {
      setFormError('Enter the caregiver’s name.')
      return
    }
    if (!phone.trim() && !email.trim()) {
      setFormError('Add a phone number or an email address so the contact is useful.')
      return
    }
    setSaving(true)
    try {
      await apiFetch<{ profile: CaregiverProfile }>('/api/caregiver', {
        method: 'PUT',
        body: JSON.stringify({ name: name.trim(), relation: relation.trim(), phone: phone.trim(), email: email.trim(), alertsEnabled }),
      })
      toast.success('Caregiver settings saved')
      await load()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save caregiver settings.')
    } finally {
      setSaving(false)
    }
  }

  const markRead = async (alertId?: string) => {
    setMarking(alertId ?? 'all')
    try {
      await apiFetch<{ ok: boolean }>('/api/caregiver', {
        method: 'PATCH',
        body: JSON.stringify(alertId ? { alertId } : { all: true }),
      })
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update alerts.')
    } finally {
      setMarking(null)
    }
  }

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-white/70" />)}</div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.1fr]"><div className="h-96 animate-pulse rounded-2xl bg-white/70" /><div className="h-96 animate-pulse rounded-2xl bg-white/70" /></div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="surface-card mx-auto max-w-lg p-8 text-center">
        <XCircle className="mx-auto size-10 text-red-600" />
        <h2 className="mt-3 text-xl font-extrabold text-navy">Could not load caregiver information</h2>
        <p className="mt-2 text-muted-foreground">{error ?? 'Please try again.'}</p>
        <Button onClick={() => { setLoading(true); void load() }} className="mt-4 h-11 rounded-xl bg-navy font-bold text-white"><RefreshCw className="size-4" /> Try again</Button>
      </div>
    )
  }

  const unread = data.alerts.filter((alert) => !alert.read_at)
  const readingTone = data.adherence.score === null ? 'text-muted-foreground' : data.adherence.score >= 85 ? 'text-teal-dark' : data.adherence.score >= 60 ? 'text-amber-700' : 'text-red-700'

  return (
    <div className="space-y-6">
      <section>
        <h2 className="font-display text-2xl font-extrabold text-navy sm:text-3xl">Caregiver mode</h2>
        <p className="mt-2 max-w-3xl text-[0.98rem] leading-relaxed text-muted-foreground">
          Save a trusted caregiver and keep a clear record of missed doses and 30-day adherence for your next call or visit.
        </p>
      </section>

      {/* Honest notice */}
      <section className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
        <Info className="mt-0.5 size-5 shrink-0 text-amber-700" />
        <div className="text-sm leading-relaxed text-amber-950">
          <p className="font-bold">Alert records only — no automatic messages are sent in this version.</p>
          <p className="mt-1 text-amber-900/85">
            Missed doses appear in the list below for review inside Last Mile Guardian. The app does not send SMS, email, or push messages to your caregiver unless a real notification service is connected. This page is visible only when you are logged in to your own account; caregivers do not have a separate login.
          </p>
        </div>
      </section>

      {/* Overview */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="30-day caregiver overview">
        <div className="surface-card p-5">
          <div className="flex items-center justify-between"><span className="text-sm font-semibold text-muted-foreground">30-day adherence</span><span className="flex size-9 items-center justify-center rounded-xl bg-teal-soft text-teal-dark"><TrendingUp className="size-4.5" /></span></div>
          <p className={cn('mt-3 font-display text-3xl font-extrabold', readingTone)}>{data.adherence.score === null ? '—' : `${data.adherence.score}%`}</p>
          <p className="mt-2 text-xs font-medium text-muted-foreground">{data.adherence.score === null ? 'No due doses recorded yet' : `${data.adherence.taken} of ${data.adherence.eligible} due doses marked as taken`}</p>
        </div>
        <div className="surface-card p-5">
          <div className="flex items-center justify-between"><span className="text-sm font-semibold text-muted-foreground">Missed doses (30 days)</span><span className={cn('flex size-9 items-center justify-center rounded-xl', data.adherence.missed > 0 ? 'bg-red-50 text-red-600' : 'bg-muted text-muted-foreground')}><AlertTriangle className="size-4.5" /></span></div>
          <p className={cn('mt-3 font-display text-3xl font-extrabold', data.adherence.missed > 0 ? 'text-red-700' : 'text-navy')}>{data.adherence.missed}</p>
          <p className="mt-2 text-xs font-medium text-muted-foreground">Due doses with no taken mark</p>
        </div>
        <div className="surface-card p-5">
          <div className="flex items-center justify-between"><span className="text-sm font-semibold text-muted-foreground">Unread alert records</span><span className={cn('flex size-9 items-center justify-center rounded-xl', unread.length > 0 ? 'bg-amber-50 text-amber-700' : 'bg-muted text-muted-foreground')}><BellRing className="size-4.5" /></span></div>
          <p className="mt-3 font-display text-3xl font-extrabold text-navy">{unread.length}</p>
          <p className="mt-2 text-xs font-medium text-muted-foreground">Recorded for review, not sent</p>
        </div>
        <div className="surface-card p-5">
          <div className="flex items-center justify-between"><span className="text-sm font-semibold text-muted-foreground">Caregiver status</span><span className="flex size-9 items-center justify-center rounded-xl bg-teal-soft text-teal-dark"><HeartHandshake className="size-4.5" /></span></div>
          <p className="mt-3 font-display text-xl font-extrabold text-navy">{data.profile ? data.profile.name : 'Not added'}</p>
          <p className="mt-2 text-xs font-medium text-muted-foreground">{data.profile ? (data.profile.alerts_enabled ? 'Missed-dose alerts are on' : 'Missed-dose alerts are off') : 'Add a trusted contact on this page'}</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.95fr_1.05fr]">
        {/* Contact form */}
        <section className="surface-card p-5 sm:p-6" aria-labelledby="caregiver-form-heading">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><UserRound className="size-5" /></span>
            <div>
              <h2 id="caregiver-form-heading" className="font-display text-xl font-extrabold text-navy">Caregiver contact</h2>
              <p className="text-sm text-muted-foreground">One trusted person for this account</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="cg-name" className="field-label">Caregiver name <span className="text-red-600">*</span></label>
              <input id="cg-name" value={name} onChange={(event) => setName(event.target.value)} className="field-input" placeholder="e.g. Arjun Kumar" maxLength={80} autoComplete="off" />
            </div>
            <div>
              <label htmlFor="cg-relation" className="field-label">Relationship <span className="font-normal text-muted-foreground">(optional)</span></label>
              <input id="cg-relation" value={relation} onChange={(event) => setRelation(event.target.value)} className="field-input" placeholder="e.g. Son, daughter, neighbour" maxLength={60} autoComplete="off" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cg-phone" className="field-label"><span className="inline-flex items-center gap-1.5"><Phone className="size-3.5" /> Phone</span></label>
                <input id="cg-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="field-input" placeholder="+91 98765 43210" maxLength={30} autoComplete="off" />
              </div>
              <div>
                <label htmlFor="cg-email" className="field-label"><span className="inline-flex items-center gap-1.5"><Mail className="size-3.5" /> Email</span></label>
                <input id="cg-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="field-input" placeholder="caregiver@example.com" maxLength={160} autoComplete="off" />
              </div>
            </div>
            <p className="-mt-1 text-xs text-muted-foreground">Add at least one of phone or email.</p>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-[#f8fafc] p-4">
              <div>
                <label htmlFor="cg-alerts" className="text-sm font-bold text-navy">Record missed-dose alerts</label>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">When on, missed doses from the last 7 days are listed here for caregiver review.</p>
              </div>
              <Switch id="cg-alerts" checked={alertsEnabled} onCheckedChange={setAlertsEnabled} aria-label="Record missed-dose alerts" />
            </div>

            {formError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-semibold text-red-800">{formError}</p>}

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saving} className="h-12 rounded-xl bg-navy px-6 text-base font-bold text-white hover:bg-navy/90">
                {saving ? <Loader2 className="size-5 animate-spin" /> : <Save className="size-5" />}
                {saving ? 'Saving…' : data.profile ? 'Save changes' : 'Save caregiver'}
              </Button>
              <Link href="/dashboard/adherence" className="inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold text-navy hover:bg-teal-soft">
                <Clock3 className="size-4" /> Full adherence history
              </Link>
            </div>
          </form>

          <div className="mt-5 rounded-xl border border-border bg-white p-4">
            <h3 className="text-sm font-bold text-navy">What happens when a dose is missed?</h3>
            <ol className="mt-2.5 space-y-2 text-sm leading-relaxed text-muted-foreground">
              <li className="flex gap-2.5"><span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-teal-soft text-[0.68rem] font-bold text-teal-dark">1</span>A scheduled dose becomes “missed” one hour after its time if it is not marked as taken.</li>
              <li className="flex gap-2.5"><span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-teal-soft text-[0.68rem] font-bold text-teal-dark">2</span>An alert record is added to the list on this page when a caregiver is saved and alerts are on.</li>
              <li className="flex gap-2.5"><span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-teal-soft text-[0.68rem] font-bold text-teal-dark">3</span>If the dose is later marked as taken, the alert is removed automatically. No external message is sent.</li>
            </ol>
          </div>
        </section>

        {/* Alerts list */}
        <section className="surface-card p-5 sm:p-6" aria-labelledby="caregiver-alerts-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="caregiver-alerts-heading" className="font-display text-xl font-extrabold text-navy">Missed-dose alert records</h2>
              <p className="mt-1 text-sm text-muted-foreground">Last 7 days{data.profile ? '' : ' · save a caregiver to start recording alerts'}</p>
            </div>
            {unread.length > 0 && (
              <Button type="button" variant="outline" onClick={() => void markRead()} disabled={marking !== null} className="h-10 rounded-xl px-3.5 text-sm font-bold">
                {marking === 'all' ? <Loader2 className="size-4 animate-spin" /> : <CheckCheck className="size-4" />} Mark all as reviewed
              </Button>
            )}
          </div>

          {data.alerts.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-border bg-[#f8fafc] p-7 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><ShieldCheck className="size-6" /></span>
              <h3 className="mt-4 text-lg font-bold text-navy">No missed-dose records</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                {data.profile ? 'No doses have been missed in the last 7 days, or the missed doses were later marked as taken.' : 'Add a caregiver contact and keep alerts on. Missed doses from your schedule will then appear here for review.'}
              </p>
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {data.alerts.map((alert) => {
                const reviewed = Boolean(alert.read_at)
                return (
                  <li key={alert.id} className={cn('rounded-2xl border p-4', reviewed ? 'border-border bg-[#f8fafc]' : 'border-amber-200 bg-amber-50/70')}>
                    <div className="flex items-start gap-3">
                      <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', reviewed ? 'bg-white text-muted-foreground' : 'bg-amber-100 text-amber-700')}>
                        <BellRing className="size-4.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="text-[0.95rem] font-bold text-navy">{alert.medicine_name}</p>
                          <span className={cn('rounded-full px-2.5 py-0.5 text-[0.68rem] font-bold', reviewed ? 'bg-muted text-muted-foreground' : 'bg-amber-500 text-white')}>
                            {reviewed ? 'Reviewed' : 'Needs review'}
                          </span>
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{alert.message}</p>
                        <p className="mt-2 text-xs font-semibold text-muted-foreground/85">
                          {SLOT_LABELS[alert.slot]} dose · {new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${alert.scheduled_date}T12:00:00Z`))}
                          {alert.read_at ? ` · Reviewed ${new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(alert.read_at))}` : ''}
                        </p>
                        {!reviewed && (
                          <Button type="button" variant="outline" onClick={() => void markRead(alert.id)} disabled={marking !== null} className="mt-3 h-9 rounded-lg bg-white px-3 text-xs font-bold">
                            {marking === alert.id ? <Loader2 className="size-3.5 animate-spin" /> : <CheckCheck className="size-3.5" />} Mark as reviewed
                          </Button>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
