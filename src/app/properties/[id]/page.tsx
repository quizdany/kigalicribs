'use client'

import { use, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { MapPin, Bed, Bathtub, Ruler, House, PencilSimple, ArrowLeft, X, CaretLeft, CaretRight, Images, Check } from '@phosphor-icons/react'
import { ListingDetailSkeleton } from '@/components/Skeletons'
import PropertyBadges from '@/components/PropertyBadges'
import ContactUnlockButton from '@/components/ContactUnlockButton'
import OwnerActions from '@/components/OwnerActions'
import ListingUpgradeModal from '@/components/PremiumModal'
import PropertyLeadActions from '@/components/PropertyLeadActions'
import SaveButton from '@/components/SaveButton'
import ShareButton from '@/components/ShareButton'
import { RecentlyViewed } from '@/components/ListingRows'
import { formatRent } from '@/components/PropertyCard'
import { isListingAvailable } from '@/lib/marketplace-policy'
import { recordView } from '@/lib/saved'

export default function PropertyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const searchParams = useSearchParams()
  const [property, setProperty] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isOwner, setIsOwner] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [photo, setPhoto] = useState<number | null>(null)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)

  const fetchProperty = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      setSignedIn(!!session)
      // Owners get their own contact fields back; everyone else gets the public view.
      const res = await fetch(`/api/properties/${id}`, {
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : {},
      })
      const json = await res.json()
      if (!json?.success) throw new Error(json?.error || 'This home could not be loaded.')
      setProperty(json.data)
      setIsOwner(!!session?.user && json.data?.owner_id === session.user.id)
      recordView(id)
    } catch (err: any) {
      setError(err.message || 'This home could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchProperty() }, [id])

  // Arriving from the "new listing" form opens the upgrade offer once.
  useEffect(() => {
    if (searchParams.get('showUpgrade') === 'true' && isOwner && property?.listing_type === 'basic') setShowUpgradeModal(true)
  }, [searchParams, isOwner, property])

  const images: string[] = property?.images || []
  useEffect(() => {
    if (photo === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPhoto(null)
      if (e.key === 'ArrowRight') setPhoto((i) => (i === null ? i : Math.min(i + 1, images.length - 1)))
      if (e.key === 'ArrowLeft') setPhoto((i) => (i === null ? i : Math.max(i - 1, 0)))
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [photo, images.length])

  if (loading) return <ListingDetailSkeleton />

  if (error || !property) {
    return (
      <main className="tk-page bg-gray-50 px-4 py-24 text-center">
        <h1 className="tk-title">This home is not available</h1>
        <p className="mx-auto mt-4 text-gray-600">{error || 'The listing may have been removed by its owner.'}</p>
        <Link href="/properties" className="tk-button mt-8 inline-block bg-emerald-800 text-white hover:bg-emerald-900">Browse homes</Link>
      </main>
    )
  }

  const available = isListingAvailable({ status: property.status, expiresAt: property.listing_expires_at })
  const place = [property.address || property.location, property.district].filter(Boolean).join(', ')
  const type = property.property_type || property.type
  const facts = [
    type && { icon: House, label: type[0].toUpperCase() + type.slice(1) },
    property.bedrooms != null && { icon: Bed, label: property.bedrooms === 0 ? 'Studio' : `${property.bedrooms} ${property.bedrooms === 1 ? 'bedroom' : 'bedrooms'}` },
    property.bathrooms > 0 && { icon: Bathtub, label: `${property.bathrooms} ${property.bathrooms === 1 ? 'bathroom' : 'bathrooms'}` },
    property.size > 0 && { icon: Ruler, label: `${property.size} sq ft` },
  ].filter(Boolean) as { icon: typeof Bed; label: string }[]

  return (
    <main className="tk-page bg-gray-50 pb-24 text-gray-900 lg:pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link href="/properties" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-gray-900">
            <ArrowLeft weight="bold" className="h-4 w-4" /> All homes
          </Link>
          <div className="flex items-center gap-2">
            {isOwner && (
              <Link href={`/properties/${id}/edit`} className="inline-flex h-10 items-center gap-2 rounded-full border border-gray-200 bg-white px-4 text-sm font-semibold hover:bg-gray-50">
                <PencilSimple className="h-5 w-5" /> Edit
              </Link>
            )}
            <ShareButton title={property.title} text={`${property.title}, ${formatRent(property.price)} per month in ${property.district || 'Kigali'}`} />
            <div className="relative"><SaveButton id={id} title={property.title} className="border border-gray-200 shadow-none" /></div>
          </div>
        </div>

        {/* Photos: one large and up to four small on desktop, a single tappable photo on phones */}
        {images.length > 0 ? (
          <div className="relative overflow-hidden rounded-3xl">
            <div className={`grid h-64 gap-2 sm:h-96 lg:h-[480px] ${images.length >= 5 ? 'md:grid-cols-4 md:grid-rows-2' : images.length >= 2 ? 'md:grid-cols-2' : ''}`}>
              {images.slice(0, images.length >= 5 ? 5 : images.length >= 2 ? 2 : 1).map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setPhoto(i)}
                  aria-label={`Open photo ${i + 1} of ${images.length}`}
                  className={`group overflow-hidden bg-gray-100 ${i === 0 && images.length >= 5 ? 'md:col-span-2 md:row-span-2' : ''} ${i > 0 ? 'hidden md:block' : ''}`}
                >
                  <img src={src} alt={`${property.title}, photo ${i + 1}`} loading={i === 0 ? 'eager' : 'lazy'} className="h-full w-full object-cover transition-opacity duration-300 group-hover:opacity-90" />
                </button>
              ))}
            </div>
            {images.length > 1 && (
              <button type="button" onClick={() => setPhoto(0)} className="absolute bottom-4 right-4 inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold shadow-md hover:bg-gray-50">
                <Images className="h-5 w-5" /> {images.length} photos
              </button>
            )}
          </div>
        ) : (
          <div className="grid h-64 place-items-center rounded-3xl bg-gray-100 text-gray-500">The owner has not added photos yet</div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[2fr_1fr]">
          <div className="min-w-0 space-y-8">
            <header>
              <PropertyBadges
                listing_type={property.listing_type}
                verification_status={property.verification_status}
                listing_expires_at={property.listing_expires_at}
                featured_until={property.featured_until}
                isOwner={isOwner}
              />
              <h1 className="tk-title mt-2">{property.title}</h1>
              {place && <p className="mt-2 flex items-center gap-1 text-gray-600"><MapPin className="h-5 w-5 shrink-0" /> {place}</p>}
              <p className="mt-4">
                <span className="text-3xl font-bold tabular-nums">{formatRent(property.price)}</span>
                <span className="text-gray-600"> / month</span>
              </p>
              {facts.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-2">
                  {facts.map(({ icon: Icon, label }) => (
                    <li key={label} className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-medium">
                      <Icon className="h-5 w-5 text-emerald-800" /> {label}
                    </li>
                  ))}
                </ul>
              )}
            </header>

            {property.description && (
              <section>
                <h2 className="tk-section-title">About this home</h2>
                <p className="mt-2 whitespace-pre-line text-gray-700">{property.description}</p>
              </section>
            )}

            {property.amenities?.length > 0 && (
              <section>
                <h2 className="tk-section-title">What this home offers</h2>
                <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
                  {property.amenities.map((amenity: string) => (
                    <li key={amenity} className="flex items-center gap-2 capitalize text-gray-700">
                      <Check weight="bold" className="h-4 w-4 shrink-0 text-emerald-600" /> {amenity}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {property.created_at && (
              <p className="text-sm text-gray-500">Listed on {new Date(property.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            )}
          </div>

          <aside className="space-y-6">
            {!isOwner ? (
              <div id="contact" className="tk-surface scroll-mt-24 p-6 lg:sticky lg:top-24">
                <h2 className="tk-section-title mb-4">Contact the owner</h2>
                {available ? (
                  <ContactUnlockButton
                    propertyId={id}
                    propertyTitle={property.title}
                    propertyPrice={property.price}
                    propertyDistrict={property.district}
                  />
                ) : (
                  <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">This home is no longer available, so contact details and viewing requests are closed.</p>
                )}
                <PropertyLeadActions propertyId={id} available={available} />
                {signedIn && available && (
                  <Link href={`/contracts/new?propertyId=${id}`} className="mt-6 block text-sm font-semibold text-emerald-800 underline underline-offset-4">
                    Agreed terms? Prepare a lease agreement
                  </Link>
                )}
              </div>
            ) : (
              <>
                {property.verification_status === 'pending' ? (
                  <div className="rounded-2xl bg-amber-50 p-6">
                    <h2 className="tk-section-title text-amber-900">Verification in review</h2>
                    <p className="mt-2 text-sm text-amber-900">We received your payment. Reviews usually take one to two business days, and the verified badge appears here once approved.</p>
                  </div>
                ) : property.listing_type === 'basic' && (
                  <div className="rounded-2xl bg-emerald-50 p-6">
                    <h2 className="tk-section-title">Get this listing verified</h2>
                    <p className="mt-2 text-sm text-gray-700">A verified badge, six months of validity and more photos, from 30,000 RWF.</p>
                    <button type="button" onClick={() => setShowUpgradeModal(true)} className="tk-button mt-4 w-full bg-emerald-800 text-white hover:bg-emerald-900">See upgrade options</button>
                  </div>
                )}
                <OwnerActions
                  propertyId={id}
                  listing_type={property.listing_type}
                  listing_expires_at={property.listing_expires_at}
                  updated_at={property.updated_at}
                  onSuccess={fetchProperty}
                />
              </>
            )}
          </aside>
        </div>

        <RecentlyViewed excludeId={id} className="mt-24" />
      </div>

      {/* Phones: rent and the contact action stay within thumb reach while scrolling */}
      {!isOwner && available && (
        <div className="fixed inset-x-0 bottom-16 z-20 border-t border-gray-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-4">
            <p><span className="font-bold tabular-nums">{formatRent(property.price)}</span><span className="text-sm text-gray-600"> / month</span></p>
            <a href="#contact" className="tk-button bg-emerald-800 px-6 text-white hover:bg-emerald-900">Contact owner</a>
          </div>
        </div>
      )}

      {photo !== null && (
        <div role="dialog" aria-modal="true" aria-label="Photos" className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4">
          <button type="button" onClick={() => setPhoto(null)} aria-label="Close photos" className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full text-white hover:bg-white/20">
            <X className="h-6 w-6" />
          </button>
          <button type="button" onClick={() => setPhoto(photo - 1)} disabled={photo === 0} aria-label="Previous photo" className="absolute left-4 grid h-11 w-11 place-items-center rounded-full text-white hover:bg-white/20 disabled:opacity-30">
            <CaretLeft className="h-8 w-8" />
          </button>
          <figure className="flex max-w-5xl flex-col items-center">
            <img src={images[photo]} alt={`${property.title}, photo ${photo + 1}`} className="max-h-[80vh] max-w-full rounded-lg object-contain" />
            <figcaption className="mt-4 text-sm font-medium tabular-nums text-white">{photo + 1} / {images.length}</figcaption>
          </figure>
          <button type="button" onClick={() => setPhoto(photo + 1)} disabled={photo === images.length - 1} aria-label="Next photo" className="absolute right-4 grid h-11 w-11 place-items-center rounded-full text-white hover:bg-white/20 disabled:opacity-30">
            <CaretRight className="h-8 w-8" />
          </button>
        </div>
      )}

      {showUpgradeModal && (
        <ListingUpgradeModal
          isOpen={showUpgradeModal}
          onCloseAction={() => setShowUpgradeModal(false)}
          propertyId={id}
          currentListingType={property?.listing_type}
        />
      )}
    </main>
  )
}
