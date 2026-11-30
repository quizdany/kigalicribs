import Link from 'next/link'

// Three columns with the same number of rows each.
const columns = [
  {
    title: 'Renters',
    links: [
      { href: '/properties', label: 'Find a home' },
      { href: '/saved', label: 'Saved homes' },
      { href: '/assistant', label: 'Rental assistant' },
      { href: '/requests', label: 'My requests' },
    ],
  },
  {
    title: 'Property owners',
    links: [
      { href: '/properties/new', label: 'List a property' },
      { href: '/owners/properties', label: 'My properties' },
      { href: '/owners/inquiries', label: 'Viewing requests' },
      { href: '/contracts/new', label: 'Lease agreement' },
    ],
  },
  {
    title: 'TuraKGL',
    links: [
      { href: '/help', label: 'How it works' },
      { href: '/support', label: 'Contact support' },
      { href: '/privacy', label: 'Privacy policy' },
      { href: '/terms', label: 'Terms of use' },
    ],
  },
]

export default function SiteFooter() {
  return (
    <footer className="bg-ink-dark py-16 text-white print:hidden">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 text-center sm:grid-cols-3">
          {columns.map((c) => (
            <div key={c.title}>
              <h2 className="mb-4 text-sm font-semibold text-white">{c.title}</h2>
              <ul className="space-y-3 text-sm text-white/60">
                {c.links.map((l) => (
                  <li key={l.label}>
                    {l.href.startsWith('http') ? (
                      <a href={l.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white">{l.label}</a>
                    ) : (
                      <Link href={l.href} className="transition-colors hover:text-white">{l.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-12 border-t border-white/10 pt-6 text-center text-sm text-white/60">&copy; {new Date().getFullYear()} TuraKGL · Kigali, Rwanda</p>
      </div>
    </footer>
  )
}
