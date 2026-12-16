import type { CSSProperties } from 'react';

export interface VideoFrameProps {
  url: string | null;
  title: string;
  subtitle?: string;
  borderColor?: string;
}

type ResolvedMedia =
  | { kind: 'iframe'; src: string }
  | { kind: 'video'; src: string }
  | null;

const DIRECT_VIDEO_EXT_RE = /\.(mp4|webm|ogg)(\?.*)?$/i;

function resolveVideoMedia(rawUrl: string | null): ResolvedMedia {
  if (!rawUrl) {
    return null;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  if (
    trimmed.startsWith('/') &&
    !trimmed.startsWith('//') &&
    DIRECT_VIDEO_EXT_RE.test(trimmed)
  ) {
    return { kind: 'video', src: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }

    if (DIRECT_VIDEO_EXT_RE.test(parsed.pathname)) {
      return { kind: 'video', src: trimmed };
    }

    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (id) {
        return {
          kind: 'iframe',
          src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`,
        };
      }
    }

    if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'www.youtube-nocookie.com'
    ) {
      if (parsed.pathname.startsWith('/embed/')) {
        return { kind: 'iframe', src: trimmed };
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.slice('/shorts/'.length).split('/')[0];
        if (id) {
          return {
            kind: 'iframe',
            src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`,
          };
        }
      }
      const watchId = parsed.searchParams.get('v');
      if (watchId) {
        return {
          kind: 'iframe',
          src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(watchId)}`,
        };
      }
    }

    if (host === 'vimeo.com' || host === 'www.vimeo.com') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (id && /^\d+$/.test(id)) {
        return {
          kind: 'iframe',
          src: `https://player.vimeo.com/video/${id}`,
        };
      }
    }

    if (host === 'player.vimeo.com') {
      return { kind: 'iframe', src: trimmed };
    }

    return { kind: 'iframe', src: trimmed };
  } catch {
    return null;
  }
}

/**
 * Renders an embedded video player when a valid URL is configured, or a clean
 * striped 16:9 placeholder frame without draft badges when url is null.
 */
export function VideoFrame({
  url,
  title,
  subtitle,
  borderColor,
}: VideoFrameProps) {
  const media = resolveVideoMedia(url);

  const frameStyle: CSSProperties = {
    ...(borderColor ? { borderColor } : {}),
    ...(media ? { padding: 0, overflow: 'hidden' } : {}),
  };

  if (media?.kind === 'iframe') {
    return (
      <div className="video" style={frameStyle}>
        <iframe
          src={media.src}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{
            width: '100%',
            height: '100%',
            border: 0,
            display: 'block',
          }}
        />
      </div>
    );
  }

  if (media?.kind === 'video') {
    return (
      <div className="video" style={frameStyle}>
        <video
          controls
          preload="metadata"
          aria-label={title}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            objectFit: 'cover',
          }}
        >
          <source src={media.src} />
        </video>
      </div>
    );
  }

  return (
    <div className="video" style={frameStyle}>
      <span className="play" aria-hidden="true" />
      <b>{title}</b>
      {subtitle ? <span>{subtitle}</span> : null}
    </div>
  );
}
