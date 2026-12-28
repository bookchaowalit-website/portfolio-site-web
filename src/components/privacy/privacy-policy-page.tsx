import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { BreadcrumbJsonLd } from '@/components/breadcrumb-json-ld';
import { BreadcrumbNav } from '@/components/breadcrumb-nav';
import { JsonLd } from '@/components/json-ld';

type Localized = { en: string; th: string };

/**
 * One policy card. Keys are relative to the page's translation namespace:
 * the title is `<key>.title`; `intro` and `text` name a sibling key (`<key>.<intro>`)
 * and `items` list sibling keys shown as bullets.
 */
export type PrivacySection = {
  key: string;
  intro?: string;
  text?: string;
  items?: string[];
  showEmail?: boolean;
};

const CONTACT_EMAIL = 'bookchaowalit.work@gmail.com';

/** Metadata shared by the privacy sub-pages (same canonical and language layout). */
export function privacyMetadata({
  locale,
  slug,
  titles,
  descriptions,
}: {
  locale: string;
  slug: string;
  titles: Localized;
  descriptions: Localized;
}): Metadata {
  return {
    title: titles[locale as keyof Localized] || titles.en,
    description: descriptions[locale as keyof Localized] || descriptions.en,
    robots: 'index, follow',
    alternates: {
      canonical: `/${locale}/privacy/${slug}`,
      languages: {
        'en': `/en/privacy/${slug}`,
        'th': `/th/privacy/${slug}`,
        'x-default': `/en/privacy/${slug}`
      }
    },
  };
}

/** Policy page body shared by the privacy sub-pages; the caller sets the request locale first. */
export async function PrivacyPolicyPage({
  locale,
  slug,
  namespace,
  schemaName,
  breadcrumbName,
  navName,
  sections,
}: {
  locale: string;
  slug: string;
  namespace: string;
  schemaName: string;
  breadcrumbName: string;
  navName: Localized;
  sections: PrivacySection[];
}) {
  const t = await getTranslations({ locale, namespace });
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://bookchaowalit.com';
  const pageUrl = `${baseUrl}/${locale}/privacy/${slug}`;
  const breadcrumbItems = [
    { name: 'Home', url: baseUrl },
    { name: 'Privacy Policy', url: `${baseUrl}/${locale}/privacy` },
    { name: breadcrumbName, url: pageUrl },
  ];

  return (
    <div className="min-h-screen bg-background py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <BreadcrumbJsonLd items={breadcrumbItems} />
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'PrivacyPolicy',
            name: schemaName,
            description: t('subtitle'),
            url: pageUrl,
            publisher: {
              '@type': 'Person',
              name: 'Chaowalit Greepoke',
              url: 'https://bookchaowalit.com'
            }
          }}
        />
        <BreadcrumbNav items={[
          { name: locale === 'th' ? navName.th : navName.en },
        ]} />
        <div className="mb-8">
          <Link href="/privacy">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t('back_to_privacy')}
            </Button>
          </Link>

          <div className="text-center">
            <h1 className="text-4xl font-bold text-foreground mb-4">
              {t('title')}
            </h1>
            <p className="text-lg text-muted-foreground">
              {t('subtitle')}
            </p>
          </div>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-xl">{t('effective_date')}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{t('date')}</p>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {sections.map((section) => (
            <Card key={section.key}>
              <CardHeader>
                <CardTitle>{t(`${section.key}.title`)}</CardTitle>
              </CardHeader>
              <CardContent>
                {section.intro && (
                  <p className="text-muted-foreground mb-4">{t(`${section.key}.${section.intro}`)}</p>
                )}
                {section.text && (
                  <p className="text-muted-foreground">{t(`${section.key}.${section.text}`)}</p>
                )}
                {section.items && (
                  <ul className="list-disc list-inside text-muted-foreground space-y-2">
                    {section.items.map((item) => (
                      <li key={item}>{t(`${section.key}.${item}`)}</li>
                    ))}
                  </ul>
                )}
                {section.showEmail && (
                  <p className="text-muted-foreground mt-4">
                    {t('user_rights.contact')}: <a href={`mailto:${CONTACT_EMAIL}`} className="text-foreground hover:underline break-all">{CONTACT_EMAIL}</a>
                  </p>
                )}
              </CardContent>
            </Card>
          ))}

          <Card>
            <CardHeader>
              <CardTitle>{t('contact.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-muted-foreground">
                <p>Bookchaowalit</p>
                <p>{t('contact.website')}: <a href="https://bookchaowalit.com" className="text-foreground hover:underline">https://bookchaowalit.com</a></p>
                <p>{t('contact.email')}: <a href={`mailto:${CONTACT_EMAIL}`} className="text-foreground hover:underline break-all">{CONTACT_EMAIL}</a></p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
