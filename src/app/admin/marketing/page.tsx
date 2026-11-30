'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import PageShell, { EmptyState, ListSkeleton, Notice, SignInPrompt, StatusPill, authHeaders, formatDateTime } from '@/components/PageShell'
import { formatRent } from '@/components/PropertyCard'

type Draft = {
  id: string
  agent: 'listing_promoter' | 'growth_analyst'
  property_id: string | null
  content: Record<string, string | string[]>
  metrics: Record<string, unknown> | null
  status: 'pending' | 'approved' | 'rejected' | 'posted'
  created_at: string
  listing: { id: string; title: string; district: string | null; price: number; images: string[] | null } | null
}

const adminTabs = [
  { href: '/admin/marketing', label: 'Marketing drafts' },
  { href: '/admin/agents', label: 'Requests queue' },
  { href: '/admin/verifications', label: 'Verifications' },
]

// The Promoter's fields, in the order a reviewer reads them.
const promoterFields: [string, string][] = [
  ['caption_rw', 'Caption, Kinyarwanda'],
  ['caption_en', 'Caption, English'],
  ['whatsapp_status', 'WhatsApp Status'],
  ['video_script', 'Video shots'],
  ['hashtags', 'Hashtags'],
]
const asText = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join('\n') : v || '')

export default function MarketingQueuePage() {
  const [drafts, setDrafts] = useState<Draft[] | null>(null)
  const [state, setState] = useState<'ok' | 'signedOut' | 'forbidden'>('ok')
  const [configured, setConfigured] = useState(true)
  const [waiting, setWaiting] = useState(0)
  const [filter, setFilter] = useState<'pending' | 'all'>('pending')
  const [edits, setEdits] = useState<Record<string, Record<string, string>>>({})
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')

  async function load() {
    const headers = await authHeaders()
    if (!headers) { setState('signedOut'); return setDrafts([]) }
    try {
      const res = await fetch('/api/admin/marketing', { headers, cache: 'no-store' })
      const json = await res.json()
      if (res.status === 403) { setState('forbidden'); return setDrafts([]) }
      if (!res.ok) throw new Error(json.error)
      setState('ok')
      setDrafts(json.drafts)
      setConfigured(json.configured)
      setWaiting(json.waiting)
    } catch (e) {
      setDrafts([])
      setError((e as Error).message)
    }
  }
  useEffect(() => { load() }, [])

  async function call(method: 'POST' | 'PATCH', body: object, busyKey: string, done: string) {
    const headers = await authHeaders()
    if (!headers) return
    setBusy(busyKey)
    setNotice('')
    setError('')
    try {
      const res = await fetch('/api/admin/marketing', { method, headers, body: JSON.stringify(body) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      await load()
      setNotice(done)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  // Edited text goes back in the shape it came in: lists stay lists.
  const editedContent = (d: Draft) =>
    Object.fromEntries(Object.entries(edits[d.id] || {}).map(([k, v]) => [k, Array.isArray(d.content[k]) ? v.split('\n').map((s) => s.trim()).filter(Boolean) : v]))
  const review = (d: Draft, status: Draft['status'], done: string) => call('PATCH', { id: d.id, status, content: editedContent(d) }, d.id, done)

  async function copy(key: string, text: string) {
    try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(''), 1500) } catch { /* clipboard blocked */ }
  }

  const shown = (drafts || []).filter((d) => filter === 'all' || d.status === 'pending')
  const field = 'tk-field mt-1 w-full border bg-white text-sm'

  return (
    <PageShell title="Marketing drafts" intro="The agents write, you decide. Nothing here is published until you approve it and post it yourself." tabs={adminTabs}>
      <Notice kind="error">{error}</Notice>
      <Notice>{notice}</Notice>

      {!drafts ? (
        <ListSkeleton />
      ) : state === 'signedOut' ? (
        <SignInPrompt message="Sign in with an admin account to review drafts." />
      ) : state === 'forbidden' ? (
        <EmptyState title="Admins only" body="This queue is limited to TuraKGL admin accounts." />
      ) : (
        <>
          {!configured && (
            <p className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              The agents are switched off: add <code>OPENAI_API_KEY</code> and <code>OPENAI_MODEL</code> to the server environment to let them write.
            </p>
          )}

          <div className="mb-8 flex flex-wrap items-center gap-3">
            <button type="button" disabled={!configured || !!busy || !waiting} onClick={() => call('POST', { agent: 'listing_promoter' }, 'promoter', 'New listing draft ready for review.')} className="tk-button bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-40">
              {busy === 'promoter' ? 'Writing' : `Draft next listing (${waiting} waiting)`}
            </button>
            <button type="button" disabled={!configured || !!busy} onClick={() => call('POST', { agent: 'growth_analyst' }, 'analyst', 'Weekly report ready.')} className="tk-button border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40">
              {busy === 'analyst' ? 'Writing' : 'Write weekly report'}
            </button>
            <label className="ml-auto text-sm font-medium text-gray-700">Show
              <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="tk-field ml-2 border bg-white">
                <option value="pending">Waiting for review</option>
                <option value="all">Everything</option>
              </select>
            </label>
          </div>

          {!shown.length ? (
            <EmptyState title={filter === 'pending' ? 'Nothing waiting for review' : 'No drafts yet'} body="New listings are drafted every morning, and the weekly report arrives on Sunday. You can also run either agent with the buttons above." />
          ) : (
            <div className="grid gap-6">
              {shown.map((d) => (
                <article key={d.id} className="rounded-2xl bg-white p-6">
                  <header className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-4">
                      {d.listing?.images?.[0] && <img src={d.listing.images[0]} alt="" className="h-16 w-20 shrink-0 rounded-lg object-cover" />}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-emerald-800">{d.agent === 'growth_analyst' ? 'Growth Analyst' : 'Listing Promoter'}</p>
                        <h2 className="tk-section-title truncate">
                          {d.agent === 'growth_analyst' ? 'Weekly report' : d.listing ? <Link href={`/properties/${d.listing.id}`} className="hover:underline">{d.listing.title}</Link> : 'Listing removed'}
                        </h2>
                        <p className="text-sm text-gray-500">
                          {[d.listing && `${d.listing.district || 'Kigali'} · ${formatRent(d.listing.price)}`, formatDateTime(d.created_at)].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </div>
                    <StatusPill status={d.status === 'approved' || d.status === 'posted' ? 'confirmed' : d.status === 'rejected' ? 'declined' : 'pending'} label={d.status === 'pending' ? 'Waiting for review' : d.status} />
                  </header>

                  {d.agent === 'growth_analyst' ? (
                    <div className="mt-6 space-y-4 text-gray-700">
                      <p className="text-lg font-semibold text-gray-900">{asText(d.content.headline)}</p>
                      <p>{asText(d.content.summary)}</p>
                      {(['going_well', 'needs_attention'] as const).map((k) => Array.isArray(d.content[k]) && (d.content[k] as string[]).length > 0 && (
                        <div key={k}>
                          <h3 className="text-sm font-semibold text-gray-900">{k === 'going_well' ? 'Going well' : 'Needs attention'}</h3>
                          <ul className="mt-1 list-disc space-y-1 pl-5">{(d.content[k] as string[]).map((line) => <li key={line}>{line}</li>)}</ul>
                        </div>
                      ))}
                      <p className="rounded-xl bg-emerald-50 p-4"><span className="font-semibold text-emerald-900">This week: </span>{asText(d.content.recommendation)}</p>
                      {d.metrics && (
                        <details className="text-sm">
                          <summary className="cursor-pointer font-semibold text-emerald-800">The numbers behind this report</summary>
                          <pre className="mt-2 overflow-x-auto rounded-xl bg-gray-50 p-4 text-xs">{JSON.stringify(d.metrics, null, 2)}</pre>
                        </details>
                      )}
                    </div>
                  ) : (
                    <div className="mt-6 grid gap-4 md:grid-cols-2">
                      {asText(d.content.review_note) && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 md:col-span-2"><span className="font-semibold">Check first: </span>{asText(d.content.review_note)}</p>}
                      {promoterFields.map(([key, label]) => {
                        const value = edits[d.id]?.[key] ?? asText(d.content[key])
                        const copyText = key === 'hashtags' ? value.split('\n').filter(Boolean).map((h) => `#${h.replace(/^#/, '')}`).join(' ') : value
                        return (
                          <label key={key} className="block text-sm font-medium text-gray-700">
                            <span className="flex items-center justify-between">
                              {label}
                              <button type="button" onClick={() => copy(`${d.id}-${key}`, copyText)} className="text-xs font-semibold text-emerald-800 hover:underline">{copied === `${d.id}-${key}` ? 'Copied' : 'Copy'}</button>
                            </span>
                            <textarea
                              rows={key === 'whatsapp_status' || key === 'hashtags' ? 3 : 6}
                              value={value}
                              disabled={d.status !== 'pending'}
                              onChange={(e) => setEdits({ ...edits, [d.id]: { ...edits[d.id], [key]: e.target.value } })}
                              className={field}
                            />
                          </label>
                        )
                      })}
                    </div>
                  )}

                  <footer className="mt-6 flex flex-wrap gap-3">
                    {d.status === 'pending' && d.agent === 'listing_promoter' && (
                      <>
                        <button type="button" disabled={!!busy} onClick={() => review(d, 'approved', 'Approved. Copy each piece and post it.')} className="tk-button bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-40">{edits[d.id] ? 'Save edits and approve' : 'Approve'}</button>
                        <button type="button" disabled={!!busy} onClick={() => review(d, 'rejected', 'Draft rejected.')} className="tk-button text-rose-700 hover:bg-rose-50 disabled:opacity-40">Reject</button>
                      </>
                    )}
                    {d.status === 'pending' && d.agent === 'growth_analyst' && (
                      <button type="button" disabled={!!busy} onClick={() => review(d, 'approved', 'Report marked as read.')} className="tk-button border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40">Mark as read</button>
                    )}
                    {d.status === 'approved' && d.agent === 'listing_promoter' && (
                      <button type="button" disabled={!!busy} onClick={() => review(d, 'posted', 'Marked as posted.')} className="tk-button border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40">Mark as posted</button>
                    )}
                  </footer>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </PageShell>
  )
}
