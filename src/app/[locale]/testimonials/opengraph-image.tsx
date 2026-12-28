import { renderOgCard } from '@/lib/og-card';

export const runtime = 'edge';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const content: Record<string, { title: string; subtitle: string }> = {
  en: {
    title: "Testimonials",
    subtitle: "Share your experience of working with me",
  },
  th: {
    title: "เสียงตอบรับ",
    subtitle: "เคยทำงานร่วมกัน ส่งรีวิวได้ที่นี่",
  },
};

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const c = content[locale] || content.en;

  return renderOgCard({
    content: c,
    size,
    emoji: '💬',
    accentBar: 'linear-gradient(90deg, #10b981, #14b8a6, #06b6d4)',
  });
}
