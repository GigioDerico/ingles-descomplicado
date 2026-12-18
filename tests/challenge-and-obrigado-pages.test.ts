import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getDefaultRuntimeSettings,
  launchConfig,
  type RuntimeSettings,
} from '@/config/launch';

// Next.js uses tsconfig jsx: "preserve", so Vitest's esbuild falls back to classic JSX
(globalThis as unknown as { React: typeof React }).React = React;

const mockRedirect = vi.fn((url: string): never => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

const mockGetRuntimeSettings = vi.fn<() => Promise<RuntimeSettings>>();
const mockTrackEvent = vi.fn();

vi.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => React.createElement('a', { href, ...rest }, children),
}));

vi.mock('@/lib/runtime-settings', () => ({
  getRuntimeSettings: () => mockGetRuntimeSettings(),
}));

vi.mock('@/lib/analytics', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/analytics')>('@/lib/analytics');
  return {
    ...actual,
    trackEvent: (...args: unknown[]) => mockTrackEvent(...args),
  };
});

function findElementsExpandingFunctions(
  node: React.ReactNode,
  predicate: (el: React.ReactElement<Record<string, unknown>>) => boolean
): Array<React.ReactElement<Record<string, unknown>>> {
  const results: Array<React.ReactElement<Record<string, unknown>>> = [];

  function visit(current: React.ReactNode) {
    if (current == null || typeof current === 'boolean') {
      return;
    }
    if (Array.isArray(current)) {
      current.forEach(visit);
      return;
    }
    if (!React.isValidElement(current)) {
      return;
    }

    const element = current as React.ReactElement<Record<string, unknown>>;
    if (predicate(element)) {
      results.push(element);
    }

    if (typeof element.type === 'function') {
      const fn = element.type as (props: Record<string, unknown>) => React.ReactNode;
      // Skip components that rely on React hooks (e.g., ChallengeForm, PageEventTrigger)
      if (!fn.name.includes('Trigger') && !fn.name.includes('Form')) {
        visit(fn(element.props));
        return;
      }
    }

    if (element.props && 'children' in element.props) {
      visit(element.props.children as React.ReactNode);
    }
  }

  visit(node);
  return results;
}

describe('Challenge (/) and Thank-you (/obrigado) pages', () => {
  beforeEach(() => {
    mockRedirect.mockClear();
    mockGetRuntimeSettings.mockReset();
    mockTrackEvent.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('/ challenge page', () => {
    it('redirects to /matricula when launchPhase is matricula', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'matricula',
      });

      const { default: ChallengePage } = await import('@/app/page');

      await expect(ChallengePage()).rejects.toThrow('NEXT_REDIRECT:/matricula');
      expect(mockRedirect).toHaveBeenCalledWith('/matricula');
    });

    it('redirects to /encerrado when launchPhase is encerrado', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'encerrado',
      });

      const { default: ChallengePage } = await import('@/app/page');

      await expect(ChallengePage()).rejects.toThrow('NEXT_REDIRECT:/encerrado');
      expect(mockRedirect).toHaveBeenCalledWith('/encerrado');
    });

    it('exports route-specific description and openGraph metadata', async () => {
      const { metadata } = await import('@/app/page');

      expect(metadata.title).toEqual({
        absolute: launchConfig.brand.siteTitle,
      });
      expect(typeof metadata.description).toBe('string');
      expect((metadata.description as string).length).toBeGreaterThan(20);
      expect(metadata.openGraph).toEqual({
        title: launchConfig.brand.siteTitle,
        description: metadata.description,
        type: 'website',
        locale: 'pt_BR',
      });
    });

    it('hides price details when showPriceOnChallenge is false', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'desafio',
        showPriceOnChallenge: false,
      });

      const { default: ChallengePage } = await import('@/app/page');
      const html = renderToStaticMarkup(await ChallengePage());

      expect(html).toContain('Destrave');
      expect(html).toContain('id="desafio-days"');
      expect(html).toContain('id="desafio-f"');
      expect(html).toContain(
        'Os valores e a condição especial de lançamento serão revelados na live do dia 5'
      );
      expect(html).not.toContain('Investimento');
      expect(html).not.toContain(launchConfig.offer.priceFormatted);
      expect(html).not.toContain('class="pend"');
      expect(html).not.toContain('class="todo"');
    });

    it('reveals investment price when showPriceOnChallenge is true', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'desafio',
        showPriceOnChallenge: true,
      });

      const { default: ChallengePage } = await import('@/app/page');
      const html = renderToStaticMarkup(await ChallengePage());

      expect(html).toContain('Investimento');
      expect(html).toContain(launchConfig.offer.priceFormatted);
      expect(html).not.toContain(launchConfig.offer.monthlyEquivalent);
      expect(html).not.toContain(
        'Os valores e a condição especial de lançamento serão revelados na live do dia 5'
      );
    });
  });

  describe('/obrigado page', () => {
    it('exports noindex metadata with description and openGraph', async () => {
      const { metadata } = await import('@/app/obrigado/page');

      expect(metadata.title).toEqual({
        absolute: 'Inscrição confirmada · Inglês Descomplicado',
      });
      expect(metadata.robots).toEqual({ index: false, follow: false });
      expect(typeof metadata.description).toBe('string');
      expect(metadata.openGraph).toEqual({
        title: 'Inscrição confirmada · Inglês Descomplicado',
        description: metadata.description,
        type: 'website',
        locale: 'pt_BR',
      });
    });

    it('renders safe fallback text when challengeWhatsappGroup is empty, plus agenda and checklist without draft markers', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        challengeWhatsappGroup: '',
      });

      const { default: ObrigadoPage } = await import('@/app/obrigado/page');
      const html = renderToStaticMarkup(await ObrigadoPage());

      expect(html).toContain('Falta só');
      expect(html).toContain('1 passo');
      expect(html).toContain(
        'O link do grupo será enviado no seu WhatsApp em instantes.'
      );
      expect(html).toContain('id="obrigado-agenda"');
      expect(html).toContain('Dia 1');
      expect(html).toContain('Dia 5');
      expect(html).toContain('Enquanto o desafio não começa');
      expect(html).toContain('Salve o número do Luigi');
      expect(html).toContain('Responda a enquete no grupo:');
      expect(html).not.toContain('Entrar no grupo do desafio');
      expect(html).not.toContain('class="pend"');
      expect(html).not.toContain('class="todo"');
    });

    it('renders WhatsappCtaLink in GroupCta and tracks Contact event on click when challengeWhatsappGroup is set', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        challengeWhatsappGroup: 'https://chat.whatsapp.com/Desafio5Dias',
      });

      const { default: ObrigadoPage } = await import('@/app/obrigado/page');
      const tree = await ObrigadoPage();
      const html = renderToStaticMarkup(tree);

      expect(html).toContain('href="https://chat.whatsapp.com/Desafio5Dias"');
      expect(html).toContain('class="btn wa big-wa"');
      expect(html).toContain('Entrar no grupo do desafio');

      const groupAnchors = findElementsExpandingFunctions(
        tree,
        (el) =>
          el.type === 'a' &&
          el.props.href === 'https://chat.whatsapp.com/Desafio5Dias'
      );

      expect(groupAnchors.length).toBe(2);
      const onClick = groupAnchors[0]?.props.onClick as (() => void) | undefined;
      expect(typeof onClick).toBe('function');
      onClick?.();

      expect(mockTrackEvent).toHaveBeenCalledTimes(1);
      expect(mockTrackEvent).toHaveBeenCalledWith('Contact', {
        content_name: 'obrigado_grupo_desafio',
      });
    });
  });
});
