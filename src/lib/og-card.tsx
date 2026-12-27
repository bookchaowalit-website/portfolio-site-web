import { ImageResponse } from 'next/og';

type OgCardContent = { title: string; subtitle: string };

/**
 * Dark "notebook" card shared by the section opengraph images (testimonials,
 * colophon, live-systems, now, uses). Each route file keeps its own `runtime`,
 * `size` and `contentType` exports because Next.js reads them statically.
 */
export function renderOgCard({
  content,
  size,
  emoji,
  accentBar,
  badgeBackground = 'linear-gradient(135deg, #60a5fa, #a78bfa, #c084fc)',
  badgeColor = '#fff',
}: {
  content: OgCardContent;
  size: { width: number; height: number };
  emoji?: string;
  accentBar: string;
  badgeBackground?: string;
  badgeColor?: string;
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#0a0a0a',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        {/* Dot grid background */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Accent bar */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 4,
            background: accentBar,
          }}
        />

        {/* Content */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'flex-start',
            padding: '60px 80px',
            flex: 1,
            position: 'relative',
            zIndex: 1,
          }}
        >
          {emoji && <div style={{ fontSize: 72, marginBottom: 16 }}>{emoji}</div>}
          <div
            style={{
              fontSize: 52,
              fontWeight: 700,
              color: '#fafafa',
              lineHeight: 1.1,
              marginBottom: 16,
            }}
          >
            {content.title}
          </div>
          <div
            style={{
              fontSize: 22,
              color: '#a1a1aa',
              maxWidth: 700,
              lineHeight: 1.4,
            }}
          >
            {content.subtitle}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '24px 80px',
            position: 'relative',
            zIndex: 1,
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              background: badgeBackground,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: badgeColor,
              fontSize: 18,
              fontWeight: 700,
            }}
          >
            C
          </div>
          <div style={{ fontSize: 16, color: '#71717a' }}>bookchaowalit.com</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
