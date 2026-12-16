import Link from 'next/link'
import {
  ArrowRight,
  BellRing,
  Bot,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  HeartHandshake,
  Languages,
  LockKeyhole,
  MessageCircleQuestion,
  Pill,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRound,
  Volume2,
} from 'lucide-react'
import { getCurrentUser } from '@/lib/auth'
import { PublicHeader } from '@/components/public-header'
import { SiteFooter } from '@/components/site-footer'
import { DashboardPreview } from '@/components/dashboard-preview'
import { Button } from '@/components/ui/button'

const steps = [
  {
    number: '01',
    icon: Pill,
    title: 'Add your medicines',
    text: 'Type them in, or upload a prescription photo. OCR reads the text on your device, then you check and edit every detail before saving.',
  },
  {
    number: '02',
    icon: ShieldCheck,
    title: 'Check for known risks',
    text: 'Run a safety check on two or more medicines. You see verified warnings with the source. Pairs we cannot verify are clearly marked.',
  },
  {
    number: '03',
    icon: CalendarCheck2,
    title: 'Follow a clear daily plan',
    text: 'See morning, afternoon, evening, and night doses. Mark each dose as taken. Read your instructions aloud in English or Telugu.',
  },
  {
    number: '04',
    icon: HeartHandshake,
    title: 'Keep your caregiver in the loop',
    text: 'Save a caregiver contact. Missed doses appear in a shared review list. The app does not claim to send SMS or email unless a service is connected.',
  },
]

const faqs = [
  {
    q: 'Is Last Mile Guardian a replacement for my doctor or pharmacist?',
    a: 'No. It is a safety and organisation aid. It helps you follow your plan, spot known interaction risks, and keep records. It does not diagnose illness, prescribe medicine, or change your dose. Always confirm with your clinician or pharmacist.',
  },
  {
    q: 'How do you decide whether two medicines interact?',
    a: 'The Safety Checker uses a built-in curated dataset of well-documented interactions, with the source named for each entry. If a pair is not in the dataset, the app says it could not verify it. It never labels an unknown pair as safe.',
  },
  {
    q: 'What happens to my prescription photo?',
    a: 'The image stays in your browser for preview and text reading. The app does not upload the image file to the server. After you check the extracted details, only the text and the medicines you confirm are saved to your account.',
  },
  {
    q: 'Does the AI assistant give medical diagnoses?',
    a: 'No. The assistant answers from your saved medicine data and the verified dataset. It shows its sources. If a general AI service is connected, it is instructed not to diagnose or prescribe. Without an API key, it still works for schedule, adherence, missed-dose, and verified interaction questions.',
  },
  {
    q: 'Will my caregiver get an automatic message when I miss a dose?',
    a: 'Only if a real notification service is connected. In this version, missed doses are recorded in a caregiver alert list that you can review together. The interface states clearly that no message has been sent.',
  },
  {
    q: 'Can I use Last Mile Guardian in Telugu?',
    a: 'Yes, partly. The voice reader supports Telugu when your device has a Telugu voice. If it does not, the app tells you and falls back to English. You can also set Telugu as your language preference in Settings. Full page translation is not included.',
  },
]

const adultBenefits = [
  'Large text, high contrast, and simple navigation',
  'One clear list of what to take and when',
  'Read instructions aloud in English or Telugu',
  'Plain-language warnings with the next step',
  'No double doses when you mark a dose late',
]

const caregiverBenefits = [
  'One saved caregiver contact per account',
  'Missed-dose alert list for the last 7 days',
  '30-day adherence view for care conversations',
  'Clear note when a message was not actually sent',
  'Account access stays private to the patient',
]

export default async function LandingPage() {
  const user = await getCurrentUser()

  return (
    <div className="min-h-screen bg-white">
      <PublicHeader signedIn={Boolean(user)} />

      <main id="main-content">
        {/* Hero */}
        <section className="hero-surface relative overflow-hidden border-b border-border/60">
          <div className="grid-lines pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-8 lg:pt-20 lg:pb-24">
            <div className="animate-rise">
              <span className="eyebrow">
                <Sparkles className="size-3.5" /> Medicine safety for everyday life
              </span>
              <h1 className="mt-6 font-display text-[2.6rem] leading-[1.06] font-extrabold text-navy sm:text-6xl lg:text-[3.65rem]">
                The right medicine.
                <br />
                The right time.
                <br />
                <span className="text-teal-dark">Every time.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
                Last Mile Guardian turns a confusing pile of prescriptions into one clear daily plan, checks for known
                drug interactions, and keeps your caregiver informed — in language everyone can follow.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button
                  asChild
                  size="lg"
                  className="h-13 rounded-xl bg-navy px-7 text-base font-bold text-white shadow-[0_12px_24px_-12px_rgba(16,36,58,0.6)] hover:bg-navy/90"
                >
                  <Link href={user ? '/dashboard' : '/signup'}>
                    {user ? 'Open your dashboard' : 'Get started free'} <ArrowRight className="size-5" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-13 rounded-xl border-border bg-white px-7 text-base font-bold text-navy hover:bg-teal-soft"
                >
                  <Link href="#features">Explore features</Link>
                </Button>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-sm font-semibold text-muted-foreground">
                {['Free to use', 'No card required', 'Your data stays in your account'].map((item) => (
                  <li key={item} className="inline-flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-teal-dark" /> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="animate-rise-delayed lg:pl-2">
              <DashboardPreview />
            </div>
          </div>
        </section>

        {/* Problem */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div>
              <span className="eyebrow">The problem</span>
              <h2 className="mt-5 font-display text-3xl leading-tight font-extrabold text-navy sm:text-4xl">
                Medicine mistakes rarely happen on purpose.
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
                They happen when instructions are hard to read, when three doctors prescribe three lists, when a
                caregiver lives in another city, or when a missed dose is followed by a double dose.
              </p>
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
                Last Mile Guardian closes those gaps with one source of truth for the patient and the caregiver.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  icon: FileText,
                  title: 'Unclear instructions',
                  text: 'Handwritten prescriptions and tiny labels are easy to misread, especially for older eyes.',
                },
                {
                  icon: ShieldAlert,
                  title: 'Hidden combinations',
                  text: 'Two medicines from two doctors can interact. A painkiller bought at the shop counts too.',
                },
                {
                  icon: BellRing,
                  title: 'Quiet missed doses',
                  text: 'A missed dose is often forgotten. Caregivers may not know until a health problem appears.',
                },
              ].map((item) => (
                <div key={item.title} className="surface-card p-5">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-teal-soft text-teal-dark">
                    <item.icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-navy">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-24 border-y border-border bg-[#f8fafc] py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="eyebrow">How it works</span>
              <h2 className="mt-5 font-display text-3xl font-extrabold text-navy sm:text-4xl">
                From prescription to a safe routine in four steps.
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                Every step keeps you in control. Nothing is saved until you confirm it.
              </p>
            </div>
            <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
              {steps.map((step) => (
                <div key={step.number} className="relative flex flex-col rounded-2xl border border-border bg-white p-6 shadow-[0_10px_30px_-24px_rgba(16,36,58,0.35)]">
                  <div className="flex items-center justify-between">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-navy text-white">
                      <step.icon className="size-5" />
                    </span>
                    <span className="font-display text-2xl font-extrabold text-teal/35">{step.number}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-navy">{step.title}</h3>
                  <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted-foreground">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="eyebrow">Core features</span>
            <h2 className="mt-5 font-display text-3xl font-extrabold text-navy sm:text-4xl">
              Everything you need to manage medicines calmly.
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Built as working tools, not a demo. Each feature uses your saved data.
            </p>
          </div>

          <div className="mt-14 min-w-0 space-y-6">
            {/* Feature 1 */}
            <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-border bg-white p-6 shadow-[0_18px_50px_-38px_rgba(16,36,58,0.45)] sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10">
              <div>
                <span className="flex size-12 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark">
                  <CalendarCheck2 className="size-6" />
                </span>
                <h3 className="mt-5 font-display text-2xl font-extrabold text-navy">A daily plan that matches your life</h3>
                <p className="mt-3 text-[1.02rem] leading-relaxed text-muted-foreground">
                  Set each medicine for morning, afternoon, evening, or night. Add before-food or after-food
                  instructions, start and end dates, and daily or weekly frequency. Today&apos;s doses, upcoming doses,
                  and missed doses update from the same records.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm font-medium text-navy">
                  {['Mark a dose as taken with one tap', 'Undo a mark if you tapped by mistake', 'See exactly why a dose is counted as missed'].map((item) => (
                    <li key={item} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-teal-dark" />{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-border bg-[#f8fafc] p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-navy">Today&apos;s schedule</p>
                  <span className="rounded-full bg-teal-soft px-2.5 py-1 text-xs font-bold text-teal-dark">Live data</span>
                </div>
                <div className="mt-4 space-y-2.5">
                  {[
                    { slot: 'Morning · 8:00 AM', name: 'Metformin 500 mg', note: 'After food', done: true },
                    { slot: 'Afternoon · 1:00 PM', name: 'Paracetamol 650 mg', note: 'After food', done: true },
                    { slot: 'Evening · 6:00 PM', name: 'Amlodipine 5 mg', note: 'Before food', done: false },
                    { slot: 'Night · 9:00 PM', name: 'Atorvastatin 10 mg', note: 'After food', done: false },
                  ].map((dose) => (
                    <div key={dose.slot} className="flex items-center gap-3 rounded-xl border border-border bg-white px-3.5 py-3">
                      <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${dose.done ? 'bg-teal text-white' : 'border-2 border-teal/40 text-transparent'}`}>
                        <Check className="size-4" strokeWidth={3} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-navy">{dose.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{dose.slot} · {dose.note}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[0.68rem] font-bold ${dose.done ? 'bg-teal-soft text-teal-dark' : 'bg-amber-50 text-amber-800'}`}>
                        {dose.done ? 'Taken' : 'Upcoming'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-border bg-white p-6 shadow-[0_18px_50px_-38px_rgba(16,36,58,0.45)] sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10">
              <div className="order-2 rounded-2xl border border-border bg-[#f8fafc] p-4 sm:p-5 lg:order-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-navy">Safety Checker result</p>
                  <span className="rounded-full bg-teal-soft px-2.5 py-1 text-xs font-bold text-teal-dark">Verified data only</span>
                </div>
                <div className="mt-4 space-y-3">
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-red-900">Warfarin + Ibuprofen</p>
                      <span className="rounded-md bg-red-700 px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-white uppercase">Major risk</span>
                    </div>
                    <p className="mt-1.5 text-sm text-red-900/85">Higher risk of stomach and other bleeding.</p>
                    <p className="mt-2 text-xs text-red-800/75">Source: US FDA product labels</p>
                  </div>
                  <div className="rounded-xl border border-border bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-navy">Metformin + Vitamin D</p>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-slate-700 uppercase">Could not verify</span>
                    </div>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      This pair is not in the dataset. The app does not guess. Ask your pharmacist.
                    </p>
                  </div>
                </div>
              </div>
              <div className="order-1 lg:order-2">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark">
                  <ShieldCheck className="size-6" />
                </span>
                <h3 className="mt-5 font-display text-2xl font-extrabold text-navy">Safety checks that admit what they do not know</h3>
                <p className="mt-3 text-[1.02rem] leading-relaxed text-muted-foreground">
                  Enter any two or more medicines or substances. The checker shows the severity, a plain-language
                  explanation, the source, and the recommended next step. Unverified pairs are listed openly. A clear
                  result never means &ldquo;proven safe&rdquo;.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm font-medium text-navy">
                  {['Curated dataset with named FDA-label sources', 'Every check saved to your history', 'No AI guessing in interaction results'].map((item) => (
                    <li key={item} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-teal-dark" />{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Feature grid */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  icon: ScanLine,
                  title: 'Prescription OCR review',
                  text: 'Drag in an image, preview it, extract text on-device, then edit and confirm each medicine. PDFs are stored for reference; image OCR is the working path.',
                },
                {
                  icon: Bot,
                  title: 'AI medicine assistant',
                  text: 'Ask about your schedule, adherence, missed doses, or a combination. Answers cite their sources. Works without an API key and uses OpenAI when configured.',
                },
                {
                  icon: Languages,
                  title: 'Voice in English & Telugu',
                  text: 'Large play and stop buttons read your medicine instructions aloud using your device voice. If Telugu is missing, the app says so.',
                },
                {
                  icon: HeartHandshake,
                  title: 'Caregiver mode',
                  text: 'Save a trusted contact and review missed-dose alerts together. The app never claims a message was sent without a real notification service.',
                },
              ].map((feature) => (
                <div key={feature.title} className="rounded-2xl border border-border bg-white p-6 shadow-[0_10px_30px_-26px_rgba(16,36,58,0.4)]">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-navy text-white">
                    <feature.icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-navy">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits */}
        <section id="safety" className="scroll-mt-24 border-y border-border bg-[#f8fafc] py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="eyebrow">Built for people, not just patients</span>
              <h2 className="mt-5 font-display text-3xl font-extrabold text-navy sm:text-4xl">
                Calm for the patient. Confidence for the caregiver.
              </h2>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="overflow-hidden rounded-3xl border border-border bg-white">
                <div className="flex items-center gap-3 border-b border-border bg-white px-6 py-5 sm:px-8">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-teal-soft text-teal-dark"><UserRound className="size-5" /></span>
                  <div>
                    <h3 className="text-xl font-extrabold text-navy">For older adults</h3>
                    <p className="text-sm text-muted-foreground">Simple, readable, and forgiving</p>
                  </div>
                </div>
                <ul className="divide-y divide-border px-6 sm:px-8">
                  {adultBenefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-3 py-4 text-[0.98rem] text-foreground">
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-teal-soft text-teal-dark"><Check className="size-3.5" strokeWidth={3} /></span>
                      {benefit}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="overflow-hidden rounded-3xl border border-border bg-white">
                <div className="flex items-center gap-3 border-b border-border bg-white px-6 py-5 sm:px-8">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><HeartHandshake className="size-5" /></span>
                  <div>
                    <h3 className="text-xl font-extrabold text-navy">For caregivers</h3>
                    <p className="text-sm text-muted-foreground">A shared view for better care talks</p>
                  </div>
                </div>
                <ul className="divide-y divide-border px-6 sm:px-8">
                  {caregiverBenefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-3 py-4 text-[0.98rem] text-foreground">
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700"><Check className="size-3.5" strokeWidth={3} /></span>
                      {benefit}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Illustrative journeys, clearly labelled */}
            <div className="mt-10 rounded-3xl border border-dashed border-teal/35 bg-teal-soft/50 p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-display text-lg font-extrabold text-navy">Illustrative care moments</h3>
                <span className="rounded-full border border-teal/25 bg-white px-2.5 py-1 text-[0.68rem] font-bold tracking-wide text-teal-dark uppercase">Composite examples, not customer testimonials</span>
              </div>
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                {[
                  { icon: Stethoscope, title: 'Before adding a painkiller', text: 'Ravi checks ibuprofen against his saved warfarin before taking it. He sees a major bleeding warning and calls his doctor first.' },
                  { icon: Volume2, title: 'At breakfast time', text: 'Lakshmi taps play and hears her morning instructions in Telugu. The dose is marked as taken when she is done.' },
                  { icon: HeartHandshake, title: 'A missed evening dose', text: 'Her son opens the caregiver view during a call. They see the missed dose record and agree she will take it when she remembers, without doubling up.' },
                ].map((item) => (
                  <div key={item.title} className="rounded-2xl border border-border bg-white p-5">
                    <item.icon className="size-5 text-teal-dark" />
                    <p className="mt-3 text-sm font-bold text-navy">{item.title}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-4xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="eyebrow">FAQ</span>
            <h2 className="mt-5 font-display text-3xl font-extrabold text-navy sm:text-4xl">Questions people ask first</h2>
          </div>
          <div className="mt-10 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white">
            {faqs.map((faq) => (
              <details key={faq.q} className="group px-5 py-1 sm:px-7">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4.5 text-left text-[1.02rem] font-bold text-navy marker:hidden [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-transform group-open:rotate-45">
                    <span className="text-lg leading-none">+</span>
                  </span>
                </summary>
                <p className="pb-5 pr-8 text-[0.97rem] leading-relaxed text-muted-foreground">{faq.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-border bg-white p-5 text-sm text-muted-foreground">
            <MessageCircleQuestion className="mt-0.5 size-5 shrink-0 text-teal-dark" />
            <p>
              Still unsure? The assistant inside your dashboard can explain your own schedule and check a medicine
              combination. For urgent symptoms, contact emergency services or your clinician directly.
            </p>
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 pb-20 sm:px-6 lg:px-8">
          <div className="navy-panel relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] px-6 py-14 sm:px-12 lg:px-16">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.35fr_0.65fr]">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold tracking-wide text-teal-soft uppercase">
                  <LockKeyhole className="size-3.5" /> Private by design
                </span>
                <h2 className="mt-5 font-display text-3xl leading-tight font-extrabold text-white sm:text-4xl">
                  Start your medicine plan today.
                </h2>
                <p className="mt-4 max-w-xl text-lg text-white/75">
                  Create an account, add your first medicine, and see your day clearly in under two minutes.
                </p>
              </div>
              <div className="flex flex-col gap-3 lg:items-end">
                <Button asChild size="lg" className="h-14 w-full rounded-xl bg-teal px-7 text-base font-bold text-white hover:bg-teal-dark sm:w-auto">
                  <Link href={user ? '/dashboard' : '/signup'}>
                    {user ? 'Open dashboard' : 'Create your free account'} <ArrowRight className="size-5" />
                  </Link>
                </Button>
                <Link href="/login" className="text-center text-sm font-semibold text-white/75 underline-offset-4 hover:text-white hover:underline lg:text-right">
                  Already have an account? Log in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
