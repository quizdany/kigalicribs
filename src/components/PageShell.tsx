'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export const ownerTabs = [
  { href: '/owners/properties', label: 'My properties' },
  { href: '/owners/inquiries', label: 'Viewing requests' },
  { href: '/properties/new', label: 'List a property' },
]

// Title, intro and optional section tabs: the frame every account and info page shares.
export default function PageShell({ title, intro, tabs, narrow = false, children }: {
  title: string
  intro?: React.ReactNode
  tabs?: { href: string; label: string }[]
  narrow?: boolean
  children: React.ReactNode
}) {
  const pathname = usePathname()
  return (
    <main className="tk-page bg-gray-50 text-gray-900">
      <div className={`mx-auto px-4 sm:px-6 lg:px-8 ${narrow ? 'max-w-3xl' : 'max-w-7xl'}`}>
        {tabs && (
          <nav aria-label="Section" className="tk-tabs">
            {tabs.map((t) => (
              <Link key={t.href} href={t.href} aria-current={pathname === t.href ? 'page' : undefined}>{t.label}</Link>
            ))}
          </nav>
        )}
        <h1 className="tk-title">{title}</h1>
        {intro && <p className="mt-2 text-gray-600">{intro}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </main>
  )
}

export function SignInPrompt({ message }: { message: string }) {
  const pathname = usePathname()
  return (
    <div className="rounded-2xl bg-white px-6 py-12 text-center">
      <h2 className="tk-section-title">Sign in to continue</h2>
      <p className="mt-2 text-gray-600">{message}</p>
      <Link href={`/auth?next=${encodeURIComponent(pathname || '/')}`} className="tk-button mt-6 inline-block bg-emerald-800 text-white hover:bg-emerald-900">Sign in</Link>
    </div>
  )
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: { href: string; label: string } }) {
  return (
    <div className="rounded-2xl bg-white px-6 py-12 text-center">
      <h2 className="tk-section-title">{title}</h2>
      <p className="mt-2 text-gray-600">{body}</p>
      {action && <Link href={action.href} className="tk-button mt-6 inline-block bg-emerald-800 text-white hover:bg-emerald-900">{action.label}</Link>}
    </div>
  )
}

export function Notice({ kind = 'ok', children }: { kind?: 'ok' | 'error'; children: React.ReactNode }) {
  if (!children) return null
  return (
    <p role={kind === 'error' ? 'alert' : 'status'} className={`mb-6 rounded-xl px-4 py-3 text-sm ${kind === 'error' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800'}`}>
      {children}
    </p>
  )
}

const tones: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  reviewed: 'bg-emerald-100 text-emerald-800',
  confirmed: 'bg-emerald-800 text-white',
  declined: 'bg-rose-100 text-rose-700',
  available: 'bg-emerald-100 text-emerald-800',
}
export function StatusPill({ status, label }: { status: string; label?: string }) {
  return <span className={`rounded-md px-2 py-1 text-xs font-semibold capitalize ${tones[status] || 'bg-gray-100 text-gray-700'}`}>{label || status}</span>
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="rounded-2xl bg-white p-6">
          <div className="tk-skeleton h-5 w-1/3" />
          <div className="tk-skeleton mt-3 h-4 w-2/3" />
        </div>
      ))}
    </div>
  )
}

// Bearer headers for the signed-in user, or null when signed out.
export async function authHeaders(): Promise<Record<string, string> | null> {
  const { data } = await supabase.auth.getSession()
  return data.session ? { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' } : null
}

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
