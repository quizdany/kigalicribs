'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import PageShell, { EmptyState, ListSkeleton, Notice, SignInPrompt, StatusPill, authHeaders, formatDateTime, ownerTabs } from '@/components/PageShell'

type Inquiry = { id: string; property_id: string; property_title: string; message: string; status: string; created_at: string; reply?: string }
const closed = (status: string) => ['confirmed', 'declined', 'cancelled'].includes(status)
const statusText: Record<string, string> = { pending: 'New', reviewed: 'Replied', confirmed: 'Confirmed', declined: 'Declined', cancelled: 'Cancelled by renter' }

export default function InquiriesPage() {
  const [rows, setRows] = useState<Inquiry[] | null>(null)
  const [signedOut, setSignedOut] = useState(false)
  const [replies, setReplies] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  async function load() {
    setError('')
    const headers = await authHeaders()
    setSignedOut(!headers)
    if (!headers) return setRows([])
    try {
      const res = await fetch('/api/owners/inquiries', { headers, cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setRows(json.requests)
      setReplies(Object.fromEntries(json.requests.map((r: Inquiry) => [r.id, r.reply || ''])))
    } catch (e) {
      setRows([])
      setError((e as Error).message)
    }
  }
  useEffect(() => { load() }, [])

  async function respond(id: string, decision: 'reviewed' | 'confirmed' | 'declined') {
    const headers = await authHeaders()
    if (!headers) return
    setBusy(id)
    setNotice('')
    setError('')
    try {
      const res = await fetch('/api/owners/inquiries', { method: 'PATCH', headers, body: JSON.stringify({ id, reply: replies[id], decision }) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      await load()
      setNotice(decision === 'confirmed' ? 'Viewing confirmed. The renter can see your reply in My requests.' : decision === 'declined' ? 'Request declined. The renter can see your reply.' : 'Reply sent. The renter can see it in My requests.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  return (
    <PageShell title="Viewing requests" intro="Renters who want to see your homes. Reply with a time, confirm the visit or decline." tabs={ownerTabs}>
      <Notice kind="error">{error}</Notice>
      <Notice>{notice}</Notice>
      {!rows ? (
        <ListSkeleton />
      ) : signedOut ? (
        <SignInPrompt message="Sign in to see requests for your listings." />
      ) : !rows.length && !error ? (
        <EmptyState title="No viewing requests yet" body="When a renter asks to see one of your homes, the request appears here." action={{ href: '/owners/properties', label: 'Check my listings' }} />
      ) : (
        <div className="grid gap-4">
          {rows.map((r) => (
            <article key={r.id} className="rounded-2xl bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="tk-section-title"><Link href={`/properties/${r.property_id}`} className="hover:underline">{r.property_title}</Link></h2>
                <StatusPill status={r.status} label={statusText[r.status]} />
              </div>
              <time className="mt-1 block text-sm text-gray-500">{formatDateTime(r.created_at)}</time>
              <p className="mt-4 whitespace-pre-wrap break-words text-gray-700">{r.message}</p>
              {closed(r.status) ? (
                r.reply && <p className="mt-4 whitespace-pre-wrap rounded-xl bg-emerald-50 p-4 text-gray-800">{r.reply}</p>
              ) : (
                <>
                  <label className="mt-6 block text-sm font-medium text-gray-700">Your reply
                    <textarea rows={3} maxLength={3000} value={replies[r.id] || ''} onChange={(e) => setReplies({ ...replies, [r.id]: e.target.value })} className="tk-field mt-1 w-full border" placeholder="For example: Saturday 14 November at 10:00 works. Call me when you reach the gate." />
                  </label>
                  <p className="mt-1 text-xs text-gray-500">To confirm, include the agreed date and time.</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button type="button" disabled={!!busy || (replies[r.id] || '').trim().length < 10} onClick={() => respond(r.id, 'confirmed')} className="tk-button bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-40">Confirm viewing</button>
                    <button type="button" disabled={!!busy || !(replies[r.id] || '').trim()} onClick={() => respond(r.id, 'reviewed')} className="tk-button border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40">Send reply</button>
                    <button type="button" disabled={!!busy || !(replies[r.id] || '').trim()} onClick={() => respond(r.id, 'declined')} className="tk-button text-rose-700 hover:bg-rose-50 disabled:opacity-40">Decline</button>
                  </div>
                </>
              )}
            </article>
          ))}
        </div>
      )}
    </PageShell>
  )
}
