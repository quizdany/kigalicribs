'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { WhatsappLogo } from '@phosphor-icons/react'
import PageShell, { Notice, SignInPrompt, authHeaders } from '@/components/PageShell'

const whatsapp = 'https://wa.me/250781448848?text=Hello%20TuraKGL%2C%20I%20need%20help%20with...'

export default function SupportPage() {
  const [signedOut, setSignedOut] = useState<boolean | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { authHeaders().then((h) => setSignedOut(!h)) }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const headers = await authHeaders()
    if (!headers) return setSignedOut(true)
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/agents/requests', { method: 'POST', headers, body: JSON.stringify({ kind: 'support', message: message.trim() }) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Your message could not be sent.')
      setSent(true)
      setMessage('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageShell narrow title="Contact support" intro={<>Many questions are answered on the <Link href="/help" className="font-semibold text-emerald-800 underline underline-offset-4">help page</Link>. For anything else, message us.</>}>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mb-6 flex items-center gap-4 rounded-2xl bg-white p-6 hover:bg-emerald-50">
        <WhatsappLogo weight="fill" className="h-10 w-10 shrink-0 text-emerald-600" />
        <span>
          <span className="tk-section-title block">Chat on WhatsApp</span>
          <span className="text-sm text-gray-600">The quickest way to reach the TuraKGL team.</span>
        </span>
      </a>

      {signedOut === null ? null : signedOut ? (
        <SignInPrompt message="Sign in to send a written message, so we can reply in My requests." />
      ) : sent ? (
        <div className="rounded-2xl bg-white p-6">
          <Notice>Message received. Our reply will appear in My requests.</Notice>
          <Link href="/requests" className="tk-button inline-block bg-emerald-800 text-white hover:bg-emerald-900">Open My requests</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="rounded-2xl bg-white p-6">
          <Notice kind="error">{error}</Notice>
          <label className="block text-sm font-medium text-gray-700">How can we help?
            <textarea required minLength={10} maxLength={2000} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="tk-field mt-1 w-full border" placeholder="Describe what happened and which listing it concerns." />
          </label>
          <p className="mt-1 text-xs text-gray-500">Do not include identity documents or mobile money PINs.</p>
          <button disabled={busy || message.trim().length < 10} className="tk-button mt-4 bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-50">{busy ? 'Sending' : 'Send message'}</button>
        </form>
      )}
    </PageShell>
  )
}
