import { renderOgCard } from '@/lib/og-card';

export const runtime = 'edge';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const content: Record<string, { title: string; subtitle: string }> = {
  en: {
    title: "Live Automation Ecosystem",
    subtitle: "8 free-only data APIs · Local fixtures · No external writes",
  },
  th: {
    title: "ระบบอัตโนมัติที่ทำงานอยู่",
    subtitle: "Data API แบบ free-only 8 ตัว · Local fixtures · ไม่มี external writes",
  },
};

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const c = content[locale] || content.en;

  return renderOgCard({
    content: c,
    size,
    emoji: '🤖',
    accentBar: 'linear-gradient(90deg, #22c55e, #3b82f6, #8b5cf6)',
    badgeBackground: 'linear-gradient(135deg, #22c55e, #3b82f6, #8b5cf6)',
  });
}
