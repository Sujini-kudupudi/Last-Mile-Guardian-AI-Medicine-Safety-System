'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/logo'

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter()
  const isSignup = mode === 'signup'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
      const response = await fetch(`/api/auth/${isSignup ? 'signup' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isSignup ? { name, email, password, timezone } : { email, password }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Something went wrong. Please try again.')
        return
      }
      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('Could not reach the server. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-[1fr_1.05fr]">
      {/* Brand panel */}
      <aside className="navy-panel relative hidden flex-col justify-between overflow-hidden p-10 lg:flex xl:p-14">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="relative">
          <Logo variant="light" />
        </div>
        <div className="relative max-w-md">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold tracking-wide text-teal-soft uppercase">
            <ShieldCheck className="size-3.5" /> A calmer way to manage medicines
          </span>
          <h2 className="mt-6 font-display text-4xl leading-[1.12] font-extrabold text-white xl:text-[2.75rem]">
            One clear plan for every dose, every day.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-white/70">
            Keep your schedule, safety checks, adherence record, and caregiver alerts in one private account.
          </p>
          <ul className="mt-8 space-y-3.5 text-white/85">
            {[
              'Medicines and schedules saved to your account',
              'Verified interaction warnings with sources',
              'AI assistant for your own medicine questions',
              'Large text, high contrast, and voice support',
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 text-[0.97rem]">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-teal text-white">
                  <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M2.5 6.2 5 8.6l4.5-5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative max-w-md text-xs leading-relaxed text-white/50">
          Last Mile Guardian supports medicine safety. It does not replace your doctor, pharmacist, or emergency service.
        </p>
      </aside>

      {/* Form panel */}
      <main id="main-content" className="flex flex-col px-5 py-6 sm:px-10 lg:overflow-y-auto lg:px-14">
        <div className="flex items-center justify-between gap-4 lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <Link href="/" className="mb-8 inline-flex w-fit items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-navy">
            <ArrowLeft className="size-4" /> Back to home
          </Link>
          <h1 className="font-display text-3xl font-extrabold text-navy sm:text-4xl">
            {isSignup ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            {isSignup
              ? 'Start with your name and email. You can add medicines right after.'
              : 'Log in to see today’s medicine plan and your adherence record.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
            {isSignup && (
              <div>
                <label htmlFor="name" className="field-label">Full name</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="field-input"
                  placeholder="e.g. Lakshmi Devi"
                />
              </div>
            )}
            <div>
              <label htmlFor="email" className="field-label">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="field-input"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label htmlFor="password" className="field-label">Password</label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  required
                  minLength={isSignup ? 8 : 1}
                  maxLength={72}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="field-input pr-12"
                  placeholder={isSignup ? 'At least 8 characters' : 'Your password'}
                  aria-describedby={isSignup ? 'password-hint' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-navy"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
                </button>
              </div>
              {isSignup && (
                <p id="password-hint" className="mt-1.5 text-xs text-muted-foreground">
                  Use 8 or more characters. Do not reuse a password from another site.
                </p>
              )}
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="h-13 w-full rounded-xl bg-navy text-base font-bold text-white hover:bg-navy/90"
            >
              {loading ? <Loader2 className="size-5 animate-spin" /> : null}
              {loading ? (isSignup ? 'Creating your account…' : 'Logging in…') : isSignup ? 'Create account' : 'Log in'}
              {!loading && <ArrowRight className="size-5" />}
            </Button>
          </form>

          <p className="mt-7 text-center text-sm text-muted-foreground">
            {isSignup ? 'Already have an account?' : 'New to Last Mile Guardian?'}{' '}
            <Link href={isSignup ? '/login' : '/signup'} className="text-link">
              {isSignup ? 'Log in' : 'Create an account'}
            </Link>
          </p>
          <p className="mt-6 rounded-xl border border-border bg-[#f8fafc] px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            By continuing, you agree that Last Mile Guardian is a safety aid and not a substitute for professional
            medical advice. In an emergency, call your local emergency number.
          </p>
        </div>
      </main>
    </div>
  )
}
