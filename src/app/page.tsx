import Link from 'next/link'
import { MagnifyingGlass, MapPin, SealCheck, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import KigaliSlideshow from '@/components/KigaliSlideshow'
import Reveal from '@/components/Reveal'
import TaglineReveal from '@/components/TaglineReveal'
import { LatestHomes, RecentlyViewed } from '@/components/ListingRows'

const areas = ['Kacyiru', 'Kimironko', 'Kicukiro', 'Remera', 'Nyamirambo', 'Gisozi']

const steps = [
  ['Search by neighbourhood', 'Filter Kigali listings by area, monthly rent, bedrooms and property type. Save the ones you like with one tap.'],
  ['Contact the owner directly', 'Your first three owner contacts are free. After that, one payment of 10,000 RWF unlocks every listing.'],
  ['Agree a viewing time', 'Send a viewing request from the listing. It becomes an appointment once the owner replies with a date and time.'],
]

export default function HomePage() {
  return (
    <main>
      <KigaliSlideshow>
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="mb-6 inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-3 py-1 text-sm font-medium text-white backdrop-blur">
              <SealCheck weight="fill" className="h-4 w-4" /> Kigali, Rwanda · Direct from owners
            </p>
            <h1 className="hero-title mb-6 font-bold">
              Find your place<br /> in Kigali.
            </h1>
            <p className="mb-8 text-lg text-white/90">
              Search apartments, houses and rooms by neighbourhood, then talk to the owner directly. No broker in the middle.
            </p>

            {/* A plain GET form: works before JavaScript loads and lands on the full search page. */}
            <form action="/properties" role="search" className="flex items-center gap-2 rounded-full bg-white p-2 shadow-2xl">
              <label className="relative flex-1">
                <span className="sr-only">Neighbourhood</span>
                <MapPin className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  name="location"
                  maxLength={100}
                  placeholder="Try Kimironko, Kacyiru or Remera"
                  className="h-12 w-full rounded-full pl-12 pr-4 text-gray-900 placeholder:text-gray-500 focus:outline-none"
                />
              </label>
              <button className="inline-flex h-12 items-center gap-2 rounded-full bg-emerald-800 px-6 font-semibold text-white hover:bg-emerald-900">
                <MagnifyingGlass weight="bold" className="h-5 w-5" />
                <span className="hidden sm:inline">Search homes</span>
              </button>
            </form>

            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Popular neighbourhoods">
              {areas.map((area) => (
                <li key={area}>
                  <Link
                    href={`/properties?location=${area}`}
                    className="inline-block rounded-full border border-white/30 bg-white/10 px-3 py-1 text-sm font-medium text-white backdrop-blur hover:bg-white/25"
                  >
                    {area}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </KigaliSlideshow>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" aria-labelledby="latest-homes">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 id="latest-homes" className="text-2xl font-bold tracking-tight text-gray-900">Newest homes in Kigali</h2>
          <Link href="/properties" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-emerald-800 hover:underline">
            See all homes <ArrowRight weight="bold" className="h-4 w-4" />
          </Link>
        </div>
        <LatestHomes />
        <RecentlyViewed className="mt-16" />
      </section>

      <TaglineReveal lines={['Rent should pay for your home,', 'not for a broker’s commission.']} />

      <Reveal as="section" className="mx-auto grid max-w-7xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[2fr_3fr] lg:px-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">How renting through TuraKGL works</h2>
          <p className="mt-4 text-gray-600">
            Three steps from search to viewing. More answers on the{' '}
            <Link href="/help" className="font-semibold text-emerald-800 underline underline-offset-4">help page</Link>.
          </p>
        </div>
        <ol className="grid gap-8">
          {steps.map(([title, body], i) => (
            <li key={title} className="grid grid-cols-[auto_1fr] gap-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-800 text-sm font-semibold tabular-nums text-white">{i + 1}</span>
              <div>
                <h3 className="tk-section-title text-gray-900">{title}</h3>
                <p className="mt-1 text-gray-600">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Reveal>

      <Reveal as="section" className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-emerald-800 p-8 text-white sm:flex-row sm:items-center sm:p-12">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Own a home in Kigali?</h2>
            <p className="mt-2 text-white/80">List it free in a few minutes and hear from renters directly.</p>
          </div>
          <Link href="/properties/new" className="tk-button shrink-0 bg-white text-emerald-900 hover:bg-emerald-50">List your home</Link>
        </div>
      </Reveal>
    </main>
  )
}
