import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { getCurrentUser } from '@/lib/auth'
import { AuthForm } from '@/components/auth-form'

export const metadata: Metadata = { title: 'Create account' }

export default async function SignupPage() {
  const user = await getCurrentUser()
  if (user) redirect('/dashboard')
  return <AuthForm mode="signup" />
}
