import type { ReactNode } from 'react';

export interface PhotoFrameProps {
  url: string | null;
  alt: string;
  tag?: string;
  caption?: string;
  children?: ReactNode;
}

/**
 * Renders a framed teacher photo when a URL is configured, or the striped
 * .photo placeholder frame with optional tag and overlay children (e.g. .ticket).
 */
export function PhotoFrame({
  url,
  alt,
  tag,
  caption,
  children,
}: PhotoFrameProps) {
  const trimmedUrl = url?.trim() || null;

  return (
    <div
      className="photo"
      role={trimmedUrl ? undefined : 'img'}
      aria-label={trimmedUrl ? undefined : alt}
    >
      {trimmedUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={trimmedUrl}
          alt={alt}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            borderRadius: '18px',
          }}
        />
      ) : null}
      {tag ? (
        <span className="tag hand" style={{ zIndex: 1 }}>
          {tag}
        </span>
      ) : null}
      {caption ? (
        <span className="cap" style={{ position: 'relative', zIndex: 1 }}>
          {caption}
        </span>
      ) : null}
      {children}
    </div>
  );
}
