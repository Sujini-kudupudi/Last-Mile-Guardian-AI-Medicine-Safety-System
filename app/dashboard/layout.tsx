import type { Metadata } from 'next'
import { requireUser } from '@/lib/auth'
import { queryOne } from '@/lib/db'
import { syncCaregiverAlerts } from '@/lib/data'
import { AppShell } from '@/components/app-shell'

export const metadata: Metadata = { title: 'Dashboard' }
export const dynamic = 'force-dynamic'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  // Record alerts for missed doses so the badge is accurate. These are in-app records, not sent messages.
  await syncCaregiverAlerts(user).catch(() => 0)
  const unread = await queryOne<{ count: number | string }>(
    'SELECT COUNT(*) AS count FROM caregiver_alerts WHERE user_id = ? AND read_at IS NULL',
    [user.id]
  ).catch(() => null)

  return (
    <AppShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        font_size: user.font_size,
        high_contrast: Number(user.high_contrast),
        language: user.language,
      }}
      unreadAlerts={Number(unread?.count ?? 0)}
    >
      {children}
    </AppShell>
  )
}
