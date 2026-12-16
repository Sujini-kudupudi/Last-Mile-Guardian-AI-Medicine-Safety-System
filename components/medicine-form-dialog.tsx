'use client'

import { useEffect, useState } from 'react'
import { Loader2, Moon, Save, Sun, Sunrise, Sunset } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { apiFetch } from '@/lib/client'
import { cn } from '@/lib/utils'
import { FREQUENCY_LABELS, FOOD_LABELS, SLOTS, SLOT_LABELS, type FoodTiming, type Frequency, type Medicine, type Slot } from '@/lib/types'

const SLOT_ICONS = { morning: Sunrise, afternoon: Sun, evening: Sunset, night: Moon } as const

interface MedicineFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  medicine: Medicine | null
  onSaved: (medicine: Medicine) => void
}

function localToday(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10)
}

export function MedicineFormDialog({ open, onOpenChange, medicine, onSaved }: MedicineFormDialogProps) {
  const [name, setName] = useState('')
  const [dosage, setDosage] = useState('')
  const [frequency, setFrequency] = useState<Frequency>('daily')
  const [timings, setTimings] = useState<Slot[]>(['morning'])
  const [food, setFood] = useState<FoodTiming>('after')
  const [instructions, setInstructions] = useState('')
  const [startDate, setStartDate] = useState(localToday())
  const [endDate, setEndDate] = useState('')
  const [active, setActive] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (medicine) {
      setName(medicine.name)
      setDosage(medicine.dosage)
      setFrequency(medicine.frequency)
      setTimings(medicine.timings)
      setFood(medicine.food)
      setInstructions(medicine.instructions)
      setStartDate(medicine.start_date)
      setEndDate(medicine.end_date ?? '')
      setActive(Boolean(medicine.active))
    } else {
      setName('')
      setDosage('')
      setFrequency('daily')
      setTimings(['morning'])
      setFood('after')
      setInstructions('')
      setStartDate(localToday())
      setEndDate('')
      setActive(true)
    }
  }, [open, medicine])

  const toggleTiming = (slot: Slot) => {
    setTimings((current) => (current.includes(slot) ? current.filter((item) => item !== slot) : [...current, slot]))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    if (!name.trim()) {
      setError('Enter the medicine name.')
      return
    }
    if (frequency !== 'as_needed' && timings.length === 0) {
      setError('Choose at least one time of day, or set the frequency to “Only when needed”.')
      return
    }
    if (endDate && endDate < startDate) {
      setError('The end date must be on or after the start date.')
      return
    }
    const payload = {
      name: name.trim(),
      dosage: dosage.trim(),
      frequency,
      timings: frequency === 'as_needed' ? [] : SLOTS.filter((slot) => timings.includes(slot)),
      food,
      instructions: instructions.trim(),
      startDate,
      endDate: endDate || null,
      active,
    }
    setSaving(true)
    try {
      const response = medicine
        ? await apiFetch<{ medicine: Medicine }>(`/api/medicines/${medicine.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        : await apiFetch<{ medicine: Medicine }>('/api/medicines', { method: 'POST', body: JSON.stringify(payload) })
      toast.success(medicine ? `${response.medicine.name} updated` : `${response.medicine.name} added`)
      onSaved(response.medicine)
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this medicine.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(value) => !saving && onOpenChange(value)}>
      <DialogContent className="max-h-[92vh] gap-0 overflow-y-auto rounded-2xl border-border p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-border px-5 py-5 text-left sm:px-6">
          <DialogTitle className="font-display text-xl font-extrabold text-navy">
            {medicine ? 'Edit medicine' : 'Add a medicine'}
          </DialogTitle>
          <DialogDescription>
            {medicine ? 'Change the details below, then save.' : 'Enter the details exactly as written on your prescription or medicine label.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 px-5 py-5 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-[1.5fr_1fr]">
            <div>
              <label htmlFor="med-name" className="field-label">Medicine name <span className="text-red-600">*</span></label>
              <input id="med-name" value={name} onChange={(event) => setName(event.target.value)} className="field-input" placeholder="e.g. Metformin" maxLength={100} required autoComplete="off" />
            </div>
            <div>
              <label htmlFor="med-dosage" className="field-label">Dose / strength</label>
              <input id="med-dosage" value={dosage} onChange={(event) => setDosage(event.target.value)} className="field-input" placeholder="e.g. 500 mg or 1 tablet" maxLength={60} autoComplete="off" />
            </div>
          </div>

          <div>
            <label htmlFor="med-frequency" className="field-label">How often?</label>
            <select id="med-frequency" value={frequency} onChange={(event) => setFrequency(event.target.value as Frequency)} className="field-select">
              {(Object.keys(FREQUENCY_LABELS) as Frequency[]).map((key) => (
                <option key={key} value={key}>{FREQUENCY_LABELS[key]}</option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {frequency === 'alternate_days' && 'Doses fall every other day, starting from the start date.'}
              {frequency === 'weekly' && 'Doses fall on the same weekday as the start date.'}
              {frequency === 'as_needed' && 'Only-when-needed medicines are kept in your list but are not counted as scheduled doses.'}
              {frequency === 'daily' && 'Doses appear every day from the start date to the end date.'}
            </p>
          </div>

          <fieldset disabled={frequency === 'as_needed'} className={cn(frequency === 'as_needed' && 'opacity-55')}>
            <legend className="field-label">Time of day {frequency !== 'as_needed' && <span className="text-red-600">*</span>}</legend>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SLOTS.map((slot) => {
                const Icon = SLOT_ICONS[slot]
                const selected = timings.includes(slot)
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleTiming(slot)}
                    aria-pressed={selected}
                    disabled={frequency === 'as_needed'}
                    className={cn(
                      'flex flex-col items-start gap-1.5 rounded-xl border-2 px-3.5 py-3 text-left transition-colors',
                      selected ? 'border-teal bg-teal-soft text-teal-dark' : 'border-border bg-white text-muted-foreground hover:border-teal/40'
                    )}
                  >
                    <Icon className="size-5" />
                    <span className="text-sm font-bold">{SLOT_LABELS[slot]}</span>
                    <span className="text-[0.7rem] font-medium opacity-75">{{ morning: '8:00 AM', afternoon: '1:00 PM', evening: '6:00 PM', night: '9:00 PM' }[slot]}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="med-food" className="field-label">Food instruction</label>
              <select id="med-food" value={food} onChange={(event) => setFood(event.target.value as FoodTiming)} className="field-select">
                {(Object.keys(FOOD_LABELS) as FoodTiming[]).map((key) => (
                  <option key={key} value={key}>{FOOD_LABELS[key]}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col justify-end">
              <div className="flex h-12 items-center justify-between gap-3 rounded-xl border border-border bg-[#f8fafc] px-3.5">
                <label htmlFor="med-active" className="text-sm font-semibold text-navy">Active in my plan</label>
                <Switch id="med-active" checked={active} onCheckedChange={setActive} aria-label="Medicine is active" />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="med-start" className="field-label">Start date <span className="text-red-600">*</span></label>
              <input id="med-start" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="field-input" required />
            </div>
            <div>
              <label htmlFor="med-end" className="field-label">End date <span className="font-normal text-muted-foreground">(optional)</span></label>
              <input id="med-end" type="date" value={endDate} min={startDate} onChange={(event) => setEndDate(event.target.value)} className="field-input" />
            </div>
          </div>

          <div>
            <label htmlFor="med-instructions" className="field-label">Special instructions <span className="font-normal text-muted-foreground">(optional)</span></label>
            <textarea
              id="med-instructions"
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              rows={3}
              maxLength={500}
              className="field-input h-auto min-h-24 py-3"
              placeholder="e.g. Take with a full glass of water. Do not crush."
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-semibold text-red-800">{error}</p>
          )}

          <DialogFooter className="gap-2 pt-1 sm:gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving} className="h-11 rounded-xl px-5 font-bold">
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="h-11 rounded-xl bg-navy px-5 font-bold text-white hover:bg-navy/90">
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {saving ? 'Saving…' : medicine ? 'Save changes' : 'Add medicine'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
