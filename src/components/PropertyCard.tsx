import Link from 'next/link'
import PropertyBadges from '@/components/PropertyBadges'
import SaveButton from '@/components/SaveButton'

export type ListingSummary = {
  id: string
  title: string
  price: number
  district?: string | null
  location?: string | null
  address?: string | null
  bedrooms?: number | null
  bathrooms?: number | null
  property_type?: string | null
  images?: string[] | null
  listing_type?: 'basic' | 'verified' | 'premium_verified'
  verification_status?: 'none' | 'pending' | 'verified' | 'rejected'
  featured_until?: string | null
}

export const formatRent = (price: number) => `${Number(price).toLocaleString('en-US')} RWF`

export function listingFacts(p: ListingSummary) {
  return [
    p.bedrooms != null && (p.bedrooms === 0 ? 'Studio' : `${p.bedrooms} bed`),
    p.bathrooms != null && p.bathrooms > 0 && `${p.bathrooms} bath`,
    p.property_type && p.property_type !== 'studio' && p.property_type[0].toUpperCase() + p.property_type.slice(1),
  ].filter(Boolean).join(' · ')
}

// The one listing card used on the home page, search, saved homes and recently viewed.
export default function PropertyCard({ property: p, priority = false }: { property: ListingSummary; priority?: boolean }) {
  const place = p.district || p.location || p.address
  return (
    <article className="property-card group relative">
      <Link href={`/properties/${p.id}`} className="block rounded-2xl">
        <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-gray-100">
          {p.images?.[0] ? (
            <img
              src={p.images[0]}
              alt={`${p.title}${place ? ` in ${place}` : ''}`}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="grid h-full place-items-center text-sm text-gray-500">No photo yet</div>
          )}
        </div>
        <div className="px-2 pt-3">
          <PropertyBadges listing_type={p.listing_type} verification_status={p.verification_status} featured_until={p.featured_until} />
          <h3 className="mt-1 line-clamp-1 font-semibold text-gray-900">{p.title}</h3>
          <p className="line-clamp-1 text-sm text-gray-600">
            {[place && `${place}, Kigali`, listingFacts(p)].filter(Boolean).join(' · ')}
          </p>
          <p className="mt-2 text-gray-900">
            <span className="font-semibold tabular-nums">{formatRent(p.price)}</span>
            <span className="text-sm text-gray-600"> / month</span>
          </p>
        </div>
      </Link>
      <SaveButton id={p.id} title={p.title} className="absolute right-5 top-5" />
    </article>
  )
}

export function PropertyCardSkeleton() {
  return (
    <div className="rounded-3xl bg-white p-3 pb-6" aria-hidden="true">
      <div className="tk-skeleton aspect-[4/3] w-full rounded-2xl" />
      <div className="tk-skeleton mx-2 mt-4 h-5 w-3/4" />
      <div className="tk-skeleton mx-2 mt-2 h-4 w-1/2" />
      <div className="tk-skeleton mx-2 mt-3 h-5 w-1/3" />
    </div>
  )
}

export function PropertyGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
}
