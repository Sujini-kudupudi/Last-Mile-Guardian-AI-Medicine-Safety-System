'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Accessibility,
  BellRing,
  Check,
  HeartHandshake,
  KeyRound,
  Languages,
  Loader2,
  LogOut,
  RefreshCw,
  Save,
  ShieldCheck,
  UserRound,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { apiFetch, browserTimeZone } from '@/lib/client'
import { cn } from '@/lib/utils'

interface SettingsUser {
  id: string
  name: string
  email: string
  phone: string
  timezone: string
  language: 'en' | 'te'
  font_size: 'normal' | 'large' | 'xlarge'
  high_contrast: number
  voice_rate: number
  notify_dose: number
  notify_caregiver: number
  created_at: string
}

const FONT_OPTIONS: Array<{ value: SettingsUser['font_size']; label: string; sample: string; size: string }> = [
  { value: 'normal', label: 'Standard', sample: 'Take 1 tablet after food', size: 'text-base' },
  { value: 'large', label: 'Large', sample: 'Take 1 tablet after food', size: 'text-lg' },
  { value: 'xlarge', label: 'Extra large', sample: 'Take 1 tablet after food', size: 'text-xl' },
]

export default function SettingsPage() {
  const router = useRouter()
  const [user, setUser] = useState<SettingsUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Profile
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [timezone, setTimezone] = useState('Asia/Kolkata')
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)

  // Preferences
  const [language, setLanguage] = useState<'en' | 'te'>('en')
  const [fontSize, setFontSize] = useState<SettingsUser['font_size']>('normal')
  const [highContrast, setHighContrast] = useState(false)
  const [voiceRate, setVoiceRate] = useState(0.9)
  const [notifyDose, setNotifyDose] = useState(true)
  const [notifyCaregiver, setNotifyCaregiver] = useState(true)
  const [savingPrefs, setSavingPrefs] = useState(false)

  // Password
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [loggingOut, setLoggingOut] = useState(false)

  const applyUser = (value: SettingsUser) => {
    setUser(value)
    setName(value.name)
    setPhone(value.phone)
    setTimezone(value.timezone)
    setLanguage(value.language === 'te' ? 'te' : 'en')
    setFontSize(value.font_size)
    setHighContrast(Number(value.high_contrast) === 1)
    setVoiceRate(Number(value.voice_rate) || 0.9)
    setNotifyDose(Number(value.notify_dose) === 1)
    setNotifyCaregiver(Number(value.notify_caregiver) === 1)
  }

  const load = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const data = await apiFetch<{ user: SettingsUser }>('/api/settings')
      applyUser(data.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your settings.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    setProfileError(null)
    if (name.trim().length < 2) {
      setProfileError('Your name must be at least 2 characters.')
      return
    }
    setSavingProfile(true)
    try {
      const data = await apiFetch<{ user: SettingsUser }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name: name.trim(), phone: phone.trim(), timezone }),
      })
      applyUser(data.user)
      toast.success('Profile saved')
      router.refresh()
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not save your profile.')
    } finally {
      setSavingProfile(false)
    }
  }

  const savePreferences = async (event: React.FormEvent) => {
    event.preventDefault()
    setSavingPrefs(true)
    try {
      const data = await apiFetch<{ user: SettingsUser }>('/api/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          language,
          fontSize,
          highContrast,
          voiceRate,
          notifyDose,
          notifyCaregiver,
        }),
      })
      applyUser(data.user)
      toast.success('Preferences saved')
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save your preferences.')
    } finally {
      setSavingPrefs(false)
    }
  }

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault()
    setPasswordError(null)
    if (newPassword.length < 8) {
      setPasswordError('The new password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('The new passwords do not match.')
      return
    }
    if (newPassword === currentPassword) {
      setPasswordError('Choose a new password that is different from your current one.')
      return
    }
    setSavingPassword(true)
    try {
      await apiFetch<{ ok: boolean }>('/api/auth/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      toast.success('Password changed')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Could not change your password.')
    } finally {
      setSavingPassword(false)
    }
  }

  const logout = async () => {
    setLoggingOut(true)
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // Continue to login even if the request fails.
    }
    router.push('/login')
    router.refresh()
  }

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true">
        {[0, 1, 2].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-white/70" />)}
      </div>
    )
  }

  if (error || !user) {
    return (
      <div className="surface-card mx-auto max-w-lg p-8 text-center">
        <XCircle className="mx-auto size-10 text-red-600" />
        <h2 className="mt-3 text-xl font-extrabold text-navy">Could not load your settings</h2>
        <p className="mt-2 text-muted-foreground">{error ?? 'Please try again.'}</p>
        <Button onClick={() => void load()} className="mt-4 h-11 rounded-xl bg-navy font-bold text-white"><RefreshCw className="size-4" /> Try again</Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section>
        <h2 className="font-display text-2xl font-extrabold text-navy sm:text-3xl">Settings</h2>
        <p className="mt-2 max-w-2xl text-[0.98rem] text-muted-foreground">
          Control your profile, language, accessibility, and notification preferences. Changes apply to your account on every device.
        </p>
      </section>

      {/* Profile */}
      <section className="surface-card p-5 sm:p-6" aria-labelledby="settings-profile">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><UserRound className="size-5" /></span>
          <div>
            <h2 id="settings-profile" className="font-display text-xl font-extrabold text-navy">Profile</h2>
            <p className="text-sm text-muted-foreground">Your name and contact details</p>
          </div>
        </div>
        <form onSubmit={saveProfile} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
          <div>
            <label htmlFor="set-name" className="field-label">Full name</label>
            <input id="set-name" value={name} onChange={(event) => setName(event.target.value)} className="field-input" maxLength={80} autoComplete="name" />
          </div>
          <div>
            <label htmlFor="set-email" className="field-label">Email address</label>
            <input id="set-email" value={user.email} readOnly disabled className="field-input bg-muted text-muted-foreground" />
            <p className="mt-1.5 text-xs text-muted-foreground">Your login email cannot be changed here.</p>
          </div>
          <div>
            <label htmlFor="set-phone" className="field-label">Phone number <span className="font-normal text-muted-foreground">(optional)</span></label>
            <input id="set-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="field-input" maxLength={30} placeholder="+91 98765 43210" autoComplete="tel" />
          </div>
          <div>
            <label htmlFor="set-timezone" className="field-label">Timezone</label>
            <select id="set-timezone" value={timezone} onChange={(event) => setTimezone(event.target.value)} className="field-select">
              {Array.from(new Set([timezone, 'Asia/Kolkata', 'Asia/Dubai', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney', 'UTC'])).map((zone) => (
                <option key={zone} value={zone}>{zone}</option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Used to decide “today” and dose times. Your device reports {browserTimeZone()}.
            </p>
          </div>
          {profileError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-semibold text-red-800 sm:col-span-2">{profileError}</p>}
          <div className="sm:col-span-2">
            <Button type="submit" disabled={savingProfile} className="h-12 rounded-xl bg-navy px-6 text-base font-bold text-white hover:bg-navy/90">
              {savingProfile ? <Loader2 className="size-5 animate-spin" /> : <Save className="size-5" />}
              {savingProfile ? 'Saving…' : 'Save profile'}
            </Button>
          </div>
        </form>
      </section>

      {/* Preferences */}
      <form onSubmit={savePreferences} className="space-y-5">
        <section className="surface-card p-5 sm:p-6" aria-labelledby="settings-language">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><Languages className="size-5" /></span>
            <div>
              <h2 id="settings-language" className="font-display text-xl font-extrabold text-navy">Language and voice</h2>
              <p className="text-sm text-muted-foreground">Used for reading instructions aloud</p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-language" className="field-label">Preferred voice language</label>
              <select id="set-language" value={language} onChange={(event) => setLanguage(event.target.value as 'en' | 'te')} className="field-select">
                <option value="en">English</option>
                <option value="te">తెలుగు (Telugu)</option>
              </select>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Telugu voice depends on your device. If no Telugu voice is installed, the reader tells you and reads in English. Full page translation is not available yet.
              </p>
            </div>
            <div>
              <label htmlFor="set-rate" className="field-label">Reading speed</label>
              <select id="set-rate" value={voiceRate} onChange={(event) => setVoiceRate(Number(event.target.value))} className="field-select">
                <option value={0.75}>Slow (0.75×)</option>
                <option value={0.9}>Clear (0.9×) — recommended</option>
                <option value={1}>Normal (1.0×)</option>
                <option value={1.15}>Fast (1.15×)</option>
              </select>
              <p className="mt-1.5 text-xs text-muted-foreground">A slower speed can help when instructions are new.</p>
            </div>
          </div>
        </section>

        <section className="surface-card p-5 sm:p-6" aria-labelledby="settings-accessibility">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><Accessibility className="size-5" /></span>
            <div>
              <h2 id="settings-accessibility" className="font-display text-xl font-extrabold text-navy">Accessibility</h2>
              <p className="text-sm text-muted-foreground">Make the dashboard easier to read</p>
            </div>
          </div>
          <fieldset className="mt-5">
            <legend className="field-label">Text size</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {FONT_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    'flex cursor-pointer flex-col rounded-2xl border-2 p-4 transition-colors',
                    fontSize === option.value ? 'border-teal bg-teal-soft/60' : 'border-border bg-white hover:border-teal/40'
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-navy">{option.label}</span>
                    <input type="radio" name="font-size" value={option.value} checked={fontSize === option.value} onChange={() => setFontSize(option.value)} className="size-4 accent-[#13a89e]" />
                  </span>
                  <span className={cn('mt-2.5 leading-snug font-medium text-foreground/80', option.size)}>{option.sample}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-border bg-[#f8fafc] p-4">
            <div>
              <label htmlFor="set-contrast" className="text-sm font-bold text-navy">High contrast</label>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">Stronger text, darker borders, and no soft shadows across your dashboard.</p>
            </div>
            <Switch id="set-contrast" checked={highContrast} onCheckedChange={setHighContrast} aria-label="High contrast mode" />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Text size and high contrast apply after you save. You can change them back at any time.
          </p>
        </section>

        <section className="surface-card p-5 sm:p-6" aria-labelledby="settings-notifications">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><BellRing className="size-5" /></span>
            <div>
              <h2 id="settings-notifications" className="font-display text-xl font-extrabold text-navy">Notifications</h2>
              <p className="text-sm text-muted-foreground">In-app reminders and caregiver alert records</p>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-[#f8fafc] p-4">
              <div>
                <label htmlFor="set-dose" className="text-sm font-bold text-navy">Dose reminders</label>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">Show an in-app reminder when a scheduled dose is still unmarked after its time. Browser push and SMS are not sent.</p>
              </div>
              <Switch id="set-dose" checked={notifyDose} onCheckedChange={setNotifyDose} aria-label="Dose reminders" />
            </div>
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-[#f8fafc] p-4">
              <div>
                <label htmlFor="set-caregiver" className="text-sm font-bold text-navy">Caregiver missed-dose alerts</label>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">Record missed doses in your caregiver alert list when a caregiver is saved. No external message is sent.</p>
              </div>
              <Switch id="set-caregiver" checked={notifyCaregiver} onCheckedChange={setNotifyCaregiver} aria-label="Caregiver missed-dose alerts" />
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={savingPrefs} className="h-12 rounded-xl bg-navy px-6 text-base font-bold text-white hover:bg-navy/90">
            {savingPrefs ? <Loader2 className="size-5 animate-spin" /> : <Save className="size-5" />}
            {savingPrefs ? 'Saving…' : 'Save preferences'}
          </Button>
          <span className="text-xs text-muted-foreground">Applies language, accessibility, voice, and notification settings.</span>
        </div>
      </form>

      {/* Caregiver + security */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="surface-card p-5 sm:p-6" aria-labelledby="settings-caregiver">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><HeartHandshake className="size-5" /></span>
            <div>
              <h2 id="settings-caregiver" className="font-display text-xl font-extrabold text-navy">Caregiver</h2>
              <p className="text-sm text-muted-foreground">Contact and alert preferences</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Caregiver contact details, missed-dose alerts, and the 30-day shared overview are managed on the Caregiver page. Only you can open it while logged in.
          </p>
          <Link href="/dashboard/caregiver" className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold text-navy hover:bg-teal-soft">
            <HeartHandshake className="size-4" /> Open caregiver settings
          </Link>
        </section>

        <section className="surface-card p-5 sm:p-6" aria-labelledby="settings-account">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-teal-soft text-teal-dark"><ShieldCheck className="size-5" /></span>
            <div>
              <h2 id="settings-account" className="font-display text-xl font-extrabold text-navy">Account management</h2>
              <p className="text-sm text-muted-foreground">Password and session</p>
            </div>
          </div>
          <form onSubmit={changePassword} className="mt-4 space-y-3" noValidate>
            <div>
              <label htmlFor="pw-current" className="field-label">Current password</label>
              <input id="pw-current" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="field-input" autoComplete="current-password" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pw-new" className="field-label">New password</label>
                <input id="pw-new" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="field-input" autoComplete="new-password" placeholder="8+ characters" />
              </div>
              <div>
                <label htmlFor="pw-confirm" className="field-label">Confirm new password</label>
                <input id="pw-confirm" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="field-input" autoComplete="new-password" />
              </div>
            </div>
            {passwordError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800">{passwordError}</p>}
            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="submit" variant="outline" disabled={savingPassword} className="h-11 rounded-xl px-4 text-sm font-bold">
                {savingPassword ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                {savingPassword ? 'Updating…' : 'Change password'}
              </Button>
              <Button type="button" variant="ghost" onClick={logout} disabled={loggingOut} className="h-11 rounded-xl px-4 text-sm font-bold text-red-700 hover:bg-red-50 hover:text-red-800">
                {loggingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />} {loggingOut ? 'Logging out…' : 'Log out'}
              </Button>
            </div>
          </form>
          <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground"><Check className="size-3.5 text-teal-dark" /> Member since {new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(user.created_at))}</p>
        </section>
      </div>
    </div>
  )
}
