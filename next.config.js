import createMDX from '@next/mdx'
import createNextIntlPlugin from 'next-intl/plugin';
import bundleAnalyzer from '@next/bundle-analyzer';
import { withSentryConfig } from '@sentry/nextjs';
import withSerwistInit from '@serwist/next';
import { securityHeaders } from './security-headers.mjs';
import { sentryBuildOptions } from './sentry-build-options.mjs';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const withSerwist = withSerwistInit({
  swUrl: '/sw.js',
  swDest: 'public/sw.js',
  swSrc: 'src/app/sw.ts',
  disable: process.env.NODE_ENV === 'development',
  // Off: src/lib/service-worker.ts registers the worker and handles a failed fetch
  // (Sentry PORTFOLIO-SITE-WEB-1/-2). Serwist's own register() threw on those.
  register: false,
  scope: '/',
  // Everything in public/ but fonts/pages/: the fonts of three plain HTML pages
  // are not worth a download for every visitor.
  globPublicPatterns: ['*', '!(fonts)/**/*', 'fonts/*'],
  // Never precache the deprecated scraper-dashboard JSON. Consumers use
  // /data/data-products/*.json envelopes or local APIs on ports 8101–8110.
  exclude: [/scraper-dashboard\.json$/i],
  manifestTransforms: [
    async (manifestEntries) => ({
      manifest: manifestEntries.filter(
        (entry) => !String(entry.url || '').includes('scraper-dashboard'),
      ),
      warnings: [],
    }),
  ],
});

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Render metadata in <head> for every user agent, not only known bots.
  // Next streams async generateMetadata into <body> by default, and search
  // engines, link previews and Lighthouse only read <head> (e2e/home.spec.ts).
  // Every page route is statically prerendered, so this adds no request-time
  // wait; revisit if a page becomes dynamic (ƒ in the build output).
  htmlLimitedBots: /.*/,
  // Configure `pageExtensions` to include markdown and MDX files
  pageExtensions: ['js', 'jsx', 'md', 'mdx', 'ts', 'tsx'],
  
  // Performance optimizations
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-avatar', '@radix-ui/react-dropdown-menu'],
    esmExternals: true,
  },
  
  // Compiler optimizations
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  
  // Bundle optimization
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        fs: false,
        path: false,
      };
      
    }
    
    return config;
  },
  
  // Image optimization
  images: {
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    localPatterns: [
      {
        pathname: '/api/screenshot',
      },
      {
        pathname: '/profile-2026.webp',
      },
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'icon.horse',
        pathname: '/icon/**',
      },
      {
        protocol: 'https',
        hostname: 'api.microlink.io',
      },
    ],
  },
  
  // Redirect non-localized URLs to default locale
  async redirects() {
    return [
      { source: '/about', destination: '/en/about', permanent: false },
      { source: '/about/:path*', destination: '/en/about/:path*', permanent: false },
      { source: '/projects', destination: '/en/projects', permanent: false },
      { source: '/projects/:path*', destination: '/en/projects/:path*', permanent: false },
      { source: '/blog', destination: '/en/blog', permanent: false },
      { source: '/blog/:path*', destination: '/en/blog/:path*', permanent: false },
      { source: '/contact', destination: '/en/contact', permanent: false },
      { source: '/atlas', destination: '/en/atlas', permanent: false },
      { source: '/privacy', destination: '/en/privacy', permanent: false },
      { source: '/privacy/:path*', destination: '/en/privacy/:path*', permanent: false },
      { source: '/testimonials', destination: '/en/testimonials', permanent: false },
      { source: '/uses', destination: '/en/uses', permanent: false },
      { source: '/now', destination: '/en/now', permanent: false },
      { source: '/colophon', destination: '/en/colophon', permanent: false },
      { source: '/live-systems', destination: '/en/live-systems', permanent: false },
    ];
  },

  // Headers for caching and performance
  async headers() {
    return [
      {
        // DevHub's Playground (bookchaowalit-devhub-frontend) calls this
        // endpoint directly from the browser. The route's own OPTIONS
        // handler only covered the CORS preflight — the actual POST
        // response never carried Access-Control-Allow-Origin, so the
        // browser blocked reading the response even after a successful
        // preflight. Config-level headers apply to every response
        // (GET/POST/OPTIONS) for this path, fixing it without touching
        // route.ts. See devhub's PRODUCT.md for the full diagnosis.
        source: '/api/mcp',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' },
        ],
      },
      {
        source: '/profile-2026.webp',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // File names hold a content hash (src/app/fonts.css, public/fonts/pages.css).
        source: '/fonts/(.*)\\.woff2',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/(.*\\.(?:js|css|woff2?|png|jpe?g|webp|avif|svg|ico))$',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
}

const withMDX = createMDX({
  // Add markdown plugins here, as desired
})

// Merge MDX config with Next.js config, next-intl, bundle analyzer, and Serwist (PWA)
const bundledConfig = withSerwist(withBundleAnalyzer(withNextIntl(withMDX(nextConfig))))

// Wrap with Sentry
export default withSentryConfig(bundledConfig, sentryBuildOptions)// redeploy 2026-07-02
