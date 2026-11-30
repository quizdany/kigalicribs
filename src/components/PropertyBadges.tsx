import { SealCheck, Star, Clock, WarningCircle } from '@phosphor-icons/react/dist/ssr'

interface PropertyBadgesProps {
  listing_type?: 'basic' | 'verified' | 'premium_verified'
  verification_status?: 'none' | 'pending' | 'verified' | 'rejected'
  listing_expires_at?: string | null
  featured_until?: string | null
  priority_until?: string | null
  // Verification progress and expiry are the owner's business only.
  isOwner?: boolean
}

const badge = 'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold'

export default function PropertyBadges({
  listing_type = 'basic',
  verification_status = 'none',
  listing_expires_at,
  featured_until,
  isOwner = false,
}: PropertyBadgesProps) {
  const now = Date.now()
  const daysLeft = listing_expires_at ? Math.ceil((new Date(listing_expires_at).getTime() - now) / 86_400_000) : null
  const verified = verification_status === 'verified' && listing_type !== 'basic'
  const featured = !!featured_until && new Date(featured_until).getTime() > now

  const items = [
    verified && (
      <span key="verified" className={`${badge} bg-emerald-100 text-emerald-800`}>
        <SealCheck weight="fill" className="h-4 w-4" />
        {listing_type === 'premium_verified' ? 'Premium verified' : 'Verified'}
      </span>
    ),
    featured && (
      <span key="featured" className={`${badge} bg-amber-100 text-amber-800`}>
        <Star weight="fill" className="h-4 w-4" />
        Featured
      </span>
    ),
    isOwner && verification_status === 'pending' && (
      <span key="pending" className={`${badge} bg-amber-100 text-amber-800`}>
        <Clock className="h-4 w-4" />
        Verification pending
      </span>
    ),
    isOwner && verification_status === 'rejected' && (
      <span key="rejected" className={`${badge} bg-rose-100 text-rose-700`}>
        <WarningCircle className="h-4 w-4" />
        Verification rejected
      </span>
    ),
    isOwner && daysLeft !== null && daysLeft > 0 && daysLeft <= 30 && (
      <span key="expiring" className={`${badge} bg-amber-100 text-amber-800`}>
        <Clock className="h-4 w-4" />
        Expires in {daysLeft} {daysLeft === 1 ? 'day' : 'days'}
      </span>
    ),
    isOwner && daysLeft !== null && daysLeft <= 0 && (
      <span key="expired" className={`${badge} bg-rose-100 text-rose-700`}>
        <WarningCircle className="h-4 w-4" />
        Expired
      </span>
    ),
  ].filter(Boolean)

  if (!items.length) return null
  return <div className="flex flex-wrap gap-2">{items}</div>
}
