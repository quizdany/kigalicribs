'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import PageShell, { EmptyState, ListSkeleton, Notice, SignInPrompt, authHeaders, ownerTabs } from '@/components/PageShell'
import PropertyBadges from '@/components/PropertyBadges'
import { formatRent } from '@/components/PropertyCard'

export default function OwnerPropertiesPage() {
  const [properties, setProperties] = useState<any[] | null>(null)
  const [signedOut, setSignedOut] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState('')

  async function load() {
    setError('')
    const headers = await authHeaders()
    setSignedOut(!headers)
    if (!headers) return setProperties([])
    try {
      const res = await fetch('/api/owners/properties', { headers, cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setProperties(json.properties)
    } catch (e) {
      setProperties([])
      setError((e as Error).message)
    }
  }
  useEffect(() => { load() }, [])

  async function setStatus(id: string, title: string, status: string) {
    const headers = await authHeaders()
    if (!headers) return
    setBusy(id)
    setNotice('')
    try {
      const res = await fetch(`/api/properties/${id}`, { method: 'PATCH', headers, body: JSON.stringify({ status }) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setNotice(`${title} is now marked ${status}.`)
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  return (
    <PageShell title="My properties" intro="Keep rent and availability current. Homes marked rented or under maintenance are hidden from search." tabs={ownerTabs}>
      <Notice kind="error">{error}</Notice>
      <Notice>{notice}</Notice>
      {!properties ? (
        <ListSkeleton />
      ) : signedOut ? (
        <SignInPrompt message="Sign in to manage the homes you have listed." />
      ) : !properties.length && !error ? (
        <EmptyState title="You have not listed a home yet" body="A listing takes a few minutes: photos, rent, location and how to reach you." action={{ href: '/properties/new', label: 'List a property' }} />
      ) : (
        <div className="grid gap-4">
          {properties.map((p) => (
            <article key={p.id} className="flex flex-col gap-4 rounded-2xl bg-white p-4 sm:flex-row sm:items-center">
              <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-gray-100 sm:w-32">
                {p.images?.[0] && <img src={p.images[0]} alt="" loading="lazy" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <PropertyBadges verification_status={p.verification_status} listing_type={p.verification_status === 'verified' ? 'verified' : 'basic'} isOwner />
                <h2 className="tk-section-title mt-1 truncate">{p.title}</h2>
                <p className="text-sm text-gray-600">{[p.location, `${formatRent(p.price)} / month`].filter(Boolean).join(' · ')}</p>
                <p className="mt-2 flex gap-6 text-sm font-semibold">
                  <Link href={`/properties/${p.id}`} className="text-emerald-800 hover:underline">View</Link>
                  <Link href={`/properties/${p.id}/edit`} className="text-emerald-800 hover:underline">Edit</Link>
                </p>
              </div>
              <label className="shrink-0 text-sm font-medium text-gray-700">Availability
                <select className="tk-field mt-1 block w-full border bg-white sm:w-44" value={p.status} disabled={busy === p.id} onChange={(e) => setStatus(p.id, p.title, e.target.value)}>
                  <option value="available">Available</option>
                  <option value="rented">Rented</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </label>
            </article>
          ))}
        </div>
      )}
    </PageShell>
  )
}
