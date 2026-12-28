import { renderProjectImage, projectTwitterLayout } from '@/lib/project-og';

export const runtime = 'edge';
export const size = { width: 1200, height: 600 };

export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { slug } = await params;
  return renderProjectImage(slug, projectTwitterLayout);
}
