'use client'

import { useState } from 'react'
import { ShareNetwork, WhatsappLogo, Check } from '@phosphor-icons/react'

// Share a listing: WhatsApp first (how most renters in Kigali pass homes around),
// then the device share sheet, falling back to copying the link.
export default function ShareButton({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false)

  async function share() {
    const url = window.location.href.split('?')[0]
    if (navigator.share) {
      try { await navigator.share({ title, text, url }) } catch { /* dismissed */ }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard blocked: the address bar still works */ }
  }

  const whatsapp = () => {
    const url = window.location.href.split('?')[0]
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank', 'noopener')
  }

  const button = 'inline-flex h-10 items-center gap-2 rounded-full border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50'
  return (
    <div className="flex gap-2">
      <button type="button" onClick={whatsapp} className={button}>
        <WhatsappLogo weight="fill" className="h-5 w-5 text-emerald-600" />
        <span className="hidden sm:inline">WhatsApp</span>
      </button>
      <button type="button" onClick={share} className={button} aria-live="polite">
        {copied ? <Check className="h-5 w-5 text-emerald-600" /> : <ShareNetwork className="h-5 w-5" />}
        <span className="hidden sm:inline">{copied ? 'Link copied' : 'Share'}</span>
      </button>
    </div>
  )
}
