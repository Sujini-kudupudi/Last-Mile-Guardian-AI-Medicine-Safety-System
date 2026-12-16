'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Bell,
  Bot,
  CalendarCheck2,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Pill,
  ScanLine,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'
import { Logo } from '@/components/logo'
import { cn } from '@/lib/utils'
import { apiFetch } from '@/lib/client'

const NAV = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, description: 'Today at a glance' },
  { href: '/dashboard/medicines', label: 'Medicines', icon: Pill, description: 'Add and edit medicines' },
  { href: '/dashboard/prescriptions', label: 'Prescription', icon: ScanLine, description: 'Upload and review' },
  { href: '/dashboard/safety', label: 'Safety checker', icon: ShieldCheck, description: 'Check combinations' },
  { href: '/dashboard/assistant', label: 'AI assistant', icon: Bot, description: 'Ask about your medicines' },
  { href: '/dashboard/adherence', label: 'Adherence', icon: CalendarCheck2, description: 'Weekly and monthly view' },
  { href: '/dashboard/caregiver', label: 'Caregiver', icon: HeartHandshake, description: 'Contacts and alerts' },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings, description: 'Profile and accessibility' },
]

const TITLES: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': { title: 'Overview', subtitle: 'Your medicine plan for today' },
  '/dashboard/medicines': { title: 'Medicines', subtitle: 'Manage doses, times, and instructions' },
  '/dashboard/prescriptions': { title: 'Prescription', subtitle: 'Upload, read, review, and confirm' },
  '/dashboard/safety': { title: 'Safety checker', subtitle: 'Check medicines against verified interaction data' },
  '/dashboard/assistant': { title: 'AI assistant', subtitle: 'Answers from your data, with sources' },
  '/dashboard/adherence': { title: 'Adherence', subtitle: 'Your dose history and completion rate' },
  '/dashboard/caregiver': { title: 'Caregiver', subtitle: 'Contact, missed-dose alerts, and shared overview' },
  '/dashboard/settings': { title: 'Settings', subtitle: 'Profile, language, accessibility, and notifications' },
}

interface AppShellProps {
  user: { id: string; name: string; email: string; font_size: string; high_contrast: number; language: string }
  unreadAlerts: number
  children: React.ReactNode
}

export function AppShell({ user, unreadAlerts, children }: AppShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const meta = TITLES[pathname] ?? { title: 'Dashboard', subtitle: 'Last Mile Guardian' }
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // Even if the request fails, send the user to login; the cookie may already be gone.
    }
    router.push('/login')
    router.refresh()
  }

  const isActive = (href: string) => (href === '/dashboard' ? pathname === href : pathname.startsWith(href))

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6 pb-5">
        <Logo href="/dashboard" variant="light" />
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Dashboard navigation">
        {NAV.map((item) => {
          const active = isActive(item.href)
          const showBadge = item.href === '/dashboard/caregiver' && unreadAlerts > 0
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] font-semibold transition-colors',
                active ? 'bg-teal text-white shadow-[0_8px_18px_-10px_rgba(19,168,158,0.9)]' : 'text-white/70 hover:bg-white/8 hover:text-white'
              )}
            >
              <item.icon className={cn('size-[1.15rem] shrink-0', active ? 'text-white' : 'text-white/55 group-hover:text-white')} />
              <span className="flex-1">{item.label}</span>
              {showBadge && (
                <span className={cn('flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[0.68rem] font-bold', active ? 'bg-white text-teal-dark' : 'bg-amber-400 text-amber-950')}>
                  {unreadAlerts}
                </span>
              )}
            </Link>
          )
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="mb-2 flex items-center gap-3 rounded-xl px-3 py-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/12 text-sm font-bold text-white">{initials || 'U'}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-white">{user.name}</span>
            <span className="block truncate text-xs text-white/50">{user.email}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] font-semibold text-white/70 transition-colors hover:bg-white/8 hover:text-white disabled:opacity-60"
        >
          <LogOut className="size-[1.15rem]" />
          {loggingOut ? 'Logging out…' : 'Log out'}
        </button>
      </div>
    </div>
  )

  return (
    <div
      className={cn(
        'min-h-screen bg-background',
        user.font_size === 'large' && 'text-size-large',
        user.font_size === 'xlarge' && 'text-size-xlarge',
        Number(user.high_contrast) === 1 && 'high-contrast'
      )}
    >
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[268px] bg-navy lg:block">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-teal/12 to-transparent" aria-hidden="true" />
        <div className="relative h-full">{sidebarContent}</div>
      </aside>

      {/* Mobile nav drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            type="button"
            className="absolute inset-0 bg-navy/55 backdrop-blur-sm"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[84%] max-w-[310px] bg-navy shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-5 right-3 z-10 flex size-10 items-center justify-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white"
              aria-label="Close menu"
            >
              <X className="size-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:pl-[268px]">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-border/80 bg-white/85 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-white text-navy lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="size-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg leading-tight font-extrabold text-navy sm:text-xl">{meta.title}</h1>
                <p className="hidden truncate text-xs text-muted-foreground sm:block">{meta.subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/caregiver"
                className="relative flex size-11 items-center justify-center rounded-xl border border-border bg-white text-muted-foreground transition-colors hover:border-teal/40 hover:text-teal-dark"
                aria-label={`Caregiver alerts${unreadAlerts > 0 ? `, ${unreadAlerts} unread` : ''}`}
              >
                <Bell className="size-5" />
                {unreadAlerts > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-amber-500 text-[0.6rem] font-bold text-white">
                    {unreadAlerts > 9 ? '9+' : unreadAlerts}
                  </span>
                )}
              </Link>
              <Link
                href="/dashboard/settings"
                className="flex h-11 items-center gap-2.5 rounded-xl border border-border bg-white pr-3.5 pl-1.5 transition-colors hover:border-teal/40"
                aria-label="Open settings"
              >
                <span className="flex size-8 items-center justify-center rounded-lg bg-navy text-xs font-bold text-white">{initials || 'U'}</span>
                <span className="hidden max-w-32 truncate text-sm font-bold text-navy sm:block">{user.name.split(' ')[0]}</span>
              </Link>
            </div>
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 lg:px-8 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Floating assistant launcher */}
      {pathname !== '/dashboard/assistant' && (
        <Link
          href="/dashboard/assistant"
          className="fixed right-4 bottom-5 z-30 inline-flex h-13 items-center gap-2.5 rounded-full bg-navy pr-5 pl-4 text-sm font-bold text-white shadow-[0_16px_35px_-12px_rgba(16,36,58,0.65)] transition-transform hover:-translate-y-0.5 hover:bg-navy/95 sm:right-6 sm:bottom-6"
          aria-label="Open AI assistant"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-teal text-white">
            <Bot className="size-4.5" />
          </span>
          <span className="hidden sm:inline">Ask assistant</span>
          <span className="sm:hidden">Ask</span>
        </Link>
      )}
    </div>
  )
}
