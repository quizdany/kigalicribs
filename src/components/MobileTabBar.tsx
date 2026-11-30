'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MagnifyingGlass, Heart, PlusCircle, ChatsCircle, House } from '@phosphor-icons/react'
import { useSavedHomes } from '@/lib/saved'

const tabs = [
  { href: '/', label: 'Home', icon: House },
  { href: '/properties', label: 'Search', icon: MagnifyingGlass },
  { href: '/saved', label: 'Saved', icon: Heart },
  { href: '/properties/new', label: 'List', icon: PlusCircle },
  { href: '/requests', label: 'Requests', icon: ChatsCircle },
]

// Phone navigation within thumb reach; the header menu still holds everything else.
export default function MobileTabBar() {
  const pathname = usePathname()
  const { saved } = useSavedHomes()
  const isActive = (href: string) => (href === '/' || href === '/properties' ? pathname === href : !!pathname?.startsWith(href))

  return (
    <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden">
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = isActive(href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-1 text-xs font-semibold ${active ? 'text-emerald-800' : 'text-gray-500'}`}
              >
                <Icon weight={active ? 'fill' : 'regular'} className="h-6 w-6" />
                {label}
                {href === '/saved' && saved.length > 0 && (
                  <span className="absolute right-1/2 top-2 translate-x-5 rounded-full bg-emerald-800 px-1 text-[10px] leading-4 text-white tabular-nums">{saved.length}</span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
