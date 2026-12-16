import { describe, expect, it } from 'vitest';
import { leadInputSchema, normalizeBrPhone } from '@/lib/lead-schema';

describe('normalizeBrPhone & leadInputSchema', () => {
  it('strips formatting and optional +55 country prefix to 10-11 digits', () => {
    expect(normalizeBrPhone('(11) 99999-9999')).toBe('11999999999');
    expect(normalizeBrPhone('+55 11 99999-9999')).toBe('11999999999');
    expect(normalizeBrPhone('551133334444')).toBe('1133334444');
  });

  it('rejects 9-digit or 12-digit invalid numbers and missing challenge fields', () => {
    const badPhone = leadInputSchema.safeParse({
      formType: 'desafio',
      nome: 'Ana Silva',
      whatsapp: '119999999',
      nivel: 'Nunca estudei',
      objetivo: 'Trabalho',
    });
    expect(badPhone.success).toBe(false);

    const missingNivel = leadInputSchema.safeParse({
      formType: 'desafio',
      nome: 'Ana Silva',
      whatsapp: '11999999999',
      objetivo: 'Trabalho',
    });
    expect(missingNivel.success).toBe(false);
  });

  it('allows optional email, nivel, and objetivo on lista_espera', () => {
    const waitlist = leadInputSchema.safeParse({
      formType: 'lista_espera',
      nome: 'Carlos',
      whatsapp: '(21) 98888-7777',
      email: '',
    });
    expect(waitlist.success).toBe(true);
    if (waitlist.success) {
      expect(waitlist.data.email).toBeUndefined();
      expect(waitlist.data.whatsapp).toBe('21988887777');
    }
  });

  it('rejects invalid non-empty email and preserves honeypot website when provided', () => {
    const badEmail = leadInputSchema.safeParse({
      formType: 'lista_espera',
      nome: 'Carlos',
      whatsapp: '21988887777',
      email: 'not-an-email',
    });
    expect(badEmail.success).toBe(false);

    const bot = leadInputSchema.safeParse({
      formType: 'lista_espera',
      nome: 'Bot User',
      whatsapp: '21988887777',
      website: 'https://spam.example.com',
    });
    expect(bot.success).toBe(true);
    if (bot.success) {
      expect(bot.data.website).toBe('https://spam.example.com');
    }
  });
});
