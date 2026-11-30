'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import PageShell, { EmptyState, ListSkeleton, Notice, SignInPrompt, StatusPill, authHeaders, formatDateTime } from '@/components/PageShell'

type SavedRequest = { id: string; kind: string; property_id: string | null; message: string; status: string; created_at: string; reply?: string; replied_at?: string }

const labels: Record<string, string> = { viewing: 'Viewing request', listing_report: 'Listing report', support: 'Support request', content_draft: 'Draft' }
const statusText: Record<string, string> = { pending: 'Waiting for a reply', reviewed: 'Replied', confirmed: 'Viewing confirmed', declined: 'Declined', closed: 'Closed', cancelled: 'Cancelled' }

export default function RequestsPage() {
  const [requests, setRequests] = useState<SavedRequest[] | null>(null)
  const [signedOut, setSignedOut] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  async function load() {
    setError('')
    const headers = await authHeaders()
    setSignedOut(!headers)
    if (!headers) return setRequests([])
    try {
      const res = await fetch('/api/agents/requests', { headers, cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setRequests(json.requests)
    } catch (e) {
      setRequests([])
      setError((e as Error).message)
    }
  }

  useEffect(() => {
    load()
    const { data } = supabase.auth.onAuthStateChange(() => { setTimeout(load, 0) })
    return () => data.subscription.unsubscribe()
  }, [])

  async function cancel(id: string) {
    const headers = await authHeaders()
    if (!headers) return
    setBusy(id)
    try {
      const res = await fetch('/api/agents/requests', { method: 'PATCH', headers, body: JSON.stringify({ id }) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  return (
    <PageShell narrow title="My requests" intro="Viewing requests, reports and support messages you have sent, with the replies.">
      <Notice kind="error">{error}</Notice>
      {!requests ? (
        <ListSkeleton />
      ) : signedOut ? (
        <SignInPrompt message="Your requests are tied to your account." />
      ) : !requests.length && !error ? (
        <EmptyState title="No requests yet" body="Open a home and send the owner a viewing request. It will show up here with their reply." action={{ href: '/properties', label: 'Browse homes' }} />
      ) : (
        <div className="grid gap-4">
          {requests.map((r) => (
            <article key={r.id} className="rounded-2xl bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="tk-section-title">{labels[r.kind] || r.kind}</h2>
                <StatusPill status={r.status} label={statusText[r.status]} />
              </div>
              <time className="mt-1 block text-sm text-gray-500">{formatDateTime(r.created_at)}</time>
              <p className="mt-4 whitespace-pre-wrap break-words text-gray-700">{r.message}</p>
              {r.reply && (
                <div className="mt-4 rounded-xl bg-emerald-50 p-4">
                  <h3 className="text-sm font-semibold text-emerald-900">Reply</h3>
                  <p className="mt-1 whitespace-pre-wrap text-gray-800">{r.reply}</p>
                  {r.replied_at && <time className="mt-2 block text-xs text-gray-500">{formatDateTime(r.replied_at)}</time>}
                </div>
              )}
              <div className="mt-4 flex gap-6 text-sm font-semibold">
                {r.property_id && <Link className="text-emerald-800 hover:underline" href={`/properties/${r.property_id}`}>View home</Link>}
                {r.status === 'pending' && (
                  <button type="button" disabled={busy === r.id} onClick={() => cancel(r.id)} className="text-gray-600 hover:underline disabled:opacity-50">
                    {busy === r.id ? 'Cancelling' : 'Cancel request'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      <p className="mt-8 text-sm text-gray-600">Need something else? <Link href="/support" className="font-semibold text-emerald-800 underline underline-offset-4">Contact support</Link>.</p>
    </PageShell>
  )
}
