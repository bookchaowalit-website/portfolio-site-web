import type { MetadataRoute } from 'next'

// AI policy (owner decision 2026-11-29): search engines and AI assistants that fetch a page
// for a user may read the site; crawlers that collect pages to train models may not.
// The Vercel Firewall "AI Crawlers" ruleset enforces the same list for bots that ignore robots.txt.
const aiTrainingCrawlers = [
  'GPTBot',
  'CCBot',
  'Google-Extended',
  'Applebot-Extended',
  'ClaudeBot',
  'anthropic-ai',
  'Bytespider',
  'meta-externalagent',
  'cohere-training-data-crawler',
  'Diffbot',
  'omgili',
]

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://bookchaowalit.com'

  return {
    rules: [
      { userAgent: aiTrainingCrawlers, disallow: '/' },
      { userAgent: '*', allow: '/', disallow: '/api/' },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
