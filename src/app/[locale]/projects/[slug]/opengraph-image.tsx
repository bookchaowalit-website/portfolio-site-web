import { renderProjectImage, projectOgLayout } from '@/lib/project-og';

export const runtime = 'edge';
export const size = { width: 1200, height: 630 };

export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { slug } = await params;
  return renderProjectImage(slug, projectOgLayout);
}
