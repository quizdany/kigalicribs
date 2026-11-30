'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import PropertyCard, { PropertyCardSkeleton, PropertyGrid, type ListingSummary } from '@/components/PropertyCard'
import { useRecentHomes } from '@/lib/saved'

async function fetchListings(query: string): Promise<ListingSummary[]> {
  const res = await fetch(`/api/properties?${query}`, { cache: 'no-store' })
  const json = await res.json()
  if (!res.ok || !json?.success) throw new Error(json?.error || 'Unable to load homes')
  return json.data || []
}

// Newest available homes, shown on the home page.
export function LatestHomes() {
  const [homes, setHomes] = useState<ListingSummary[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = () => {
    setFailed(false)
    setHomes(null)
    fetchListings('perPage=6').then(setHomes).catch(() => setFailed(true))
  }
  useEffect(load, [])

  if (failed) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center" role="alert">
        <p className="text-gray-700">We could not load the latest homes. Check your connection and try again.</p>
        <button type="button" onClick={load} className="tk-button mt-4 bg-emerald-800 text-white hover:bg-emerald-900">Try again</button>
      </div>
    )
  }
  if (!homes) {
    return (
      <div aria-busy="true" aria-label="Loading homes">
        <PropertyGrid>{[0, 1, 2].map((i) => <PropertyCardSkeleton key={i} />)}</PropertyGrid>
      </div>
    )
  }
  if (!homes.length) {
    return (
      <div className="rounded-2xl bg-white px-6 py-12 text-center">
        <h3 className="tk-section-title text-gray-900">No homes listed yet</h3>
        <p className="mt-2 text-gray-600">If you own a place in Kigali, yours can be the first one renters see.</p>
        <Link href="/properties/new" className="tk-button mt-6 inline-block bg-emerald-800 text-white hover:bg-emerald-900">List your home</Link>
      </div>
    )
  }
  return <PropertyGrid>{homes.map((p, i) => <PropertyCard key={p.id} property={p} priority={i < 3} />)}</PropertyGrid>
}

// Homes this browser opened recently; renders nothing until there is something to show.
export function RecentlyViewed({ excludeId, className = '' }: { excludeId?: string; className?: string }) {
  const ids = useRecentHomes().filter((id) => id !== excludeId).slice(0, 3)
  const key = ids.join(',')
  const [homes, setHomes] = useState<ListingSummary[]>([])

  useEffect(() => {
    if (!key) return setHomes([])
    let live = true
    fetchListings(`ids=${key}&perPage=3`)
      .then((list) => { if (live) setHomes(key.split(',').map((id) => list.find((p) => p.id === id)).filter(Boolean) as ListingSummary[]) })
      .catch(() => { if (live) setHomes([]) })
    return () => { live = false }
  }, [key])

  if (!homes.length) return null
  return (
    <section className={className} aria-labelledby="recently-viewed">
      <h2 id="recently-viewed" className="mb-6 text-2xl font-bold tracking-tight text-gray-900">Pick up where you left off</h2>
      <PropertyGrid>{homes.map((p) => <PropertyCard key={p.id} property={p} />)}</PropertyGrid>
    </section>
  )
}
