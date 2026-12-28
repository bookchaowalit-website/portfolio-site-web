import { renderOgCard } from '@/lib/og-card';

export const runtime = 'edge';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const content: Record<string, { title: string; subtitle: string; emoji: string }> = {
  en: {
    title: "My Setup & Tools",
    subtitle: "Hardware, software, AI tools, and development workflow",
    emoji: "🛠️",
  },
  th: {
    title: "เซ็ตอัพและเครื่องมือ",
    subtitle: "ฮาร์ดแวร์ ซอฟต์แวร์ เครื่องมือ AI และ workflow การพัฒนา",
    emoji: "🛠️",
  },
};

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const c = content[locale] || content.en;

  return renderOgCard({
    content: c,
    size,
    emoji: c.emoji,
    accentBar: 'linear-gradient(90deg, #22d3ee, #06b6d4, #0ea5e9)',
  });
}
