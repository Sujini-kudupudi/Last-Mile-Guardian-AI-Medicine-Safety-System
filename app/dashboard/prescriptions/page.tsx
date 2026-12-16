'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  FileImage,
  FileText,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  ScanLine,
  Sparkles,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { apiFetch } from '@/lib/client'
import { cn } from '@/lib/utils'
import type { ExtractedMedicine } from '@/lib/prescription-parser'
import { FREQUENCY_LABELS, FOOD_LABELS, SLOTS, SLOT_LABELS, type FoodTiming, type Frequency, type Slot } from '@/lib/types'

interface SavedPrescription {
  id: string
  file_name: string
  file_type: string
  extracted_text: string
  confidence: number
  status: string
  created_at: string
  medicines: Array<{ id: string; name: string; dosage: string }>
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/bmp']
const MAX_MB = 10

function emptyMedicine(): ExtractedMedicine {
  return { name: '', dosage: '', frequency: 'daily', timings: ['morning'], food: 'after', instructions: '' }
}

export default function PrescriptionsPage() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [extractedText, setExtractedText] = useState('')
  const [medicines, setMedicines] = useState<ExtractedMedicine[]>([])
  const [confidence, setConfidence] = useState<number | null>(null)
  const [ocrProgress, setOcrProgress] = useState<number | null>(null)
  const [ocrBusy, setOcrBusy] = useState(false)
  const [parsing, setParsing] = useState(false)
  const [hasParsed, setHasParsed] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [history, setHistory] = useState<SavedPrescription[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const isPdf = file?.type === 'application/pdf'

  const loadHistory = useCallback(async () => {
    setHistoryError(null)
    try {
      const data = await apiFetch<{ prescriptions: SavedPrescription[] }>('/api/prescriptions')
      setHistory(data.prescriptions)
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : 'Could not load saved prescriptions.')
    } finally {
      setHistoryLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadHistory()
  }, [loadHistory])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const resetWorkflow = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(null)
    setPreviewUrl(null)
    setExtractedText('')
    setMedicines([])
    setConfidence(null)
    setOcrProgress(null)
    setHasParsed(false)
    setConfirmed(false)
    setError(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  const acceptFile = (candidate: File) => {
    setError(null)
    const validType = IMAGE_TYPES.includes(candidate.type) || candidate.type === 'application/pdf'
    if (!validType) {
      setError('Please choose a JPG, PNG, WebP, BMP image, or a PDF file.')
      return
    }
    if (candidate.size > MAX_MB * 1024 * 1024) {
      setError(`This file is larger than ${MAX_MB} MB. Please choose a smaller file.`)
      return
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    const url = URL.createObjectURL(candidate)
    setFile(candidate)
    setPreviewUrl(url)
    setExtractedText('')
    setMedicines([])
    setConfidence(null)
    setOcrProgress(null)
    setHasParsed(false)
    setConfirmed(false)
  }

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault()
    setDragging(false)
    const dropped = event.dataTransfer.files?.[0]
    if (dropped) acceptFile(dropped)
  }

  const handleOcr = async () => {
    if (!file || !previewUrl) return
    setError(null)
    if (isPdf) {
      setError('Reading text directly from PDF files is not available. Type or paste the prescription text below, then select “Find medicine details”.')
      return
    }
    setOcrBusy(true)
    setOcrProgress(0)
    setMedicines([])
    setHasParsed(false)
    try {
      const { createWorker } = await import('tesseract.js')
      const worker = await createWorker('eng', 1, {
        logger: (message: { status: string; progress: number }) => {
          if (message.status === 'recognizing text') {
            setOcrProgress(Math.max(1, Math.min(100, Math.round(message.progress * 100))))
          }
        },
      })
      try {
        const result = await worker.recognize(file)
        const text = (result.data.text || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
        setExtractedText(text)
        setConfidence(Math.round(result.data.confidence || 0))
        if (text.length < 3) {
          setError('No readable text was found in this image. Try a clearer, brighter photo, or type the details below.')
        } else {
          toast.success('Text extracted. Check it for errors before continuing.')
        }
      } finally {
        await worker.terminate()
      }
    } catch (err) {
      console.error('OCR failed', err)
      setError('The OCR engine could not read this image. Check your internet connection, or type the prescription text below and continue.')
    } finally {
      setOcrBusy(false)
      setOcrProgress(null)
    }
  }

  const handleParse = async () => {
    setError(null)
    if (extractedText.trim().length < 3) {
      setError('Add or extract some prescription text first.')
      return
    }
    setParsing(true)
    try {
      const data = await apiFetch<{ medicines: ExtractedMedicine[]; confidence: number; mode: string; aiFallback?: boolean }>(
        '/api/prescriptions/parse',
        { method: 'POST', body: JSON.stringify({ text: extractedText }) }
      )
      setMedicines(data.medicines.length > 0 ? data.medicines : [emptyMedicine()])
      if (typeof data.confidence === 'number' && data.confidence > 0) setConfidence(data.confidence)
      setHasParsed(true)
      setConfirmed(false)
      if (data.medicines.length === 0) {
        toast.info('No medicine names were detected. Add the details by hand in the form below.')
      } else {
        toast.success(`Found ${data.medicines.length} possible medicine${data.medicines.length === 1 ? '' : 's'}. Check every field before saving.`)
      }
      if (data.aiFallback) toast.info('The AI reader was unavailable, so the local text reader was used.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not extract medicine details.')
    } finally {
      setParsing(false)
    }
  }

  const updateMedicine = (index: number, patch: Partial<ExtractedMedicine>) => {
    setMedicines((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)))
  }

  const toggleTiming = (index: number, slot: Slot) => {
    setMedicines((current) =>
      current.map((item, itemIndex) => {
        if (itemIndex !== index) return item
        const timings = item.timings.includes(slot) ? item.timings.filter((value) => value !== slot) : [...item.timings, slot]
        return { ...item, timings }
      })
    )
  }

  const validateForSave = (): string | null => {
    if (!file) return 'Choose a prescription file first.'
    if (!extractedText.trim()) return 'Prescription text is required so the record has a source.'
    if (medicines.length === 0) return 'Find or add at least one medicine before saving.'
    for (let index = 0; index < medicines.length; index++) {
      const item = medicines[index]
      if (!item.name.trim()) return `Medicine ${index + 1} needs a name.`
      if (item.frequency !== 'as_needed' && item.timings.length === 0) return `Choose at least one time of day for ${item.name}.`
    }
    if (!confirmed) return 'Please tick the confirmation box to show you checked the details.'
    return null
  }

  const handleSave = async () => {
    const validationError = validateForSave()
    if (validationError) {
      setError(validationError)
      return
    }
    if (!file) return
    setError(null)
    setSaving(true)
    try {
      await apiFetch<{ id: string }>('/api/prescriptions', {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          fileType: file.type || 'application/octet-stream',
          extractedText: extractedText.trim(),
          confidence: confidence ?? 0,
          medicines: medicines.map((item) => ({
            name: item.name.trim(),
            dosage: item.dosage.trim(),
            frequency: item.frequency,
            timings: item.frequency === 'as_needed' ? [] : SLOTS.filter((slot) => item.timings.includes(slot)),
            food: item.food,
            instructions: item.instructions.trim(),
          })),
        }),
      })
      toast.success(`${medicines.length} medicine${medicines.length === 1 ? '' : 's'} added to your plan after your review.`)
      resetWorkflow()
      await loadHistory()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this prescription.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <section>
        <h2 className="font-display text-2xl font-extrabold text-navy sm:text-3xl">Upload a prescription</h2>
        <p className="mt-2 max-w-3xl text-[0.98rem] leading-relaxed text-muted-foreground">
          Add a clear photo or PDF. OCR reads text on your device, then you check every medicine detail before anything is saved.
          OCR can make mistakes, so extracted details are never treated as medically verified.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="min-w-0 space-y-5">
          {/* Step 1: file */}
          <section className="surface-card p-5 sm:p-6" aria-labelledby="rx-step-1">
            <div className="flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">1</span>
              <h2 id="rx-step-1" className="font-display text-lg font-extrabold text-navy">Choose your prescription file</h2>
            </div>

            {!file ? (
              <div
                onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
                onDragLeave={(event) => { event.preventDefault(); setDragging(false) }}
                onDrop={handleDrop}
                className={cn(
                  'mt-4 rounded-2xl border-2 border-dashed p-8 text-center transition-colors sm:p-10',
                  dragging ? 'border-teal bg-teal-soft' : 'border-border bg-[#f8fafc]'
                )}
              >
                <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-white text-teal-dark shadow-sm"><Upload className="size-6" /></span>
                <p className="mt-4 text-lg font-bold text-navy">Drag and drop your file here</p>
                <p className="mt-1 text-sm text-muted-foreground">JPG, PNG, WebP, BMP, or PDF · up to {MAX_MB} MB</p>
                <Button type="button" onClick={() => inputRef.current?.click()} className="mt-5 h-11 rounded-xl bg-navy px-5 text-sm font-bold text-white hover:bg-navy/90">
                  <FileImage className="size-4" /> Choose file
                </Button>
                <input
                  ref={inputRef}
                  id="rx-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/bmp,application/pdf"
                  className="sr-only"
                  onChange={(event) => {
                    const selected = event.target.files?.[0]
                    if (selected) acceptFile(selected)
                  }}
                />
              </div>
            ) : (
              <div className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-[#f8fafc] px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal-dark">
                      {isPdf ? <FileText className="size-5" /> : <FileImage className="size-5" />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-navy">{file.name}</p>
                      <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(0)} KB · {isPdf ? 'PDF document' : 'Image'}</p>
                    </div>
                  </div>
                  <Button type="button" variant="ghost" onClick={resetWorkflow} className="h-9 rounded-lg px-3 text-sm font-bold text-muted-foreground hover:bg-white hover:text-red-700">
                    <X className="size-4" /> Remove
                  </Button>
                </div>

                <div className="mt-4 flex min-h-56 items-center justify-center overflow-hidden rounded-2xl border border-border bg-[#eef3f6]">
                  {isPdf ? (
                    previewUrl && (
                      <iframe src={previewUrl} title={`Preview of ${file.name}`} className="h-[420px] w-full bg-white" />
                    )
                  ) : (
                    previewUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={previewUrl} alt={`Preview of ${file.name}`} className="mx-auto max-h-[420px] w-auto object-contain" />
                    )
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button type="button" onClick={handleOcr} disabled={ocrBusy || isPdf} className="h-12 rounded-xl bg-teal px-5 text-sm font-bold text-white hover:bg-teal-dark">
                    {ocrBusy ? <Loader2 className="size-4.5 animate-spin" /> : <ScanLine className="size-4.5" />}
                    {ocrBusy ? 'Reading image…' : extractedText ? 'Read image again' : 'Read text from image'}
                  </Button>
                  {extractedText && !ocrBusy && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-dark"><CheckCircle2 className="size-4" /> Text extracted</span>
                  )}
                  <Button type="button" variant="outline" onClick={() => inputRef.current?.click()} disabled={ocrBusy} className="h-12 rounded-xl px-4 text-sm font-bold">
                    Change file
                  </Button>
                  <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/bmp,application/pdf" className="sr-only" onChange={(event) => { const selected = event.target.files?.[0]; if (selected) acceptFile(selected) }} />
                </div>

                {ocrBusy && (
                  <div className="mt-4 rounded-xl border border-teal/25 bg-teal-soft/60 p-3.5">
                    <div className="flex items-center justify-between text-sm font-bold text-teal-dark">
                      <span>Reading text from your image on this device…</span>
                      <span>{ocrProgress ?? 0}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={ocrProgress ?? 0} aria-valuemin={0} aria-valuemax={100} aria-label="OCR progress">
                      <div className="h-full rounded-full bg-teal transition-[width] duration-300" style={{ width: `${ocrProgress ?? 3}%` }} />
                    </div>
                    <p className="mt-2 text-xs text-teal-dark/80">The first run downloads the English text reader. The image stays in your browser.</p>
                  </div>
                )}

                {isPdf && (
                  <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-relaxed text-amber-900">
                    <Info className="mt-0.5 size-4.5 shrink-0" /> PDF reading is not available in the browser. Preview the PDF above, then type or paste the medicine lines into the text box in step 2.
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Step 2: text */}
          <section className="surface-card p-5 sm:p-6" aria-labelledby="rx-step-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex size-8 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">2</span>
                <h2 id="rx-step-2" className="font-display text-lg font-extrabold text-navy">Check the prescription text</h2>
              </div>
              {confidence !== null && (
                <span className="rounded-full border border-border bg-[#f8fafc] px-2.5 py-1 text-xs font-bold text-muted-foreground">
                  Reading confidence: {confidence}% (not medically verified)
                </span>
              )}
            </div>
            <label htmlFor="rx-text" className="mt-4 block text-sm text-muted-foreground">
              The text below comes from OCR or from you. Fix any wrong medicine names, strengths, or timings before extracting details.
            </label>
            <textarea
              id="rx-text"
              value={extractedText}
              onChange={(event) => setExtractedText(event.target.value)}
              rows={5}
              maxLength={6000}
              className="field-input mt-2 h-auto min-h-32 py-3 font-mono text-[0.92rem] leading-relaxed"
              placeholder={'Example:\nTab. Metformin 500 mg  1-0-1  after food\nTab. Amlodipine 5 mg  1-0-0  after food'}
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button type="button" onClick={handleParse} disabled={parsing || extractedText.trim().length < 3} className="h-12 rounded-xl bg-navy px-5 text-sm font-bold text-white hover:bg-navy/90">
                {parsing ? <Loader2 className="size-4.5 animate-spin" /> : <Sparkles className="size-4.5" />}
                {parsing ? 'Finding medicine details…' : 'Find medicine details'}
              </Button>
              <span className="text-xs text-muted-foreground">Suggestions only. You can edit every field next.</span>
            </div>
          </section>

          {/* Step 3: review */}
          {hasParsed && (
            <section className="surface-card p-5 sm:p-6" aria-labelledby="rx-step-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-8 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">3</span>
                  <h2 id="rx-step-3" className="font-display text-lg font-extrabold text-navy">Review and edit each medicine</h2>
                </div>
                <Button type="button" variant="outline" onClick={() => setMedicines((current) => [...current, emptyMedicine()])} className="h-10 rounded-xl px-3.5 text-sm font-bold">
                  <Plus className="size-4" /> Add another
                </Button>
              </div>

              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
                <AlertTriangle className="mt-0.5 size-4.5 shrink-0" />
                <span>These details were read by software. Compare them with your original prescription or medicine pack. Correct anything that is wrong or missing.</span>
              </div>

              <div className="mt-5 space-y-4">
                {medicines.map((medicine, index) => (
                  <div key={index} className="rounded-2xl border border-border bg-[#f8fafc] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold tracking-wide text-teal-dark uppercase">Medicine {index + 1}</p>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setMedicines((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                        className="h-9 rounded-lg px-2.5 text-sm font-bold text-red-700 hover:bg-red-50"
                        aria-label={`Remove medicine ${index + 1}`}
                      >
                        <Trash2 className="size-4" /> Remove
                      </Button>
                    </div>

                    <div className="mt-3 grid gap-3.5 sm:grid-cols-[1.5fr_1fr]">
                      <div>
                        <label htmlFor={`rx-name-${index}`} className="field-label">Medicine name <span className="text-red-600">*</span></label>
                        <input id={`rx-name-${index}`} value={medicine.name} onChange={(event) => updateMedicine(index, { name: event.target.value })} className="field-input" maxLength={100} placeholder="e.g. Metformin" />
                      </div>
                      <div>
                        <label htmlFor={`rx-dosage-${index}`} className="field-label">Dose / strength</label>
                        <input id={`rx-dosage-${index}`} value={medicine.dosage} onChange={(event) => updateMedicine(index, { dosage: event.target.value })} className="field-input" maxLength={60} placeholder="e.g. 500 mg" />
                      </div>
                    </div>

                    <div className="mt-3.5 grid gap-3.5 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`rx-frequency-${index}`} className="field-label">How often?</label>
                        <select id={`rx-frequency-${index}`} value={medicine.frequency} onChange={(event) => updateMedicine(index, { frequency: event.target.value as Frequency })} className="field-select">
                          {(Object.keys(FREQUENCY_LABELS) as Frequency[]).map((key) => <option key={key} value={key}>{FREQUENCY_LABELS[key]}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`rx-food-${index}`} className="field-label">Food instruction</label>
                        <select id={`rx-food-${index}`} value={medicine.food} onChange={(event) => updateMedicine(index, { food: event.target.value as FoodTiming })} className="field-select">
                          {(Object.keys(FOOD_LABELS) as FoodTiming[]).map((key) => <option key={key} value={key}>{FOOD_LABELS[key]}</option>)}
                        </select>
                      </div>
                    </div>

                    <fieldset className={cn('mt-3.5', medicine.frequency === 'as_needed' && 'opacity-55')} disabled={medicine.frequency === 'as_needed'}>
                      <legend className="field-label">Time of day {medicine.frequency !== 'as_needed' && <span className="text-red-600">*</span>}</legend>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {SLOTS.map((slot) => {
                          const selected = medicine.timings.includes(slot)
                          return (
                            <button
                              key={slot}
                              type="button"
                              aria-pressed={selected}
                              disabled={medicine.frequency === 'as_needed'}
                              onClick={() => toggleTiming(index, slot)}
                              className={cn(
                                'rounded-xl border-2 px-3.5 py-2 text-sm font-bold transition-colors',
                                selected ? 'border-teal bg-teal-soft text-teal-dark' : 'border-border bg-white text-muted-foreground hover:border-teal/40'
                              )}
                            >
                              {SLOT_LABELS[slot]}
                            </button>
                          )
                        })}
                      </div>
                    </fieldset>

                    <div className="mt-3.5">
                      <label htmlFor={`rx-instructions-${index}`} className="field-label">Special instructions</label>
                      <input id={`rx-instructions-${index}`} value={medicine.instructions} onChange={(event) => updateMedicine(index, { instructions: event.target.value })} className="field-input" maxLength={500} placeholder="e.g. Take with a full glass of water" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-2xl border border-teal/30 bg-teal-soft/50 p-4">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="rx-confirm"
                    checked={confirmed}
                    onCheckedChange={(value) => setConfirmed(value === true)}
                    className="mt-0.5 size-5 border-teal/60 bg-white data-[state=checked]:bg-teal-dark"
                  />
                  <label htmlFor="rx-confirm" className="cursor-pointer text-sm leading-relaxed font-semibold text-navy">
                    I have compared these details with my original prescription or medicine pack and I confirm they are correct to the best of my knowledge.
                  </label>
                </div>
              </div>

              {error && (
                <p id="rx-save-error" role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-semibold text-red-800">
                  <XCircle className="mt-0.5 size-4.5 shrink-0" /> {error}
                </p>
              )}

              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button type="button" onClick={handleSave} disabled={saving || !confirmed} className="h-12 rounded-xl bg-navy px-6 text-base font-bold text-white hover:bg-navy/90">
                  {saving ? <Loader2 className="size-5 animate-spin" /> : <CheckCircle2 className="size-5" />}
                  {saving ? 'Saving…' : `Confirm and save ${medicines.length} medicine${medicines.length === 1 ? '' : 's'}`}
                </Button>
                <Button type="button" variant="ghost" onClick={resetWorkflow} disabled={saving} className="h-12 rounded-xl px-4 font-bold text-muted-foreground">Cancel</Button>
              </div>
            </section>
          )}

          {error && !hasParsed && (
            <p role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-semibold text-red-800">
              <XCircle className="mt-0.5 size-4.5 shrink-0" /> {error}
            </p>
          )}
        </div>

        {/* Right column */}
        <div className="min-w-0 space-y-5">
          <section className="surface-card p-5 sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-navy">How your file is handled</h2>
            <ul className="mt-4 space-y-3.5 text-sm leading-relaxed text-muted-foreground">
              <li className="flex gap-3"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-teal" /><span><strong className="text-navy">The image stays in your browser.</strong> OCR runs on this device. The image file is not uploaded.</span></li>
              <li className="flex gap-3"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-teal" /><span><strong className="text-navy">Nothing saves until you confirm.</strong> You edit the suggested details and tick the confirmation box.</span></li>
              <li className="flex gap-3"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-teal" /><span><strong className="text-navy">Only confirmed data is stored.</strong> Your account stores the file name, extracted text, reading confidence, and the medicines you approved.</span></li>
              <li className="flex gap-3"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-teal" /><span><strong className="text-navy">OCR is not verification.</strong> Software can misread a drug name or strength. Always compare with the pack.</span></li>
            </ul>
          </section>

          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-extrabold text-navy">Saved prescriptions</h2>
              <Button type="button" variant="ghost" onClick={() => void loadHistory()} className="h-9 rounded-lg px-2.5 text-xs font-bold text-muted-foreground" aria-label="Refresh saved prescriptions">
                <RefreshCw className="size-4" />
              </Button>
            </div>
            {historyLoading ? (
              <div className="mt-4 space-y-3">{[0, 1].map((item) => <div key={item} className="h-20 animate-pulse rounded-xl bg-muted" />)}</div>
            ) : historyError ? (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">{historyError}</p>
            ) : history.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-border bg-[#f8fafc] px-4 py-5 text-sm text-muted-foreground">No prescriptions saved yet. Confirmed uploads will appear here.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {history.map((item) => (
                  <li key={item.id} className="rounded-xl border border-border bg-[#f8fafc] p-3.5">
                    <div className="flex items-start gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-teal-dark"><FileText className="size-4" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-navy">{item.file_name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(item.created_at))}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                          {(item.medicines ?? []).map((medicine) => `${medicine.name}${medicine.dosage ? ` ${medicine.dosage}` : ''}`).join(', ') || 'No medicines listed'}
                        </p>
                      </div>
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
