import type { Metadata } from 'next';

export interface RouteMetadataInput {
  title: string;
  description: string;
  noIndex?: boolean;
}

/**
 * Builds consistent Next.js route metadata with absolute title, description,
 * Portuguese OpenGraph tags, and optional noindex robots directives.
 */
export function buildRouteMetadata({
  title,
  description,
  noIndex = false,
}: RouteMetadataInput): Metadata {
  return {
    title: {
      absolute: title,
    },
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      locale: 'pt_BR',
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
  };
}
