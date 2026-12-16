import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDefaultRuntimeSettings, type RuntimeSettings } from '@/config/launch';

// Next.js uses tsconfig jsx: "preserve", so Vitest's esbuild falls back to classic JSX
(globalThis as unknown as { React: typeof React }).React = React;

const mockRedirect = vi.fn((url: string): never => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

const mockGetRuntimeSettings = vi.fn<() => Promise<RuntimeSettings>>();

vi.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
  useSearchParams: () => new URLSearchParams('transaction_id=tx-1&value=1182'),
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

describe('Enrollment (/matricula) and Welcome (/boas-vindas) pages', () => {
  beforeEach(() => {
    mockRedirect.mockClear();
    mockGetRuntimeSettings.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('EnrollmentOfferCtas', () => {
    it('shows pre-launch notice and challenge CTA instead of checkout when isPreLaunch is true', async () => {
      const { EnrollmentOfferCtas } = await import(
        '@/components/EnrollmentOfferCtas'
      );

      const html = renderToStaticMarkup(
        React.createElement(EnrollmentOfferCtas, {
          isPreLaunch: true,
          kiwifyCheckoutUrl: 'https://pay.kiwify.com.br/abc',
          supportWhatsapp: '',
        })
      );

      expect(html).toContain(
        'As matrículas abrem em 29 de janeiro, às 20h, ao final do desafio.'
      );
      expect(html).toContain('href="/"');
      expect(html).toContain('Participar do desafio gratuito');
      expect(html).not.toContain('https://pay.kiwify.com.br/abc');
      expect(html).not.toContain('Prefiro tirar dúvidas no WhatsApp');
    });

    it('shows live Kiwify checkout link and WhatsApp support CTA when live', async () => {
      const { EnrollmentOfferCtas } = await import(
        '@/components/EnrollmentOfferCtas'
      );

      const html = renderToStaticMarkup(
        React.createElement(EnrollmentOfferCtas, {
          isPreLaunch: false,
          kiwifyCheckoutUrl: 'https://pay.kiwify.com.br/abc',
          supportWhatsapp: 'https://wa.me/5511999999999',
        })
      );

      expect(html).toContain('href="https://pay.kiwify.com.br/abc"');
      expect(html).toContain('Garantir minha vaga');
      expect(html).toContain('Pagamento seguro pela Kiwify.');
      expect(html).toContain('href="https://wa.me/5511999999999"');
      expect(html).toContain('Prefiro tirar dúvidas no WhatsApp');
    });

    it('falls back cleanly without dead # links when live checkout URL is empty', async () => {
      const { EnrollmentOfferCtas } = await import(
        '@/components/EnrollmentOfferCtas'
      );

      const html = renderToStaticMarkup(
        React.createElement(EnrollmentOfferCtas, {
          isPreLaunch: false,
          kiwifyCheckoutUrl: '   ',
          supportWhatsapp: 'https://wa.me/5511999999999',
        })
      );

      expect(html).toContain(
        'Link de matrícula disponível em breve pelo WhatsApp.'
      );
      expect(html).toContain('href="https://wa.me/5511999999999"');
      expect(html).not.toContain('href="#"');
    });
  });

  describe('/matricula page', () => {
    it('redirects to /encerrado when launchPhase is encerrado and redirectEnrollmentWhenClosed is true', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'encerrado',
        redirectEnrollmentWhenClosed: true,
      });

      const { default: MatriculaPage } = await import('@/app/matricula/page');

      await expect(MatriculaPage()).rejects.toThrow('NEXT_REDIRECT:/encerrado');
      expect(mockRedirect).toHaveBeenCalledWith('/encerrado');
    });

    it('renders /matricula in pre-launch mode without draft markers or unconfirmed sections', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'desafio',
        allowCheckoutDuringChallenge: false,
        filledSeats: null,
        supportWhatsapp: '',
        kiwifyCheckoutUrl: '',
      });

      const { default: MatriculaPage, metadata } = await import(
        '@/app/matricula/page'
      );

      expect(metadata.title).toEqual({
        absolute: 'Matrícula Turma Básico 1 · Inglês Descomplicado',
      });
      expect(typeof metadata.description).toBe('string');
      expect(metadata.openGraph).toEqual({
        title: 'Matrícula Turma Básico 1 · Inglês Descomplicado',
        description: metadata.description,
        type: 'website',
        locale: 'pt_BR',
      });

      const element = await MatriculaPage();
      const html = renderToStaticMarkup(element);

      expect(html).toContain('Participar do desafio');
      expect(html).toContain('Destrave o inglês e fale com');
      expect(html).toContain('Turma aberta agora');
      expect(html).toContain('box-shadow:6px 6px 0 var(--red)');
      expect(html).toContain(
        'As matrículas abrem em 29 de janeiro, às 20h, ao final do desafio.'
      );

      // Unconfirmed / draft omissions
      expect(html).not.toContain('class="pend"');
      expect(html).not.toContain('class="todo"');
      expect(html).not.toContain('O que esperar com estudo regular');
      expect(html).not.toContain('id="matricula-quotes"');
      expect(html).not.toContain('Vagas preenchidas');
      expect(html).not.toContain('href="#matricula-whatsapp"');
      expect(html).not.toContain('Quanto tempo por dia eu preciso?');
      expect(html).toContain('Preciso ter algum nível?');
    });

    it('renders live checkout, Básico highlight, and clamped seat progress bar when filledSeats is configured', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'matricula',
        filledSeats: 12,
        totalSeats: 30,
        kiwifyCheckoutUrl: 'https://pay.kiwify.com.br/turma1',
        supportWhatsapp: 'https://wa.me/5511999999999',
      });

      const { default: MatriculaPage } = await import('@/app/matricula/page');
      const element = await MatriculaPage();
      const html = renderToStaticMarkup(element);

      expect(html).toContain('href="#matricula-oferta"');
      expect(html).toContain('Garantir minha vaga');
      expect(html).toContain('Vagas preenchidas');
      expect(html).toContain('12/30 (40%)');
      expect(html).toContain('width:40%');
      expect(html).toContain('href="https://pay.kiwify.com.br/turma1"');
      expect(html).toContain('Tirar dúvidas no WhatsApp');
    });

    it('clamps seat progress bar percentage to 100 when filledSeats exceeds totalSeats', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'matricula',
        filledSeats: 45,
        totalSeats: 30,
      });

      const { default: MatriculaPage } = await import('@/app/matricula/page');
      const element = await MatriculaPage();
      const html = renderToStaticMarkup(element);

      expect(html).toContain('45/30 (100%)');
      expect(html).toContain('width:100%');
    });
  });

  describe('/boas-vindas page', () => {
    it('renders post-purchase welcome page with noindex metadata, clean fallbacks, and zero draft markers', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'matricula',
        cohortWhatsappGroup: '',
        supportWhatsapp: '',
      });

      const { default: BoasVindasPage, metadata } = await import(
        '@/app/boas-vindas/page'
      );

      expect(metadata.title).toEqual({
        absolute: 'Bem-vindo à turma · Inglês Descomplicado',
      });
      expect(metadata.robots).toEqual({ index: false, follow: false });
      expect(typeof metadata.description).toBe('string');
      expect(metadata.openGraph).toEqual({
        title: 'Bem-vindo à turma · Inglês Descomplicado',
        description: metadata.description,
        type: 'website',
        locale: 'pt_BR',
      });

      const element = await BoasVindasPage();
      const html = renderToStaticMarkup(element);

      expect(html).toContain('Matrícula confirmada');
      expect(html).toContain('Bem-vindo à');
      expect(html).toContain('Seus próximos passos');
      expect(html).toContain('Calendário até a primeira aula');
      expect(html).toContain('13 e 14 fev');
      expect(html).toContain('15 fev');
      expect(html).toContain('Welcome aboard!');
      expect(html).toContain(
        'O link do grupo da turma será enviado no seu WhatsApp em instantes.'
      );

      expect(html).not.toContain('class="pend"');
      expect(html).not.toContain('class="todo"');
      expect(html).not.toContain('#boas-vindas-grupo-turma');
      expect(html).not.toContain('#boas-vindas-atendimento');
      expect(html).not.toContain('Falar no WhatsApp');
    });

    it('renders cohort group and support WhatsApp links when configured', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'matricula',
        cohortWhatsappGroup: 'https://chat.whatsapp.com/TurmaBasico1',
        supportWhatsapp: 'https://wa.me/5511988887777',
      });

      const { default: BoasVindasPage } = await import(
        '@/app/boas-vindas/page'
      );
      const element = await BoasVindasPage();
      const html = renderToStaticMarkup(element);

      expect(html).toContain('href="https://chat.whatsapp.com/TurmaBasico1"');
      expect(html).toContain('Entrar no grupo da turma');
      expect(html).toContain('href="https://wa.me/5511988887777"');
      expect(html).toContain('Falar no WhatsApp');
    });
  });
});
