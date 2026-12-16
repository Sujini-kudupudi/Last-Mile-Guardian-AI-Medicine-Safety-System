'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  CalendarDays,
  Clock3,
  Loader2,
  Moon,
  Pencil,
  Pill,
  Plus,
  RefreshCw,
  ScanLine,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  Utensils,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { MedicineFormDialog } from '@/components/medicine-form-dialog'
import { apiFetch } from '@/lib/client'
import { cn } from '@/lib/utils'
import { FOOD_LABELS, FREQUENCY_LABELS, SLOT_LABELS, type Medicine, type Slot } from '@/lib/types'

const SLOT_ICONS: Record<Slot, typeof Sun> = { morning: Sunrise, afternoon: Sun, evening: Sunset, night: Moon }

function formatDate(value: string | null) {
  if (!value) return 'No end date'
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`))
}

export default function MedicinesPage() {
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Medicine | null>(null)
  const [deleting, setDeleting] = useState<Medicine | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const load = useCallback(async () => {
    setError(null)
    try {
      const data = await apiFetch<{ medicines: Medicine[] }>('/api/medicines')
      setMedicines(data.medicines)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your medicines.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('new') === '1') {
      setEditing(null)
      setFormOpen(true)
      window.history.replaceState(null, '', '/dashboard/medicines')
    }
  }, [load])

  const openAdd = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (medicine: Medicine) => {
    setEditing(medicine)
    setFormOpen(true)
  }

  const handleSaved = (saved: Medicine) => {
    setMedicines((current) => {
      const exists = current.some((item) => item.id === saved.id)
      return exists ? current.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...current]
    })
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await apiFetch<{ ok: boolean }>(`/api/medicines/${deleting.id}`, { method: 'DELETE' })
      setMedicines((current) => current.filter((item) => item.id !== deleting.id))
      toast.success(`${deleting.name} removed`)
      setDeleting(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete this medicine.')
    } finally {
      setDeleteBusy(false)
    }
  }

  const activeCount = medicines.filter((medicine) => medicine.active).length

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-teal-dark">{activeCount} active · {medicines.length} total</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-navy sm:text-3xl">Your medicine list</h2>
          <p className="mt-2 max-w-2xl text-[0.98rem] text-muted-foreground">
            Keep every medicine accurate. Your daily schedule, adherence record, and safety checks all use these details.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/prescriptions" className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold text-navy hover:bg-teal-soft">
            <ScanLine className="size-4" /> Upload prescription
          </Link>
          <Button onClick={openAdd} className="h-11 rounded-xl bg-navy px-5 text-sm font-bold text-white hover:bg-navy/90">
            <Plus className="size-4" /> Add medicine
          </Button>
        </div>
      </section>

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2" aria-busy="true" aria-label="Loading medicines">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-56 animate-pulse rounded-2xl bg-white/70" />)}
        </div>
      ) : error ? (
        <div className="surface-card p-8 text-center">
          <XCircle className="mx-auto size-10 text-red-600" />
          <h3 className="mt-3 text-lg font-bold text-navy">Could not load your medicines</h3>
          <p className="mt-1 text-muted-foreground">{error}</p>
          <Button onClick={() => { setLoading(true); void load() }} className="mt-4 h-11 rounded-xl bg-navy font-bold text-white"><RefreshCw className="size-4" /> Try again</Button>
        </div>
      ) : medicines.length === 0 ? (
        <div className="surface-card p-8 text-center sm:p-12">
          <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><Pill className="size-8" /></span>
          <h3 className="mt-5 font-display text-2xl font-extrabold text-navy">No medicines added yet</h3>
          <p className="mx-auto mt-2 max-w-md text-[0.98rem] leading-relaxed text-muted-foreground">
            Add a medicine by hand, or upload a prescription photo and review the medicines that OCR finds. Nothing is saved until you confirm it.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button onClick={openAdd} className="h-12 rounded-xl bg-navy px-5 text-base font-bold text-white hover:bg-navy/90"><Plus className="size-4.5" /> Add your first medicine</Button>
            <Link href="/dashboard/prescriptions" className="inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-white px-5 text-base font-bold text-navy hover:bg-teal-soft"><ScanLine className="size-4.5" /> Upload prescription</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {medicines.map((medicine) => {
            const isActive = Boolean(medicine.active)
            const isAsNeeded = medicine.frequency === 'as_needed'
            return (
              <article key={medicine.id} className={cn('surface-card flex flex-col p-5 sm:p-6', !isActive && 'bg-[#f8fafc]')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-2xl', isActive ? 'bg-teal-soft text-teal-dark' : 'bg-muted text-muted-foreground')}>
                      <Pill className="size-5.5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-xl leading-tight font-extrabold text-navy">{medicine.name}</h3>
                      <p className="mt-0.5 text-sm font-semibold text-muted-foreground">
                        {medicine.dosage || 'Dose not specified'} · {FREQUENCY_LABELS[medicine.frequency]}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                    <span className={cn('rounded-full px-2.5 py-1 text-xs font-bold', isActive ? 'bg-teal-soft text-teal-dark' : 'bg-muted text-muted-foreground')}>
                      {isActive ? 'Active' : 'Inactive'}
                    </span>
                    {isAsNeeded && <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-800">When needed</span>}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {isAsNeeded ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#f1f5f8] px-2.5 py-1.5 text-xs font-bold text-navy"><Clock3 className="size-3.5" /> Not on a fixed schedule</span>
                  ) : (
                    medicine.timings.map((slot) => {
                      const Icon = SLOT_ICONS[slot]
                      return (
                        <span key={slot} className="inline-flex items-center gap-1.5 rounded-lg bg-[#f1f5f8] px-2.5 py-1.5 text-xs font-bold text-navy">
                          <Icon className="size-3.5 text-teal-dark" /> {SLOT_LABELS[slot]}
                        </span>
                      )
                    })
                  )}
                </div>

                <dl className="mt-4 grid gap-2.5 rounded-xl bg-[#f8fafc] p-3.5 text-sm sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <Utensils className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <div><dt className="text-xs font-semibold text-muted-foreground">Food</dt><dd className="font-semibold text-navy">{FOOD_LABELS[medicine.food]}</dd></div>
                  </div>
                  <div className="flex items-start gap-2">
                    <CalendarDays className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <div><dt className="text-xs font-semibold text-muted-foreground">Dates</dt><dd className="font-semibold text-navy">{formatDate(medicine.start_date)} → {formatDate(medicine.end_date)}</dd></div>
                  </div>
                </dl>

                {medicine.instructions && (
                  <p className="mt-3 rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-foreground/90">
                    <span className="font-bold text-navy">Instructions: </span>{medicine.instructions}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
                  <Button variant="outline" onClick={() => openEdit(medicine)} className="h-10 rounded-xl border-border px-3.5 text-sm font-bold text-navy hover:bg-teal-soft">
                    <Pencil className="size-4" /> Edit
                  </Button>
                  <Button variant="ghost" onClick={() => setDeleting(medicine)} className="h-10 rounded-xl px-3.5 text-sm font-bold text-red-700 hover:bg-red-50 hover:text-red-800">
                    <Trash2 className="size-4" /> Delete
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <MedicineFormDialog open={formOpen} onOpenChange={setFormOpen} medicine={editing} onSaved={handleSaved} />

      <Dialog open={Boolean(deleting)} onOpenChange={(value) => !value && !deleteBusy && setDeleting(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <span className="flex size-11 items-center justify-center rounded-xl bg-red-50 text-red-600"><AlertTriangle className="size-5" /></span>
            <DialogTitle className="mt-2 font-display text-xl font-extrabold text-navy">Delete {deleting?.name}?</DialogTitle>
            <DialogDescription className="leading-relaxed">
              This removes the medicine, its saved dose history, and its caregiver alerts. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleting(null)} disabled={deleteBusy} className="h-11 rounded-xl px-5 font-bold">Keep medicine</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteBusy} className="h-11 rounded-xl px-5 font-bold">
              {deleteBusy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Delete medicine
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
