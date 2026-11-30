import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/admin/', '/auth', '/owners/', '/requests', '/saved', '/contracts/', '/properties/new', '/properties/*/edit'] }],
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
