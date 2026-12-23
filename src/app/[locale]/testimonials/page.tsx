import { setRequestLocale } from 'next-intl/server';
import { Metadata } from 'next';
import { TestimonialsClient } from '@/components/testimonials-client';
import { publishedTestimonials as testimonials } from '@/data/testimonials';
import { BreadcrumbJsonLd } from '@/components/breadcrumb-json-ld';
import { BreadcrumbNav } from '@/components/breadcrumb-nav';

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const titles = {
    en: 'Testimonials - Chaowalit Greepoke',
    th: 'รีวิว - เชาวลิต กรีโภค',
  };

  const descriptions = {
    en: testimonials.length > 0
      ? 'What clients, colleagues, and partners say about working with Chaowalit Greepoke'
      : 'Worked with Chaowalit Greepoke? Share your experience.',
    th: testimonials.length > 0
      ? 'เสียงจากลูกค้า เพื่อนร่วมงาน และพาร์ทเนอร์เกี่ยวกับเชาวลิต กรีโภค'
      : 'เคยทำงานกับเชาวลิต กรีโภค ส่งรีวิวได้ที่นี่',
  };

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || 'https://bookchaowalit.com'),
    title: titles[locale as keyof typeof titles] || titles.en,
    description: descriptions[locale as keyof typeof descriptions] || descriptions.en,
    keywords: [
      'Testimonials Chaowalit Greepoke',
      'Client Reviews',
      'Developer Bangkok Reviews',
      'Freelance Feedback',
      'Chaowalit Greepoke'
    ].join(', '),
    robots: testimonials.length > 0 ? 'index, follow' : 'noindex, follow',
    alternates: {
      canonical: `/${locale}/testimonials`,
      languages: {
        'en': '/en/testimonials',
        'th': '/th/testimonials',
        'x-default': '/en/testimonials'
      }
    },
    openGraph: {
      type: 'website',
      locale: locale,
      url: `${process.env.NEXT_PUBLIC_BASE_URL || 'https://bookchaowalit.com'}/${locale}/testimonials`,
      title: titles[locale as keyof typeof titles] || titles.en,
      description: descriptions[locale as keyof typeof descriptions] || descriptions.en,
      siteName: 'Chaowalit Greepoke Portfolio',
      images: [{
        url: `/${locale}/testimonials/opengraph-image`,
        width: 1200,
        height: 630,
        alt: 'Testimonials - Chaowalit Greepoke'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: titles[locale as keyof typeof titles] || titles.en,
      description: descriptions[locale as keyof typeof descriptions] || descriptions.en,
      creator: '@bookchaowalit',
      images: [`/${locale}/testimonials/opengraph-image`]
    }
  };
}

export default async function TestimonialsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://bookchaowalit.com';

  const breadcrumbItems = [
    { name: 'Home', url: baseUrl },
    { name: locale === 'th' ? 'รีวิว' : 'Testimonials', url: `${baseUrl}/${locale}/testimonials` },
  ];

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <BreadcrumbJsonLd items={breadcrumbItems} />
      <BreadcrumbNav items={[
        { name: locale === 'th' ? 'รีวิว' : 'Testimonials' },
      ]} />
      <TestimonialsClient testimonials={testimonials} />
    </div>
  );
}
