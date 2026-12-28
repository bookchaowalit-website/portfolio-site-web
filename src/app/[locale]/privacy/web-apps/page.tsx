import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PrivacyPolicyPage, privacyMetadata, type PrivacySection } from '@/components/privacy/privacy-policy-page';

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  return privacyMetadata({
    locale,
    slug: 'web-apps',
    titles: {
      en: "Web Applications Privacy Policy - Chaowalit Greepoke | App Data Protection",
      th: "นโยบายความเป็นส่วนตัวสำหรับเว็บแอปพลิเคชัน - เชาวลิต กรีโภค | การปกป้องข้อมูลแอป"
    },
    descriptions: {
      en: "Privacy policy for web-based applications and services. Learn about data collection, cookies, user rights, and security measures in our web applications.",
      th: "นโยบายความเป็นส่วนตัวสำหรับเว็บแอปพลิเคชันและบริการ เรียนรู้เกี่ยวกับการเก็บข้อมูล cookies สิทธิของผู้ใช้ และมาตรการรักษาความปลอดภัยในเว็บแอปพลิเคชันของเรา"
    },
  });
}

const sections: PrivacySection[] = [
  { key: 'data_collection', items: ['usage_analytics', 'form_data', 'cookies', 'device_info'] },
  { key: 'data_usage', items: ['app_functionality', 'user_experience', 'analytics', 'support'] },
  { key: 'cookies', intro: 'description', items: ['essential', 'analytics', 'preferences'] },
  { key: 'third_party', intro: 'description', items: ['analytics_services', 'hosting_providers', 'payment_processors'] },
  { key: 'data_retention', text: 'policy' },
  { key: 'user_rights', intro: 'intro', items: ['access', 'correction', 'deletion', 'portability', 'objection'], showEmail: true },
  { key: 'data_security', text: 'policy' },
];

export default async function WebAppsPrivacyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <PrivacyPolicyPage
      locale={locale}
      slug="web-apps"
      namespace="privacy.web_apps"
      schemaName="Web Applications Privacy Policy"
      breadcrumbName="Web Apps"
      navName={{ en: 'Web Apps Privacy', th: 'นโยบายเว็บแอป' }}
      sections={sections}
    />
  );
}
