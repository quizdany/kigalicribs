'use client'

import { useState } from 'react'
import { Heart } from '@phosphor-icons/react'
import { SAVED_LIMIT, useSavedHomes } from '@/lib/saved'

export default function SaveButton({ id, title, className = '' }: { id: string; title: string; className?: string }) {
  const { saved, toggle } = useSavedHomes()
  const [notice, setNotice] = useState('')
  const isSaved = saved.includes(id)

  function onClick(e: React.MouseEvent) {
    // Cards wrap this button in a link; saving must not navigate.
    e.preventDefault()
    e.stopPropagation()
    const result = toggle(id)
    setNotice(
      result === 'full' ? `You can save up to ${SAVED_LIMIT} homes.`
        : result === 'unavailable' ? 'Saving is unavailable in this browser.'
        : '',
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={isSaved}
        aria-label={isSaved ? `Remove ${title} from saved homes` : `Save ${title}`}
        className={`grid h-10 w-10 place-items-center rounded-full bg-white/95 text-gray-900 shadow-md hover:bg-white ${className}`}
      >
        <Heart weight={isSaved ? 'fill' : 'bold'} className={`h-5 w-5 ${isSaved ? 'text-rose-600' : ''}`} />
      </button>
      {notice && (
        <span role="status" className="absolute inset-x-3 top-14 z-10 rounded-lg bg-ink-dark px-3 py-2 text-xs text-white">
          {notice}
        </span>
      )}
    </>
  )
}
