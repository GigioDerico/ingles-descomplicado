import { describe, expect, it } from 'vitest';
import { buildLeadNoteMarkdown, mapLeadToTwentyPayload } from '@/lib/twenty-mapper';

describe('mapLeadToTwentyPayload', () => {
  it('maps desafio lead to national phones, select enums, and campanha summary', () => {
    const payload = mapLeadToTwentyPayload({
      formType: 'desafio',
      nome: 'Maria Clara Souza',
      whatsapp: '(11) 99999-8888',
      email: 'maria@example.com',
      nivel: 'Intermediário: me viro, mas travo para falar',
      objetivo: 'Trabalho',
      utms: { source: 'instagram', medium: 'bio', campaign: 'jan2027' },
    });

    expect(payload.name).toEqual({ firstName: 'Maria', lastName: 'Clara Souza' });
    expect(payload.phones).toEqual({
      primaryPhoneNumber: '11999998888',
      primaryPhoneCallingCode: '+55',
      primaryPhoneCountryCode: 'BR',
    });
    expect(payload.emails).toEqual({ primaryEmail: 'maria@example.com', additionalEmails: [] });
    expect(payload.nivelDeIngles).toBe('INTERMEDIARIO');
    expect(payload.objetivo).toEqual(['TRABALHO_CARREIRA']);
    expect(payload.origem).toBe('INSTAGRAM_DIRETO');
    expect(payload.campanha).toContain('[desafio-5-dias]');
    expect(payload.campanha).toContain('utm_source=instagram');
  });

  it('handles single-word name, missing email/objetivo on lista_espera, and meta source', () => {
    const payload = mapLeadToTwentyPayload(
      {
        formType: 'lista_espera',
        nome: 'Pedro',
        whatsapp: '1133334444',
        utms: { source: 'fbads' },
      },
      { includeUtmFields: true, includeFormField: true }
    );

    expect(payload.name).toEqual({ firstName: 'Pedro', lastName: '' });
    expect(payload.emails).toBeUndefined();
    expect(payload.objetivo).toBeUndefined();
    expect(payload.nivelDeIngles).toBe('NAO_SABE');
    expect(payload.origem).toBe('ANUNCIO_META');
    expect(payload.utmSource).toBe('fbads');
    expect(payload.formulario).toBe('LISTA_ESPERA');
  });

  it('uses default origem without UTMs and builds structured note markdown', () => {
    const payload = mapLeadToTwentyPayload(
      {
        formType: 'desafio',
        nome: 'João',
        whatsapp: '+55 11 98888-7777',
        nivel: 'Nunca estudei',
        objetivo: 'Viagem',
      },
      { includeUtmFields: false, includeFormField: true }
    );

    expect(payload.origem).toBe('SITE_LANDING_PAGE');
    expect(payload.campanha).toBe('[desafio-5-dias]');
    expect(payload.formulario).toBe('DESAFIO_5_DIAS');
    expect(payload.utmSource).toBeUndefined();

    const note = buildLeadNoteMarkdown({
      formType: 'desafio',
      nome: 'João',
      whatsapp: '+55 11 98888-7777',
      nivel: 'Nunca estudei',
      objetivo: 'Viagem',
      utms: { source: 'google', campaign: 'brand' },
    });
    expect(note).toContain('Desafio 5 Dias');
    expect(note).toContain('11988887777');
    expect(note).toContain('utm_source=google');
  });
});
