import type { Testimonial } from '@/config/launch';
import { VideoFrame } from '@/components/VideoFrame';

export interface TestimonialsGridProps {
  items: readonly Testimonial[];
  count: number;
}

/**
 * Renders configured real student testimonials up to `count`.
 * Returns null when no testimonials are configured so placeholder quotes
 * never render in production.
 */
export function TestimonialsGrid({ items, count }: TestimonialsGridProps) {
  if (items.length === 0 || count <= 0) {
    return null;
  }

  const visibleItems = items.slice(0, count);

  return (
    <div className="grid">
      {visibleItems.map((item) => {
        const meta = [item.role, item.city].filter(Boolean).join(' · ');

        return (
          <article className="card quote" key={item.id}>
            <div className="stars" aria-label="Avaliação 5 de 5 estrelas">
              ★★★★★
            </div>
            {item.videoUrl ? (
              <div style={{ marginTop: 10 }}>
                <VideoFrame
                  url={item.videoUrl}
                  title={`Depoimento de ${item.name}`}
                />
              </div>
            ) : null}
            <p>{item.quote}</p>
            <div className="who">
              {item.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.avatarUrl}
                  alt={item.name}
                  width={48}
                  height={48}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    border: '2px solid var(--navy)',
                    objectFit: 'cover',
                    flex: 'none',
                  }}
                />
              ) : (
                <i aria-hidden="true" />
              )}
              <div>
                <b>{item.name}</b>
                {meta ? (
                  <div className="muted" style={{ fontSize: 14 }}>
                    {meta}
                  </div>
                ) : null}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
