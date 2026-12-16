import Link from 'next/link'
import { Logo } from '@/components/logo'

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Helping older adults take the right medicine, at the right time, with the people who care for them in the loop.
          </p>
          <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
            Last Mile Guardian supports medicine safety. It does not replace a doctor, pharmacist, or emergency service.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-bold text-navy">Product</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li><Link className="hover:text-teal-dark" href="/#features">Features</Link></li>
            <li><Link className="hover:text-teal-dark" href="/#how-it-works">How it works</Link></li>
            <li><Link className="hover:text-teal-dark" href="/dashboard/assistant">AI assistant</Link></li>
            <li><Link className="hover:text-teal-dark" href="/dashboard/safety">Safety checker</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold text-navy">Account</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li><Link className="hover:text-teal-dark" href="/signup">Create account</Link></li>
            <li><Link className="hover:text-teal-dark" href="/login">Log in</Link></li>
            <li><Link className="hover:text-teal-dark" href="/dashboard">Dashboard</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold text-navy">Safety notes</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li><Link className="hover:text-teal-dark" href="/#safety">Verified data only</Link></li>
            <li><Link className="hover:text-teal-dark" href="/#faq">FAQ</Link></li>
            <li><span>Emergency: call your local number</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} Last Mile Guardian. All rights reserved.</span>
          <span>Not a medical device. Always confirm with a qualified clinician.</span>
        </div>
      </div>
    </footer>
  )
}
