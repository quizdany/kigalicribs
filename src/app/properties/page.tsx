'use client'

import { useEffect, useRef, useState } from 'react'
import PropertyCard, { PropertyCardSkeleton, PropertyGrid, type ListingSummary } from '@/components/PropertyCard'

const PER_PAGE = 12
const empty = { location: '', maxPrice: '', bedrooms: '', propertyType: 'all', sort: 'newest' }
type Filters = typeof empty

const field = 'tk-field mt-1 w-full border bg-white text-gray-900'

export default function PropertiesPage() {
  const [filters, setFilters] = useState<Filters>(empty)
  const [homes, setHomes] = useState<ListingSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [copied, setCopied] = useState(false)
  const results = useRef<HTMLDivElement>(null)

  async function load(f: Filters, p = 1) {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      for (const [k, v] of Object.entries(f)) if (v && v !== empty[k as keyof Filters]) params.set(k, v)
      // Keep the address bar shareable: it always describes the current search.
      const url = new URL(window.location.href)
      url.search = params.toString()
      window.history.replaceState(null, '', url)

      params.set('page', String(p))
      params.set('perPage', String(PER_PAGE))
      const res = await fetch(`/api/properties?${params}`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Unable to load homes.')
      setHomes(json.data)
      setTotal(json.pagination.total)
      setHasMore(json.pagination.hasMore)
      setPage(p)
    } catch (e) {
      setError((e as Error).message)
      setHomes([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const initial = { ...empty }
    for (const k of Object.keys(initial) as (keyof Filters)[]) if (params.get(k)) initial[k] = params.get(k)!
    setFilters(initial)
    load(initial)
  }, [])

  // Dropdowns apply immediately; text fields wait for Enter or the Search button.
  const pick = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch }
    setFilters(next)
    load(next)
  }
  const goTo = (p: number) => {
    load(filters, p)
    results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const filtered = Object.entries(filters).some(([k, v]) => v !== empty[k as keyof Filters])

  return (
    <main className="tk-page bg-gray-50 text-gray-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="tk-title">Homes for rent in Kigali</h1>
        <p className="mt-2 text-gray-600">Every listing is posted by its owner. Confirm availability with them before making arrangements.</p>

        <form
          onSubmit={(e) => { e.preventDefault(); load(filters) }}
          role="search"
          className="mt-6 grid gap-4 rounded-2xl bg-white p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] lg:items-end"
        >
          <label className="block text-sm font-medium text-gray-700">Neighbourhood
            <input className={field} value={filters.location} maxLength={100} placeholder="Kicukiro" onChange={(e) => setFilters({ ...filters, location: e.target.value })} />
          </label>
          <label className="block text-sm font-medium text-gray-700">Max rent (RWF)
            <input className={field} type="number" inputMode="numeric" min="0" max="100000000" step="10000" placeholder="Any" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
          </label>
          <label className="block text-sm font-medium text-gray-700">Bedrooms
            <select className={field} value={filters.bedrooms} onChange={(e) => pick({ bedrooms: e.target.value })}>
              <option value="">Any</option>
              {[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n === 0 ? 'Studio' : n}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-gray-700">Type
            <select className={`${field} capitalize`} value={filters.propertyType} onChange={(e) => pick({ propertyType: e.target.value })}>
              {['all', 'apartment', 'house', 'studio', 'room'].map((t) => <option key={t} value={t}>{t === 'all' ? 'Any' : t}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-gray-700">Sort by
            <select className={field} value={filters.sort} onChange={(e) => pick({ sort: e.target.value })}>
              <option value="newest">Newest</option>
              <option value="price_asc">Lowest rent</option>
              <option value="price_desc">Highest rent</option>
            </select>
          </label>
          <button disabled={loading} className="tk-button bg-emerald-800 px-6 text-white hover:bg-emerald-900 disabled:opacity-50">Search</button>
        </form>

        <div ref={results} className="mt-8 flex min-h-6 scroll-mt-24 flex-wrap items-center justify-between gap-4 text-sm text-gray-600">
          <p role="status" aria-live="polite">{loading ? 'Searching' : error ? '' : `${total} ${total === 1 ? 'home' : 'homes'} available`}</p>
          <p className="flex gap-6">
            {filtered && <button type="button" onClick={() => { setFilters(empty); load(empty) }} className="font-semibold text-emerald-800 hover:underline">Clear filters</button>}
            <button
              type="button"
              onClick={async () => {
                try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* clipboard blocked */ }
              }}
              className="font-semibold text-emerald-800 hover:underline"
            >
              {copied ? 'Link copied' : 'Copy search link'}
            </button>
          </p>
        </div>

        <div className="mt-4">
          {error ? (
            <div role="alert" className="rounded-2xl bg-white p-8 text-center">
              <p className="text-gray-700">{error}</p>
              <button type="button" onClick={() => load(filters, page)} className="tk-button mt-4 bg-emerald-800 text-white hover:bg-emerald-900">Try again</button>
            </div>
          ) : loading ? (
            <PropertyGrid>{Array.from({ length: 6 }, (_, i) => <PropertyCardSkeleton key={i} />)}</PropertyGrid>
          ) : !homes.length ? (
            <div className="rounded-2xl bg-white px-6 py-12 text-center">
              <h2 className="tk-section-title">No homes match this search</h2>
              <p className="mt-2 text-gray-600">Try a nearby neighbourhood, a higher budget or fewer bedrooms.</p>
              <button type="button" onClick={() => { setFilters(empty); load(empty) }} className="tk-button mt-6 bg-emerald-800 text-white hover:bg-emerald-900">Show all homes</button>
            </div>
          ) : (
            <PropertyGrid>{homes.map((p, i) => <PropertyCard key={p.id} property={p} priority={i < 3} />)}</PropertyGrid>
          )}
        </div>

        {!error && !loading && total > PER_PAGE && (
          <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-6 text-sm">
            <button disabled={page <= 1} onClick={() => goTo(page - 1)} className="tk-button border border-gray-200 bg-white px-6 hover:bg-gray-50 disabled:opacity-40">Previous</button>
            <span className="tabular-nums text-gray-600">Page {page} of {Math.ceil(total / PER_PAGE)}</span>
            <button disabled={!hasMore} onClick={() => goTo(page + 1)} className="tk-button border border-gray-200 bg-white px-6 hover:bg-gray-50 disabled:opacity-40">Next</button>
          </nav>
        )}
      </div>
    </main>
  )
}
