import { MetadataRoute } from 'next'
 
export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.thelazygeniusxd.com';

  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/*/opengraph-image'],
      disallow: ['/api/', '/sys-override/'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  }
}
