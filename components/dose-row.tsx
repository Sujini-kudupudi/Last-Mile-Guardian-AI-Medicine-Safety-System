'use client'

import { Check, Clock3, Loader2, Moon, RotateCcw, Sun, Sunrise, Sunset, Utensils } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { apiFetch } from '@/lib/client'
import { FOOD_LABELS, SLOT_LABELS, type DoseItem, type Slot } from '@/lib/types'

const SLOT_ICON: Record<Slot, typeof Sun> = {
  morning: Sunrise,
  afternoon: Sun,
  evening: Sunset,
  night: Moon,
}

interface DoseRowProps {
  dose: DoseItem
  busy?: boolean
  onMarkTaken: (dose: DoseItem) => Promise<void>
  onUndo: (dose: DoseItem) => Promise<void>
  showDate?: boolean
  compact?: boolean
}

export function DoseRow({ dose, busy = false, onMarkTaken, onUndo, showDate = false, compact = false }: DoseRowProps) {
  const Icon = SLOT_ICON[dose.slot]
  const statusStyles =
    dose.status === 'taken'
      ? 'border-teal/25 bg-teal-soft/60'
      : dose.status === 'missed'
        ? 'border-red-200 bg-red-50/70'
        : 'border-border bg-white'
  const badgeStyles =
    dose.status === 'taken'
      ? 'bg-teal text-white'
      : dose.status === 'missed'
        ? 'bg-red-100 text-red-800'
        : 'bg-amber-50 text-amber-800'
  const badgeText = dose.status === 'taken' ? 'Taken' : dose.status === 'missed' ? 'Missed' : 'Upcoming'
  const dateLabel = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(`${dose.date}T12:00:00Z`)
  )

  const handleMark = async () => {
    try {
      await onMarkTaken(dose)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not mark this dose.')
    }
  }

  const handleUndo = async () => {
    try {
      await onUndo(dose)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not undo this dose.')
    }
  }

  return (
    <div className={cn('rounded-2xl border transition-colors', compact ? 'p-3.5' : 'p-4', statusStyles)}>
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'flex shrink-0 items-center justify-center rounded-xl',
            compact ? 'size-9' : 'size-11',
            dose.status === 'taken' ? 'bg-teal text-white' : dose.status === 'missed' ? 'bg-red-100 text-red-700' : 'bg-[#eef4f7] text-navy'
          )}
        >
          {dose.status === 'taken' ? <Check className="size-5" strokeWidth={3} /> : <Icon className={compact ? 'size-4.5' : 'size-5'} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
            <div className="min-w-0">
              <h3 className={cn('leading-tight font-bold text-navy', compact ? 'text-[0.95rem]' : 'text-base sm:text-[1.05rem]')}>
                {dose.medicineName}
                {dose.dosage ? <span className="ml-1.5 font-semibold text-muted-foreground">{dose.dosage}</span> : null}
              </h3>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="size-3.5" /> {SLOT_LABELS[dose.slot]}, {dose.time}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Utensils className="size-3.5" /> {FOOD_LABELS[dose.food]}
                </span>
                {showDate && <span className="font-semibold text-navy">{dateLabel}</span>}
              </p>
              {dose.instructions && !compact && (
                <p className="mt-2 rounded-lg bg-white/70 px-3 py-2 text-sm leading-relaxed text-foreground/85">{dose.instructions}</p>
              )}
            </div>
            <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-xs font-bold', badgeStyles)}>{badgeText}</span>
          </div>

          {!compact && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {dose.status !== 'taken' ? (
                <Button
                  type="button"
                  onClick={handleMark}
                  disabled={busy}
                  className="h-10 rounded-xl bg-navy px-4 text-sm font-bold text-white hover:bg-navy/90"
                >
                  {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                  Mark as taken
                </Button>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-dark">
                    <Check className="size-4" /> Taken
                    {dose.takenAt ? ` at ${new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date(dose.takenAt))}` : ''}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleUndo}
                    disabled={busy}
                    className="h-9 rounded-lg px-3 text-sm font-semibold text-muted-foreground hover:bg-white hover:text-navy"
                  >
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-3.5" />} Undo
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** Utility for pages that need to call the dose API directly. */
export async function markDoseTaken(dose: DoseItem) {
  return apiFetch<{ ok: boolean }>('/api/doses', {
    method: 'POST',
    body: JSON.stringify({ medicineId: dose.medicineId, date: dose.date, slot: dose.slot }),
  })
}

export async function undoDoseTaken(dose: DoseItem) {
  const params = new URLSearchParams({ medicineId: dose.medicineId, date: dose.date, slot: dose.slot })
  return apiFetch<{ ok: boolean }>(`/api/doses?${params.toString()}`, { method: 'DELETE' })
}
