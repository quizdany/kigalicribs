import type { MetadataRoute } from 'next'

// Lets renters add TuraKGL to their phone's home screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'TuraKGL: homes for rent in Kigali',
    short_name: 'TuraKGL',
    description: 'Find apartments, houses and rooms in Kigali, directly from property owners.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f5f8f7',
    theme_color: '#063f30',
    icons: [{ src: '/images/turakgl-home-finder.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  }
}
