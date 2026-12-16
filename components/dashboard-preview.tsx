import {
  Bell,
  Bot,
  Check,
  CircleAlert,
  Clock3,
  HeartPulse,
  LayoutDashboard,
  Pill,
  ShieldCheck,
  Volume2,
} from 'lucide-react'

const previewDoses = [
  { name: 'Metformin', dose: '500 mg', time: '8:00 AM', note: 'After food', state: 'taken' },
  { name: 'Amlodipine', dose: '5 mg', time: '8:00 AM', note: 'After food', state: 'taken' },
  { name: 'Paracetamol', dose: '650 mg', time: '1:00 PM', note: 'After food', state: 'next' },
  { name: 'Atorvastatin', dose: '10 mg', time: '9:00 PM', note: 'After dinner', state: 'later' },
]

const bars = [78, 100, 88, 100, 67, 100, 92]

export function DashboardPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[590px]">
      <div className="absolute -inset-4 -z-10 rounded-[2.2rem] bg-teal/10 blur-2xl" aria-hidden="true" />
      <div className="overflow-hidden rounded-[1.6rem] border border-white/70 bg-white shadow-[0_30px_80px_-30px_rgba(16,36,58,0.45)]">
        {/* App bar */}
        <div className="flex items-center justify-between border-b border-border bg-white px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-navy text-white">
              <ShieldCheck className="size-4" />
            </span>
            <span className="font-display text-sm font-bold text-navy">Last Mile Guardian</span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-2.5 py-1 text-[0.68rem] font-bold text-teal-dark">
            <span className="size-1.5 rounded-full bg-teal" /> Illustrative product preview
          </span>
        </div>

        <div className="flex bg-[#f5f8fa]">
          {/* Mini sidebar */}
          <aside className="hidden w-14 shrink-0 flex-col items-center gap-2 bg-navy py-4 sm:flex">
            {[LayoutDashboard, Pill, ShieldCheck, Bot, HeartPulse].map((Icon, index) => (
              <span
                key={index}
                className={`flex size-9 items-center justify-center rounded-xl ${
                  index === 0 ? 'bg-teal text-white' : 'text-white/45'
                }`}
              >
                <Icon className="size-[18px]" />
              </span>
            ))}
          </aside>

          <div className="min-w-0 flex-1 p-3.5 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[0.68rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">Tuesday, 16 December</p>
                <h3 className="mt-0.5 font-display text-lg font-extrabold text-navy sm:text-xl">Good morning, Lakshmi</h3>
              </div>
              <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-white text-muted-foreground">
                <Bell className="size-4" />
              </span>
            </div>

            {/* Summary cards */}
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-border bg-white p-3">
                <p className="text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">Today</p>
                <p className="mt-1 font-display text-xl font-extrabold text-navy">2<span className="text-sm font-semibold text-muted-foreground"> / 4</span></p>
                <p className="text-[0.68rem] text-muted-foreground">doses taken</p>
              </div>
              <div className="rounded-xl border border-border bg-white p-3">
                <p className="text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">7-day adherence</p>
                <p className="mt-1 font-display text-xl font-extrabold text-teal-dark">89%</p>
                <p className="text-[0.68rem] text-muted-foreground">from marked doses</p>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                <p className="text-[0.65rem] font-semibold tracking-wide text-red-700 uppercase">Safety alert</p>
                <p className="mt-1 font-display text-xl font-extrabold text-red-800">1</p>
                <p className="text-[0.68rem] text-red-700">needs review</p>
              </div>
            </div>

            <div className="mt-3 grid gap-3 md:grid-cols-[1.2fr_0.8fr]">
              {/* Today's schedule */}
              <div className="rounded-xl border border-border bg-white p-3.5">
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="text-sm font-bold text-navy">Today&apos;s medicines</p>
                  <span className="text-[0.68rem] font-semibold text-teal-dark">View all</span>
                </div>
                <ul className="space-y-2">
                  {previewDoses.map((dose) => (
                    <li key={dose.name} className="flex items-center gap-2.5 rounded-lg bg-[#f8fafc] px-2.5 py-2">
                      <span
                        className={`flex size-7 shrink-0 items-center justify-center rounded-full ${
                          dose.state === 'taken'
                            ? 'bg-teal text-white'
                            : dose.state === 'next'
                              ? 'border-2 border-teal bg-white text-teal'
                              : 'border border-border bg-white text-muted-foreground'
                        }`}
                      >
                        {dose.state === 'taken' ? <Check className="size-3.5" strokeWidth={3} /> : <Clock3 className="size-3.5" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.82rem] leading-tight font-bold text-navy">{dose.name}</span>
                        <span className="block truncate text-[0.68rem] text-muted-foreground">{dose.dose} · {dose.note}</span>
                      </span>
                      <span className="shrink-0 text-[0.68rem] font-semibold text-muted-foreground">{dose.time}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right column */}
              <div className="flex flex-col gap-3">
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
                  <div className="flex items-center gap-2 text-amber-900">
                    <CircleAlert className="size-4 shrink-0" />
                    <p className="text-xs font-bold">Possible interaction</p>
                  </div>
                  <p className="mt-1.5 text-[0.72rem] leading-snug text-amber-900/85">
                    Warfarin + Ibuprofen: higher bleeding risk. Ask your doctor before combining.
                  </p>
                  <p className="mt-2 inline-flex rounded-md bg-white/70 px-1.5 py-0.5 text-[0.62rem] font-bold text-amber-900">Source: FDA label warning</p>
                </div>
                <div className="flex-1 rounded-xl border border-border bg-white p-3.5">
                  <p className="text-xs font-bold text-navy">Weekly adherence</p>
                  <div className="mt-3 flex h-24 items-end gap-1.5">
                    {bars.map((height, index) => (
                      <span key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                        <span
                          className={`w-full rounded-t-md ${height >= 90 ? 'bg-teal' : height >= 70 ? 'bg-teal/55' : 'bg-amber-400'}`}
                          style={{ height: `${Math.round(height * 0.8)}%` }}
                        />
                        <span className="text-[0.55rem] font-semibold text-muted-foreground">{['M', 'T', 'W', 'T', 'F', 'S', 'S'][index]}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom actions */}
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-navy px-3 text-[0.72rem] font-bold text-white">
                <Check className="size-3.5" /> Mark next dose
              </span>
              <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-[0.72rem] font-bold text-navy">
                <Volume2 className="size-3.5" /> Read aloud
              </span>
              <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-[0.72rem] font-bold text-navy">
                <Bot className="size-3.5" /> Ask assistant
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Floating reminder card */}
      <div className="absolute -bottom-6 -left-3 hidden w-56 rounded-2xl border border-border bg-white p-3.5 shadow-[0_18px_40px_-18px_rgba(16,36,58,0.35)] sm:block lg:-left-10">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-teal-soft text-teal-dark">
            <Volume2 className="size-4" />
          </span>
          <div>
            <p className="text-xs font-bold text-navy">Voice reminder</p>
            <p className="text-[0.68rem] text-muted-foreground">English · తెలుగు</p>
          </div>
        </div>
        <p className="mt-2.5 text-[0.72rem] leading-snug text-muted-foreground">
          &ldquo;Take Metformin 500 mg after breakfast.&rdquo;
        </p>
      </div>
    </div>
  )
}
