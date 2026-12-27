import { ImageResponse } from 'next/og';
import { allProjects } from '@/data/app-projects';

const categoryColors: Record<string, string> = {
  'tools': '#3b82f6',
  'productivity': '#10b981',
  'content': '#f59e0b',
  'creative': '#ec4899',
  'business': '#8b5cf6',
  'social': '#06b6d4',
  'ai-data': '#ef4444',
  'misc': '#6b7280',
  'client-work': '#14b8a6',
  'mobile': '#f97316',
};

/** Spacing and type sizes of the two project cards (Open Graph 1200x630, Twitter 1200x600). */
type ProjectOgLayout = {
  size: { width: number; height: number };
  descriptionLimit: number;
  bodyPaddingTop: number;
  categorySize: number;
  categoryMarginBottom: number;
  titleSize: number;
  titleMarginBottom: number;
  descriptionSize: number;
  descriptionMarginBottom: number;
  techMarginBottom: number;
  techSize: number;
  footerBottom: number;
  footerSize: number;
  logoSize: number;
  logoFontSize: number;
  /**
   * Known bug kept as is: the Twitter card renders the "+N more" label as several text
   * nodes, which Satori rejects (no `display: flex`), so projects with more than five
   * technologies get no Twitter image. Fixing it changes output, so it is left for a decision.
   */
  splitMoreLabel?: boolean;
};

export const projectOgLayout: ProjectOgLayout = {
  size: { width: 1200, height: 630 },
  descriptionLimit: 140,
  bodyPaddingTop: 60,
  categorySize: 14,
  categoryMarginBottom: 12,
  titleSize: 52,
  titleMarginBottom: 20,
  descriptionSize: 20,
  descriptionMarginBottom: 32,
  techMarginBottom: 20,
  techSize: 14,
  footerBottom: 28,
  footerSize: 15,
  logoSize: 28,
  logoFontSize: 14,
};

export const projectTwitterLayout: ProjectOgLayout = {
  size: { width: 1200, height: 600 },
  descriptionLimit: 120,
  bodyPaddingTop: 50,
  categorySize: 13,
  categoryMarginBottom: 10,
  titleSize: 48,
  titleMarginBottom: 16,
  descriptionSize: 18,
  descriptionMarginBottom: 24,
  techMarginBottom: 16,
  techSize: 13,
  footerBottom: 24,
  footerSize: 14,
  logoSize: 26,
  logoFontSize: 13,
  splitMoreLabel: true,
};

/** Social card for one project page; the route files only choose the layout. */
export function renderProjectImage(slug: string, layout: ProjectOgLayout) {
  const project = allProjects.find((p) => p.slug === slug);

  const name = project?.name || 'Project';
  const description = project?.description || 'Portfolio Project';
  const tech = project?.tech || [];
  const category = project?.category || 'project';
  const accent = categoryColors[category] || '#3b82f6';

  return new ImageResponse(
    (
      <div
        style={{
          background: '#0a0a0a',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'monospace',
          color: '#e5e5e5',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.04) 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, background: accent }} />

        <div style={{ padding: `${layout.bodyPaddingTop}px 80px 0`, zIndex: 1, display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div style={{ fontSize: layout.categorySize, color: accent, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: layout.categoryMarginBottom }}>
            {category.replace('-', ' ')}
          </div>
          <div style={{ fontSize: layout.titleSize, fontWeight: 900, color: '#fff', lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: layout.titleMarginBottom }}>
            {name}
          </div>
          <div style={{ fontSize: layout.descriptionSize, color: '#999', lineHeight: 1.5, maxWidth: 800, marginBottom: layout.descriptionMarginBottom }}>
            {description.length > layout.descriptionLimit ? description.slice(0, layout.descriptionLimit) + '…' : description}
          </div>

          {tech.length > 0 && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 'auto', marginBottom: layout.techMarginBottom }}>
              {tech.slice(0, 5).map((t: string) => (
                <div key={t} style={{
                  fontSize: layout.techSize,
                  padding: '6px 14px',
                  borderRadius: 6,
                  border: `1px solid ${accent}40`,
                  color: accent,
                  background: `${accent}10`,
                }}>
                  {t}
                </div>
              ))}
              {tech.length > 5 && (
                <div style={{ fontSize: layout.techSize, padding: '6px 14px', color: '#666' }}>
                  {layout.splitMoreLabel ? <>+{tech.length - 5} more</> : `+${tech.length - 5} more`}
                </div>
              )}
            </div>
          )}
        </div>

        <div style={{ position: 'absolute', bottom: layout.footerBottom, left: 80, display: 'flex', alignItems: 'center', gap: 12, fontSize: layout.footerSize, color: '#555' }}>
          <div style={{ width: layout.logoSize, height: layout.logoSize, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontWeight: 800, fontSize: layout.logoFontSize }}>C</div>
          <span>bookchaowalit.com</span>
        </div>
      </div>
    ),
    { ...layout.size }
  );
}
