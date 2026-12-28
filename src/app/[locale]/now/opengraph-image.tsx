import { renderOgCard } from '@/lib/og-card';

export const runtime = 'edge';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const content: Record<string, { title: string; subtitle: string }> = {
  en: {
    title: "Current Focus",
    subtitle: "Public themes and selected proof of work",
  },
  th: {
    title: "สิ่งที่กำลังโฟกัส",
    subtitle: "ทิศทางงานที่เปิดเผยและผลงานอ้างอิงที่คัดสรร",
  },
};

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const c = content[locale] || content.en;

  return renderOgCard({
    content: c,
    size,
    accentBar: '#f4f4f5',
    badgeBackground: '#f4f4f5',
    badgeColor: '#18181b',
  });
}
