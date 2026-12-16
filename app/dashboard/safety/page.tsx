'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  CircleHelp,
  Clock3,
  Info,
  ListPlus,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { apiFetch } from '@/lib/client'
import { cn } from '@/lib/utils'
import type { Medicine, SafetyFinding, SafetyResult, Severity } from "@/lib/types"

const SAFETY_SOURCE =
  'Built-in curated interaction dataset (Last Mile Guardian v1), based on US FDA product-label warnings and standard clinical references. Not a licensed clinical database.'
const SAFETY_DISCLAIMER =
  'This checker is a safety aid, not medical advice. It cannot detect every interaction. Always confirm with your doctor or pharmacist before changing medicines.'

function severityLabel(severity: Severity): string {
  switch (severity) {
    case 'contraindicated':
      return 'Do not combine'
    case 'major':
      return 'Major risk'
    case 'moderate':
      return 'Moderate risk'
    case 'minor':
      return 'Minor risk'
    default:
      return 'Not verified'
  }
}

interface HistoryEntry {
  id: string
  medicines: string[]
  result: SafetyResult | null
  createdAt: string
}

const EXAMPLES: Array<{ label: string; items: string[] }> = [
  { label: 'Warfarin + Aspirin', items: ['Warfarin', 'Aspirin'] },
  { label: 'Metformin + Alcohol', items: ['Metformin', 'Alcohol'] },
  { label: 'Paracetamol + Amoxicillin', items: ['Paracetamol', 'Amoxicillin'] },
]

function findingStyle(level: SafetyFinding["level"]) {
  switch (level) {
    case "danger":
      return { box: "border-red-200 bg-red-50", badge: "bg-red-700 text-white", icon: AlertTriangle, iconColor: "text-red-700", title: "text-red-950", body: "text-red-900/85" }
    case "warning":
      return { box: "border-amber-200 bg-amber-50", badge: "bg-amber-500 text-amber-950", icon: ShieldAlert, iconColor: "text-amber-700", title: "text-amber-950", body: "text-amber-900/85" }
    case "info":
      return { box: "border-sky-200 bg-sky-50", badge: "bg-sky-700 text-white", icon: Info, iconColor: "text-sky-700", title: "text-sky-950", body: "text-sky-900/85" }
    default:
      return { box: "border-border bg-[#f8fafc]", badge: "bg-slate-600 text-white", icon: CircleHelp, iconColor: "text-slate-600", title: "text-navy", body: "text-muted-foreground" }
  }
}

export default function SafetyPage() {
  const [items, setItems] = useState<string[]>([])
  const [input, setInput] = useState("")
  const [result, setResult] = useState<SafetyResult | null>(null)
  const [resultStamp, setResultStamp] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [savedMeds, setSavedMeds] = useState<Medicine[]>([])

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true)
    try {
      const data = await apiFetch<{ history: HistoryEntry[] }>('/api/safety')
      setHistory(data.history)
    } catch {
      // History is secondary; the checker still works if history fails to load.
    } finally {
      setHistoryLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadHistory()
    apiFetch<{ medicines: Medicine[] }>('/api/medicines')
      .then((data) => setSavedMeds(data.medicines.filter((medicine) => medicine.active)))
      .catch(() => undefined)
  }, [loadHistory])

  const addItems = (rawItems: string[]) => {
    setError(null)
    setItems((current) => {
      const next = [...current]
      for (const raw of rawItems) {
        const value = raw.trim().replace(/\s+/g, " ")
        if (!value || value.length > 100) continue
        if (next.some((item) => item.toLowerCase() === value.toLowerCase())) continue
        if (next.length < 15) next.push(value)
      }
      return next
    })
  }

  const addFromInput = () => {
    if (!input.trim()) return
    const parts = input.split(/[,\n;]+/).map((part) => part.trim()).filter(Boolean)
    if (items.length + parts.length > 15) {
      setError("You can check up to 15 items at a time.")
      return
    }
    addItems(parts)
    setInput("")
  }

  const removeItem = (item: string) => setItems((current) => current.filter((value) => value !== item))

  const runCheck = async () => {
    setError(null)
    if (items.length < 2) {
      setError("Add at least two medicines or substances to check a combination.")
      return
    }
    setChecking(true)
    try {
      const data = await apiFetch<{ id: string; result: SafetyResult }>('/api/safety', {
        method: 'POST',
        body: JSON.stringify({ medicines: items }),
      })
      setResult(data.result)
      setResultStamp(data.id)
      toast.success('Safety check complete')
      await loadHistory()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not run the safety check.')
    } finally {
      setChecking(false)
    }
  }

  const viewHistory = (entry: HistoryEntry) => {
    if (!entry.result) {
      toast.error('This saved check has no readable result.')
      return
    }
    setResult(entry.result)
    setResultStamp(entry.id)
    setItems(entry.result.checked)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const dangerCount = result?.findings.filter((finding) => finding.level === 'danger').length ?? 0
  const warningCount = result?.findings.filter((finding) => finding.level === 'warning').length ?? 0

  return (
    <div className="space-y-6">
      <section>
        <h2 className="font-display text-2xl font-extrabold text-navy sm:text-3xl">Medicine safety checker</h2>
        <p className="mt-2 max-w-3xl text-[0.98rem] leading-relaxed text-muted-foreground">
          Enter two or more medicines or substances. The checker compares each pair with a built-in dataset of verified
          interactions. If a pair is not in the dataset, it says so clearly and never calls it safe.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="min-w-0 space-y-5">
          {/* Checker form */}
          <section className="surface-card p-5 sm:p-6">
            <label htmlFor="safety-input" className="field-label text-base">Add a medicine or substance</label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                id="safety-input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    addFromInput()
                  }
                }}
                className="field-input flex-1"
                placeholder="e.g. Ibuprofen — press Enter to add"
                maxLength={200}
                autoComplete="off"
              />
              <Button type="button" onClick={addFromInput} disabled={!input.trim()} className="h-12 rounded-xl bg-teal px-5 text-sm font-bold text-white hover:bg-teal-dark">
                <Plus className="size-4.5" /> Add
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">You can add several at once, separated by commas. Include alcohol or supplements if relevant.</p>

            {items.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2" aria-label="Medicines to check">
                {items.map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5 rounded-xl border border-teal/30 bg-teal-soft py-2 pr-1.5 pl-3 text-sm font-bold text-teal-dark">
                    {item}
                    <button type="button" onClick={() => removeItem(item)} aria-label={`Remove ${item}`} className="flex size-6 items-center justify-center rounded-lg hover:bg-white/70">
                      <X className="size-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {savedMeds.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => addItems(savedMeds.map((medicine) => `${medicine.name}${medicine.dosage ? ` ${medicine.dosage}` : ''}`.trim()))}
                  className="h-10 rounded-xl px-3.5 text-xs font-bold"
                >
                  <ListPlus className="size-4" /> Add all my saved medicines
                </Button>
              )}
            </div>

            <div className="mt-4 rounded-xl border border-border bg-[#f8fafc] p-3.5">
              <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">Try an example</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {EXAMPLES.map((example) => (
                  <button
                    key={example.label}
                    type="button"
                    onClick={() => addItems(example.items)}
                    className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-bold text-navy transition-colors hover:border-teal/50 hover:bg-teal-soft"
                  >
                    + {example.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-semibold text-red-800">{error}</p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button type="button" onClick={runCheck} disabled={checking || items.length < 2} className="h-12 rounded-xl bg-navy px-6 text-base font-bold text-white hover:bg-navy/90">
                {checking ? <Loader2 className="size-5 animate-spin" /> : <ShieldCheck className="size-5" />}
                {checking ? 'Checking…' : 'Check for interactions'}
              </Button>
              {items.length > 0 && (
                <Button type="button" variant="ghost" onClick={() => { setItems([]); setResult(null); setError(null) }} disabled={checking} className="h-12 rounded-xl px-4 font-bold text-muted-foreground">
                  Clear all
                </Button>
              )}
              <span className="text-xs font-medium text-muted-foreground">{items.length} of 15 added</span>
            </div>
          </section>

          {/* Result */}
          {result && (
            <section className="space-y-4" aria-live="polite" aria-label="Safety check result">
              {/* Summary */}
              <div
                className={cn(
                  'rounded-2xl border-2 p-5 sm:p-6',
                  dangerCount > 0
                    ? 'border-red-300 bg-red-50'
                    : warningCount > 0
                      ? 'border-amber-300 bg-amber-50'
                      : result.unverifiedPairs.length > 0
                        ? 'border-border bg-white'
                        : 'border-teal/40 bg-teal-soft/60'
                )}
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={cn(
                      'flex size-12 shrink-0 items-center justify-center rounded-2xl',
                      dangerCount > 0 ? 'bg-red-700 text-white' : warningCount > 0 ? 'bg-amber-500 text-white' : result.unverifiedPairs.length > 0 ? 'bg-slate-600 text-white' : 'bg-teal text-white'
                    )}
                  >
                    {dangerCount > 0 || warningCount > 0 ? <AlertTriangle className="size-6" /> : result.unverifiedPairs.length > 0 ? <CircleHelp className="size-6" /> : <CheckCircle2 className="size-6" />}
                  </span>
                  <div>
                    <h3 className={cn('font-display text-xl font-extrabold', dangerCount > 0 ? 'text-red-950' : warningCount > 0 ? 'text-amber-950' : 'text-navy')}>
                      {dangerCount > 0
                        ? `${dangerCount} serious interaction${dangerCount === 1 ? '' : 's'} found`
                        : warningCount > 0
                          ? `${warningCount} interaction warning${warningCount === 1 ? '' : 's'} found`
                          : result.unverifiedPairs.length > 0 && result.verifiedPairs === 0
                            ? 'Could not verify these combinations'
                            : 'No verified interaction found in the dataset'}
                    </h3>
                    <p className={cn('mt-1.5 text-sm leading-relaxed', dangerCount > 0 ? 'text-red-900/85' : warningCount > 0 ? 'text-amber-900/85' : 'text-muted-foreground')}>
                      {result.findings.length > 0
                        ? 'Read each finding below. Do not stop or change a prescribed medicine on your own. Contact your doctor or pharmacist.'
                        : 'This does not prove the combination is safe. It only means the checked pairs were not found as verified interactions in this dataset.'}
                    </p>
                    {result.unverifiedPairs.length > 0 && result.findings.length > 0 && (
                      <p className="mt-2 text-sm font-semibold text-foreground">
                        {result.unverifiedPairs.length} pair{result.unverifiedPairs.length === 1 ? '' : 's'} could not be verified. See the list below.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Findings */}
              {result.findings.map((finding, index) => {
                const style = findingStyle(finding.level)
                const Icon = style.icon
                return (
                  <article key={`${finding.pair.join('-')}-${index}`} className={cn('rounded-2xl border-2 p-5 sm:p-6', style.box)}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <Icon className={cn('mt-1 size-5 shrink-0', style.iconColor)} />
                        <div>
                          <p className={cn('text-xs font-bold tracking-[0.08em] uppercase', style.iconColor)}>{severityLabel(finding.severity)}</p>
                          <h4 className={cn('mt-1 font-display text-xl font-extrabold', style.title)}>{finding.pair[0]} + {finding.pair[1]}</h4>
                        </div>
                      </div>
                      <span className={cn('rounded-full px-3 py-1 text-xs font-bold', style.badge)}>{severityLabel(finding.severity)}</span>
                    </div>
                    <p className={cn('mt-3 text-[1.02rem] font-bold', style.title)}>{finding.message}</p>
                    <p className={cn('mt-2 text-[0.95rem] leading-relaxed', style.body)}>{finding.explanation}</p>
                    <div className="mt-4 rounded-xl bg-white/80 p-3.5">
                      <p className="text-xs font-bold tracking-wide text-navy uppercase">Recommended next step</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">{finding.nextStep}</p>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                      <span className="font-bold text-foreground/70">Source: </span>{finding.source}
                    </p>
                  </article>
                )
              })}

              {/* Unverified */}
              {result.unverifiedPairs.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-white p-5 sm:p-6">
                  <div className="flex items-start gap-3">
                    <CircleHelp className="mt-0.5 size-5 shrink-0 text-amber-700" />
                    <div>
                      <h4 className="font-display text-lg font-extrabold text-navy">Could not verify these pairs</h4>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        The dataset has no verified entry for these combinations. That is not a clean result. Ask your pharmacist or doctor about them.
                      </p>
                    </div>
                  </div>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {result.unverifiedPairs.map((pair) => (
                      <li key={`${pair.a}-${pair.b}`} className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-900">
                        {pair.a} + {pair.b} · Not verified
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Meta */}
              <div className="rounded-2xl border border-border bg-white p-4 text-xs leading-relaxed text-muted-foreground sm:p-5">
                <p><span className="font-bold text-navy">Checked items: </span>{result.checked.join(", ")}</p>
                <p className="mt-1.5"><span className="font-bold text-navy">Data source: </span>{result.dataSource || SAFETY_SOURCE}</p>
                <p className="mt-1.5"><span className="font-bold text-navy">Important: </span>{result.disclaimer || SAFETY_DISCLAIMER}</p>
                <p className="mt-1.5 flex items-center gap-1.5"><Clock3 className="size-3.5" /> Checked at {new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(result.checkedAt))}</p>
              </div>
            </section>
          )}

          {!result && !checking && (
            <section className="rounded-2xl border border-dashed border-border bg-white/60 p-6 text-center sm:p-8">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><ShieldCheck className="size-7" /></span>
              <h3 className="mt-4 text-lg font-bold text-navy">Your result will appear here</h3>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
                Add at least two items and select “Check for interactions”. You will see any verified risks, the source for each finding, and a clear next step.
              </p>
            </section>
          )}
        </div>

        {/* Right column */}
        <div className="min-w-0 space-y-5">
          <section className="surface-card p-5 sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-navy">What this checker can and cannot do</h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
              <li className="flex gap-2.5"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-teal-dark" /><span>It checks pairs against a curated list of well-documented interactions.</span></li>
              <li className="flex gap-2.5"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-teal-dark" /><span>It names the source and gives a practical next step.</span></li>
              <li className="flex gap-2.5"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" /><span>It does not know your kidney function, liver function, age, pregnancy status, or full history.</span></li>
              <li className="flex gap-2.5"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" /><span>It cannot detect every interaction, including with food or traditional medicines not listed.</span></li>
              <li className="flex gap-2.5"><Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" /><span>A missing warning is not proof of safety. Your pharmacist is the best final check.</span></li>
            </ul>
          </section>

          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-extrabold text-navy">Your check history</h2>
              <Button type="button" variant="ghost" onClick={() => void loadHistory()} className="h-9 rounded-lg px-2.5 text-muted-foreground" aria-label="Refresh check history">
                <RefreshCw className="size-4" />
              </Button>
            </div>
            {historyLoading ? (
              <div className="mt-4 space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-muted" />)}</div>
            ) : history.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-border bg-[#f8fafc] px-4 py-5 text-sm text-muted-foreground">No safety checks yet. Completed checks are saved to your account.</p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {history.map((entry) => {
                  const dangerous = entry.result?.findings.some((finding) => finding.level === 'danger')
                  const warning = entry.result?.findings.some((finding) => finding.level === 'warning')
                  return (
                    <li key={entry.id}>
                      <button
                        type="button"
                        onClick={() => viewHistory(entry)}
                        className={cn(
                          'w-full rounded-xl border p-3.5 text-left transition-colors hover:border-teal/50 hover:bg-teal-soft/40',
                          resultStamp === entry.id ? 'border-teal bg-teal-soft/50' : 'border-border bg-white'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm leading-snug font-bold text-navy">{entry.medicines.join(" + ")}</p>
                          <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-bold', dangerous ? 'bg-red-100 text-red-800' : warning ? 'bg-amber-100 text-amber-800' : 'bg-teal-soft text-teal-dark')}>
                            {dangerous ? 'Risk found' : warning ? 'Warning' : entry.result && entry.result.unverifiedPairs.length > 0 ? 'Unverified' : 'No finding'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(entry.createdAt))} · {entry.result?.findings.length ?? 0} finding{(entry.result?.findings.length ?? 0) === 1 ? '' : 's'}
                        </p>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
