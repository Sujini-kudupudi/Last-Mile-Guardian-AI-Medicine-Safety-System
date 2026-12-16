import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Logo({
  href = '/',
  variant = 'dark',
  compact = false,
  className,
}: {
  href?: string
  variant?: 'dark' | 'light'
  compact?: boolean
  className?: string
}) {
  return (
    <Link
      href={href}
      className={cn('inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2', className)}
      aria-label="Last Mile Guardian home"
    >
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-xl shadow-sm',
          variant === 'light' ? 'bg-teal text-white' : 'bg-navy text-white'
        )}
      >
        <ShieldCheck className="size-5" strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              'font-display text-[1.05rem] font-extrabold tracking-tight',
              variant === 'light' ? 'text-white' : 'text-navy'
            )}
          >
            Last Mile Guardian
          </span>
          <span
            className={cn(
              'mt-1 text-[0.66rem] font-semibold tracking-[0.14em] uppercase',
              variant === 'light' ? 'text-white/65' : 'text-muted-foreground'
            )}
          >
            Medicine Safety
          </span>
        </span>
      )}
    </Link>
  )
}
