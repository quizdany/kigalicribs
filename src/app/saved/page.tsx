'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import PropertyCard, { PropertyCardSkeleton, PropertyGrid, type ListingSummary } from '@/components/PropertyCard'
import { RecentlyViewed } from '@/components/ListingRows'
import { useSavedHomes } from '@/lib/saved'

export default function SavedPage() {
  const { saved } = useSavedHomes()
  const key = saved.join(',')
  const [homes, setHomes] = useState<ListingSummary[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!key) return setHomes([])
    let live = true
    setError('')
    fetch(`/api/properties?ids=${key}&perPage=20`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok || !json.success) throw new Error(json.error || 'Unable to load your saved homes.')
        // Keep the order the homes were saved in, newest first.
        if (live) setHomes(key.split(',').map((id) => json.data.find((p: ListingSummary) => p.id === id)).filter(Boolean))
      })
      .catch((e) => { if (live) setError(e.message) })
    return () => { live = false }
  }, [key])

  const gone = homes ? saved.length - homes.length : 0

  return (
    <main className="tk-page bg-gray-50 text-gray-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="tk-title">Saved homes</h1>
        <p className="mt-2 text-gray-600">Saved on this device, so there is nothing to sign in to.</p>

        <div className="mt-8">
          {error ? (
            <p role="alert" className="rounded-2xl bg-white p-8 text-center text-gray-700">{error}</p>
          ) : !homes ? (
            <PropertyGrid>{saved.slice(0, 3).map((id) => <PropertyCardSkeleton key={id} />)}</PropertyGrid>
          ) : !saved.length ? (
            <div className="rounded-2xl bg-white px-6 py-12 text-center">
              <h2 className="tk-section-title">Nothing saved yet</h2>
              <p className="mt-2 text-gray-600">Tap the heart on any home to keep it here while you compare.</p>
              <Link href="/properties" className="tk-button mt-6 inline-block bg-emerald-800 text-white hover:bg-emerald-900">Browse homes</Link>
            </div>
          ) : (
            <>
              {gone > 0 && (
                <p className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  {gone} saved {gone === 1 ? 'home is' : 'homes are'} no longer available and {gone === 1 ? 'is' : 'are'} hidden.
                </p>
              )}
              <PropertyGrid>{homes.map((p) => <PropertyCard key={p.id} property={p} />)}</PropertyGrid>
            </>
          )}
        </div>

        <RecentlyViewed className="mt-16" />
      </div>
    </main>
  )
}
