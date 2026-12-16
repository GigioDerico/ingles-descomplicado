import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getDefaultRuntimeSettings,
  launchConfig,
  type RuntimeSettings,
} from '@/config/launch';
import { validateWaitlistFields } from '@/lib/lead-client';

// Next.js uses tsconfig jsx: "preserve", so Vitest's esbuild falls back to classic JSX
(globalThis as unknown as { React: typeof React }).React = React;

const mockGetRuntimeSettings = vi.fn<() => Promise<RuntimeSettings>>();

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

describe('validateWaitlistFields', () => {
  it('accepts valid nome and 10- or 11-digit Brazilian WhatsApp numbers', () => {
    const mobile = validateWaitlistFields({
      nome: 'Maria Souza',
      whatsapp: '(11) 99999-8888',
    });

    expect(mobile.valid).toBe(true);
    expect(mobile.missing).toEqual([]);
    expect(mobile.invalidFields).toEqual({ nome: false, whatsapp: false });
    expect(mobile.errorMessage).toBe('');

    const landline = validateWaitlistFields({
      nome: 'João Silva',
      whatsapp: '+55 (11) 3333-4444',
    });

    expect(landline.valid).toBe(true);
    expect(landline.missing).toEqual([]);
    expect(landline.invalidFields).toEqual({ nome: false, whatsapp: false });
    expect(landline.errorMessage).toBe('');
  });

  it('rejects short/missing nome and 9-digit WhatsApp numbers with clear Portuguese feedback', () => {
    const missingBoth = validateWaitlistFields({
      nome: ' ',
      whatsapp: '119999888',
    });

    expect(missingBoth.valid).toBe(false);
    expect(missingBoth.missing).toEqual(['seu nome', 'um WhatsApp com DDD']);
    expect(missingBoth.invalidFields).toEqual({ nome: true, whatsapp: true });
    expect(missingBoth.errorMessage).toBe(
      'Falta preencher: seu nome, um WhatsApp com DDD.'
    );

    const shortNameOnly = validateWaitlistFields({
      nome: 'A',
      whatsapp: '11999998888',
    });

    expect(shortNameOnly.valid).toBe(false);
    expect(shortNameOnly.missing).toEqual(['seu nome']);
    expect(shortNameOnly.invalidFields).toEqual({ nome: true, whatsapp: false });
    expect(shortNameOnly.errorMessage).toBe('Falta preencher: seu nome.');
  });
});

describe('Public pages: /links, /encerrado, /privacidade', () => {
  beforeEach(() => {
    mockGetRuntimeSettings.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  describe('/links page', () => {
    it('renders desafio phase primary CTA with UTM params, omits empty WhatsApp & testimonials, and has no draft markers', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'desafio',
        supportWhatsapp: '',
      });

      const { default: LinksPage, metadata } = await import(
        '@/app/links/page'
      );

      expect(metadata.title).toEqual({
        absolute: 'Links · Prof. Luigi · Inglês Descomplicado',
      });
      expect(typeof metadata.description).toBe('string');
      expect(metadata.openGraph).toEqual({
        title: 'Links · Prof. Luigi · Inglês Descomplicado',
        description: metadata.description,
        type: 'website',
        locale: 'pt_BR',
      });

      const element = await LinksPage();
      const html = renderToStaticMarkup(element);

      expect(html).toContain('Prof. Luigi');
      expect(html).toContain('Inglês Descomplicado');
      expect(html).toContain(launchConfig.teacher.shortBio);
      expect(html).toContain(
        'href="/?utm_source=instagram&amp;utm_medium=bio&amp;utm_campaign=desafio_bio"'
      );
      expect(html).toContain(
        `Desafio gratuito · ${launchConfig.dates.challengeRange}`
      );
      expect(html).toContain(
        'href="/matricula?utm_source=instagram&amp;utm_medium=bio&amp;utm_campaign=conheca_curso"'
      );
      expect(html).toContain('Conheça o curso');
      expect(html).not.toContain('Fale comigo no WhatsApp');
      expect(html).not.toContain('href="#"');
      expect(html).not.toContain('Depoimentos de alunos');
      expect(html).not.toContain('class="pend"');
      expect(html).not.toContain('class="todo"');
    });

    it('renders matricula phase primary CTA and WhatsApp link when configured', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'matricula',
        supportWhatsapp: 'https://wa.me/5511999999999',
      });

      const { default: LinksPage } = await import('@/app/links/page');
      const element = await LinksPage();
      const html = renderToStaticMarkup(element);

      expect(html).toContain(
        'href="/matricula?utm_source=instagram&amp;utm_medium=bio&amp;utm_campaign=matricula_bio"'
      );
      expect(html).toContain('Matrículas abertas · Turma Básico 1');
      expect(html).toContain('href="https://wa.me/5511999999999"');
      expect(html).toContain('Fale comigo no WhatsApp');
    });

    it('renders waitlist CTA in encerrado phase when freeClassUrl is null, and free class CTA when configured', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'encerrado',
        supportWhatsapp: '',
      });

      const { default: LinksPage } = await import('@/app/links/page');
      const waitlistHtml = renderToStaticMarkup(await LinksPage());

      expect(waitlistHtml).toContain(
        'href="/encerrado?utm_source=instagram&amp;utm_medium=bio&amp;utm_campaign=lista_espera_bio"'
      );
      expect(waitlistHtml).toContain('Lista de espera · Próxima turma');

      const originalFreeClassUrl = launchConfig.links.freeClassUrl;
      (launchConfig.links as { freeClassUrl: string | null }).freeClassUrl =
        'https://youtube.com/watch?v=aula-gratuita';
      try {
        const freeClassHtml = renderToStaticMarkup(await LinksPage());
        expect(freeClassHtml).toContain(
          'href="https://youtube.com/watch?v=aula-gratuita"'
        );
        expect(freeClassHtml).toContain('Aula gratuita · Assista agora');
      } finally {
        (launchConfig.links as { freeClassUrl: string | null }).freeClassUrl =
          originalFreeClassUrl;
      }
    });
  });

  describe('/encerrado page', () => {
    it('renders waitlist hero, form, and Instagram section with zero draft markers or Rascunho text', async () => {
      mockGetRuntimeSettings.mockResolvedValue({
        ...getDefaultRuntimeSettings(),
        launchPhase: 'encerrado',
        supportWhatsapp: 'https://wa.me/5511999999999',
      });

      const { default: EncerradoPage, metadata } = await import(
        '@/app/encerrado/page'
      );

      expect(metadata.title).toEqual({
        absolute: 'Matrículas encerradas · Inglês Descomplicado',
      });
      expect(typeof metadata.description).toBe('string');
      expect(metadata.openGraph).toEqual({
        title: 'Matrículas encerradas · Inglês Descomplicado',
        description: metadata.description,
        type: 'website',
        locale: 'pt_BR',
      });

      const element = await EncerradoPage();
      const html = renderToStaticMarkup(element);

      expect(html).toContain('Turma Básico 1 de fevereiro');
      expect(html).toContain('As matrículas');
      expect(html).toContain('fecharam');
      expect(html).toContain('<h2 style="font-size:30px">Lista da próxima turma</h2>');
      expect(html).toContain(launchConfig.dates.nextCohort);
      expect(html).toContain('id="encerrado-f"');
      expect(html).toContain('id="encerrado-err"');
      expect(html).toContain('Quero entrar na lista');
      expect(html).toContain('href="/privacidade"');
      expect(html).toContain('Pronto, você está na lista.');
      expect(html).toContain('Enquanto isso, continue praticando');
      expect(html).toContain('@cursoinglesdescomplicado');
      expect(html).toContain('Practice makes perfect!');

      expect(html).not.toContain('class="pend"');
      expect(html).not.toContain('class="todo"');
      expect(html).not.toContain('Rascunho');
      expect(html).not.toContain('confirmar data da próxima turma');
    });
  });

  describe('/privacidade page', () => {
    it('renders clean LGPD policy with neutral fallbacks and zero draft markers', async () => {
      const { default: PrivacidadePage, metadata } = await import(
        '@/app/privacidade/page'
      );

      expect(metadata.title).toEqual({
        absolute: 'Política de Privacidade · Inglês Descomplicado',
      });
      expect(typeof metadata.description).toBe('string');
      expect(metadata.openGraph).toEqual({
        title: 'Política de Privacidade · Inglês Descomplicado',
        description: metadata.description,
        type: 'website',
        locale: 'pt_BR',
      });

      const element = PrivacidadePage();
      const html = renderToStaticMarkup(element);

      expect(html).toContain('Política de privacidade');
      expect(html).toContain('equipe do Inglês Descomplicado (Prof. Luigi)');
      expect(html).toContain('nossos canais oficiais de atendimento');
      expect(html).toContain('Kiwify');
      expect(html).toContain('Lei 13.709/2018');
      expect(html).toContain('Voltar ao desafio');
      expect(html).toContain('href="/"');

      expect(html).not.toContain('class="pend"');
      expect(html).not.toContain('class="todo"');
      expect(html).not.toContain('modelo inicial');
      expect(html).not.toContain('revisar com um advogado');
      expect(html).not.toContain('Última atualização');
    });
  });
});
