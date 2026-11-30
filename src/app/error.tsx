'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error) }, [error])
  return (
    <main className="tk-page bg-gray-50 px-4 py-24 text-center text-gray-900">
      <h1 className="tk-title">Something went wrong on our side</h1>
      <p className="mx-auto mt-4 text-gray-600">Your data is safe. Try again, or head back to the listings.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <button type="button" onClick={reset} className="tk-button bg-emerald-800 text-white hover:bg-emerald-900">Try again</button>
        <Link href="/properties" className="tk-button text-emerald-800 hover:bg-emerald-50">Browse homes</Link>
      </div>
    </main>
  )
}
