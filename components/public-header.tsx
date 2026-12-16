'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu, X, ArrowRight } from 'lucide-react'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'

export function PublicHeader({ signedIn = false }: { signedIn?: boolean }) {
  const [open, setOpen] = useState(false)
  const links = [
    { href: '/#how-it-works', label: 'How it works' },
    { href: '/#features', label: 'Features' },
    { href: '/#safety', label: 'Safety' },
    { href: '/#faq', label: 'FAQ' },
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3.5 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-navy"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {signedIn ? (
            <Button asChild className="h-11 rounded-xl bg-navy px-5 text-sm font-semibold text-white hover:bg-navy/90">
              <Link href="/dashboard">
                Open dashboard <ArrowRight className="size-4" />
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="h-11 rounded-xl px-4 text-sm font-semibold">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild className="h-11 rounded-xl bg-navy px-5 text-sm font-semibold text-white hover:bg-navy/90">
                <Link href="/signup">
                  Get started <ArrowRight className="size-4" />
                </Link>
              </Button>
            </>
          )}
        </div>
        <button
          type="button"
          className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-white text-navy md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open && (
        <div id="mobile-nav" className="border-t border-border bg-white px-4 pt-3 pb-5 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-base font-semibold text-navy hover:bg-muted"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2">
            {signedIn ? (
              <Button asChild className="h-12 rounded-xl bg-navy text-base text-white">
                <Link href="/dashboard" onClick={() => setOpen(false)}>
                  Open dashboard
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild className="h-12 rounded-xl bg-navy text-base text-white">
                  <Link href="/signup" onClick={() => setOpen(false)}>
                    Get started free
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-12 rounded-xl text-base">
                  <Link href="/login" onClick={() => setOpen(false)}>
                    Log in
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
