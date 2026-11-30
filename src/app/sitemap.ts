import type { MetadataRoute } from 'next'
import { publicClient } from '@/lib/agent-tools'
import { siteUrl } from '@/lib/site'

// Rebuilt hourly so new listings reach search engines without a deploy.
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: 'daily', priority: 1 },
    { url: `${siteUrl}/properties`, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${siteUrl}/assistant`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${siteUrl}/help`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${siteUrl}/support`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${siteUrl}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${siteUrl}/terms`, changeFrequency: 'yearly', priority: 0.2 },
  ]
  try {
    const { data } = await publicClient()
      .from('properties')
      .select('id,updated_at')
      .eq('status', 'available')
      .order('updated_at', { ascending: false })
      .limit(5000)
    for (const p of data || []) pages.push({ url: `${siteUrl}/properties/${p.id}`, lastModified: p.updated_at, changeFrequency: 'weekly', priority: 0.8 })
  } catch {
    // The static pages are still worth serving if the database is unreachable.
  }
  return pages
}
