import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setRequestLocale } from 'next-intl/server';
import { Metadata } from 'next';
import { LiveSystemsClient } from '@/components/live-systems-client';
import { BreadcrumbJsonLd } from '@/components/breadcrumb-json-ld';
import { BreadcrumbNav } from '@/components/breadcrumb-nav';
import { JsonLd } from "@/components/json-ld";
import { fetchAllProducts } from "@/lib/data-products";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const seoTitles = {
    en: "Data Product Demo (Sample Data) | Chaowalit Greepoke",
    th: "เดโม Data Product (ข้อมูลตัวอย่าง) | เชาวลิต กรีโภค"
  };

  const seoDescriptions = {
    en: "How an app reads seven data-product APIs, shown with saved sample data. Nothing on this page is live.",
    th: "ตัวอย่างการอ่านข้อมูลจาก data-product API ทั้ง 7 ตัว แสดงด้วยข้อมูลตัวอย่างที่บันทึกไว้ ไม่ใช่ข้อมูลสด"
  };

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || 'https://bookchaowalit.com'),
    title: seoTitles[locale as keyof typeof seoTitles] || seoTitles.en,
    description: seoDescriptions[locale as keyof typeof seoDescriptions] || seoDescriptions.en,
    keywords: [
      'Data Products',
      'Local API',
      'Free-only',
      'Portfolio',
      'TypeScript',
      'Chaowalit Greepoke',
      'Solo Empire'
    ].join(', '),
    robots: 'index, follow',
    alternates: {
      canonical: `/${locale}/live-systems`,
      languages: {
        'en': '/en/live-systems',
        'th': '/th/live-systems',
        'x-default': '/en/live-systems'
      }
    },
    openGraph: {
      type: 'website',
      locale: locale,
      url: `${process.env.NEXT_PUBLIC_BASE_URL || 'https://bookchaowalit.com'}/${locale}/live-systems`,
      title: seoTitles[locale as keyof typeof seoTitles] || seoTitles.en,
      description: seoDescriptions[locale as keyof typeof seoDescriptions] || seoDescriptions.en,
      siteName: 'Chaowalit Greepoke Portfolio',
      images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Data Product Demo' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: seoTitles[locale as keyof typeof seoTitles] || seoTitles.en,
      description: seoDescriptions[locale as keyof typeof seoDescriptions] || seoDescriptions.en,
      creator: '@bookchaowalit',
      images: ['/og-image.jpg'],
    }
  };
}

export default async function LiveSystemsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://bookchaowalit.com';
  // Read while the page is built, so the samples are part of the page.
  const samples = await fetchAllProducts({
    useFixtures: true,
    loadFixture: async (id) =>
      JSON.parse(await readFile(join(process.cwd(), 'public/data/data-products', `${id}.json`), 'utf8')),
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: locale === 'th' ? 'เดโม Data Product (ข้อมูลตัวอย่าง)' : 'Data Product Demo (Sample Data)',
    url: `${baseUrl}/${locale}/live-systems`,
    description: locale === 'th'
      ? 'Consumer สำหรับ data-product API แบบ free-only พร้อม fixture fallback'
      : 'Consumer for free-only data-product APIs with sanitized fixture fallback.',
    inLanguage: locale === 'th' ? 'th' : 'en',
    author: {
      '@type': 'Person',
      name: 'Chaowalit Greepoke',
      url: baseUrl,
      sameAs: [
        'https://github.com/bookchaowalit',
        'https://www.linkedin.com/in/chaowalit-greepoke-b687351a0/',
      ],
    },
    mainEntity: {
      '@type': 'SoftwareApplication',
      name: 'Solo Empire Automation Ecosystem',
      applicationCategory: 'DataPipeline',
      operatingSystem: 'Linux VPS',
      description: locale === 'th'
        ? 'ระบบ consumer สำหรับ data-product API แบบ free-only พร้อม fixture fallback และไม่มี external writes'
        : 'Free-only data-product API consumer with sanitized fixture fallback and no external writes',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
  };

  const breadcrumbItems = [
    { name: 'Home', url: baseUrl },
    { name: locale === 'th' ? 'เดโม Data Product' : 'Data Product Demo', url: `${baseUrl}/${locale}/live-systems` },
  ];

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <BreadcrumbJsonLd items={breadcrumbItems} />
      <BreadcrumbNav items={[
        { name: locale === 'th' ? 'เดโม Data Product' : 'Data Product Demo' },
      ]} />
      <JsonLd data={jsonLd} />
      <LiveSystemsClient samples={samples} />
    </div>
  );
}
