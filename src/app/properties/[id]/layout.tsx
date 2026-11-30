import type { Metadata } from 'next'
import { publicClient } from '@/lib/agent-tools'

type Params = { params: Promise<{ id: string }> }

// Public fields only: enough for the tab title, link previews and search engines.
async function getListing(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  try {
    const { data } = await publicClient()
      .from('properties')
      .select('id,title,description,price,district,bedrooms,bathrooms,property_type,images,status')
      .eq('id', id)
      .maybeSingle()
    return data
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params
  const listing = await getListing(id)
  if (!listing) return { title: 'Home for rent in Kigali' }
  const rent = `${Number(listing.price).toLocaleString('en-US')} RWF per month`
  const title = `${listing.title}, ${listing.district || 'Kigali'}`
  const description = `${rent}. ${String(listing.description || '').replace(/\s+/g, ' ').slice(0, 140)}`
  const images = listing.images?.[0] ? [{ url: listing.images[0], alt: listing.title }] : undefined
  return {
    title,
    description,
    alternates: { canonical: `/properties/${id}` },
    openGraph: { title, description, type: 'website', url: `/properties/${id}`, images },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function ListingLayout({ children, params }: Params & { children: React.ReactNode }) {
  const { id } = await params
  const listing = await getListing(id)
  const schema = listing && {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: listing.title,
    description: listing.description,
    image: listing.images?.slice(0, 5),
    offers: {
      '@type': 'Offer',
      price: listing.price,
      priceCurrency: 'RWF',
      availability: listing.status === 'available' ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
    },
    address: { '@type': 'PostalAddress', addressLocality: listing.district || 'Kigali', addressCountry: 'RW' },
  }
  return (
    <>
      {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\u003c') }} />}
      {children}
    </>
  )
}
