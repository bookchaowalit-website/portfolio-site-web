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
    slug: 'messenger-bot',
    titles: {
      en: "Messenger Bot Privacy Policy - Chaowalit Greepoke | Chatbot Data Protection",
      th: "นโยบายความเป็นส่วนตัวสำหรับ Messenger Bot - เชาวลิต กรีโภค | การปกป้องข้อมูล Chatbot"
    },
    descriptions: {
      en: "Privacy policy for Facebook Messenger bot services. Learn how we handle chatbot interactions, data collection, and user privacy in our automated messaging systems.",
      th: "นโยบายความเป็นส่วนตัวสำหรับบริการ Facebook Messenger bot เรียนรู้วิธีที่เราจัดการกับการโต้ตอบของ chatbot การเก็บข้อมูล และความเป็นส่วนตัวของผู้ใช้ในระบบข้อความอัตโนมัติ"
    },
  });
}

const sections: PrivacySection[] = [
  { key: 'data_collection', items: ['messages', 'user_id', 'timestamp'] },
  { key: 'data_usage', items: ['responses', 'analysis', 'personalization'] },
  { key: 'data_disclosure', intro: 'policy', items: ['legal_requirement', 'service_providers'] },
  { key: 'data_retention', text: 'policy' },
  { key: 'user_rights', intro: 'intro', items: ['access', 'correction', 'deletion'], showEmail: true },
  { key: 'data_security', text: 'policy' },
  { key: 'policy_updates', text: 'policy' },
];

export default async function MessengerBotPrivacyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <PrivacyPolicyPage
      locale={locale}
      slug="messenger-bot"
      namespace="privacy.messenger_bot"
      schemaName="Messenger Bot Privacy Policy"
      breadcrumbName="Messenger Bot"
      navName={{ en: 'Messenger Bot Privacy', th: 'นโยบาย Messenger Bot' }}
      sections={sections}
    />
  );
}
