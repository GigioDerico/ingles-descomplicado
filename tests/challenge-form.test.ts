import { describe, expect, it, vi } from 'vitest';
import {
  formatBrPhoneInput,
  submitLead,
  validateChallengeFields,
} from '@/lib/lead-client';
import type { LeadInput } from '@/lib/lead-schema';

describe('formatBrPhoneInput', () => {
  it('formats 11-digit mobile numbers as (XX) XXXXX-XXXX', () => {
    expect(formatBrPhoneInput('11999998888')).toBe('(11) 99999-8888');
  });

  it('formats 10-digit landline numbers as (XX) XXXX-XXXX', () => {
    expect(formatBrPhoneInput('1133334444')).toBe('(11) 3333-4444');
  });

  it('strips leading country code 55 when input has more than 11 digits', () => {
    expect(formatBrPhoneInput('5511999998888')).toBe('(11) 99999-8888');
    expect(formatBrPhoneInput('+55 (11) 3333-4444')).toBe('(11) 3333-4444');
  });

  it('formats partial inputs progressively without losing digits', () => {
    expect(formatBrPhoneInput('')).toBe('');
    expect(formatBrPhoneInput('1')).toBe('(1');
    expect(formatBrPhoneInput('1199')).toBe('(11) 99');
    expect(formatBrPhoneInput('11999988')).toBe('(11) 9999-88');
  });
});

describe('validateChallengeFields', () => {
  it('accepts valid challenge form fields with or without optional email', () => {
    const validWithoutEmail = validateChallengeFields({
      nome: 'Maria Souza',
      whatsapp: '(11) 99999-8888',
      email: '',
      nivel: 'Nunca estudei',
      objetivo: 'Trabalho',
    });

    expect(validWithoutEmail.valid).toBe(true);
    expect(validWithoutEmail.missing).toEqual([]);
    expect(validWithoutEmail.errorMessage).toBe('');
    expect(validWithoutEmail.invalidFields).toEqual({
      nome: false,
      whatsapp: false,
      email: false,
      nivel: false,
      objetivo: false,
    });

    const validWithEmail = validateChallengeFields({
      nome: 'João Silva',
      whatsapp: '1133334444',
      email: 'joao@example.com',
      nivel: 'Avançado',
      objetivo: 'Viagem',
    });

    expect(validWithEmail.valid).toBe(true);
    expect(validWithEmail.invalidFields.email).toBe(false);
  });

  it('marks missing nome, invalid 9-digit whatsapp, missing nivel, missing objetivo, and invalid non-empty email', () => {
    const result = validateChallengeFields({
      nome: ' ',
      whatsapp: '119999888',
      email: 'invalido@',
      nivel: '',
      objetivo: '',
    });

    expect(result.valid).toBe(false);
    expect(result.invalidFields).toEqual({
      nome: true,
      whatsapp: true,
      email: true,
      nivel: true,
      objetivo: true,
    });
    expect(result.missing).toContain('seu nome');
    expect(result.missing).toContain('um WhatsApp com DDD');
    expect(result.missing).toContain('o seu nível');
    expect(result.missing).toContain('para que você precisa do inglês');
    expect(result.errorMessage).toMatch(/Falta preencher:/);
    expect(result.errorMessage).toMatch(/e-mail válido/i);
  });

  it('reports invalid email cleanly even when all required fields are filled', () => {
    const result = validateChallengeFields({
      nome: 'Ana Paula',
      whatsapp: '11999998888',
      email: 'nao-e-email',
      nivel: 'Avançado',
      objetivo: 'Outro',
    });

    expect(result.valid).toBe(false);
    expect(result.missing).toEqual([]);
    expect(result.invalidFields).toEqual({
      nome: false,
      whatsapp: false,
      email: true,
      nivel: false,
      objetivo: false,
    });
    expect(result.errorMessage).toBe('Informe um e-mail válido.');
  });
});

describe('submitLead', () => {
  const samplePayload: LeadInput = {
    formType: 'desafio',
    nome: 'Maria Souza',
    whatsapp: '11999998888',
    email: 'maria@example.com',
    nivel: 'Nunca estudei',
    objetivo: 'Trabalho',
    utms: { source: 'instagram' },
  };

  it('posts JSON to /api/leads and returns { ok: true, mode } on 200', async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, mode: 'created' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const result = await submitLead(samplePayload, mockFetch);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/leads',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(samplePayload),
      })
    );
    expect(result).toEqual({ ok: true, mode: 'created' });
  });

  it('returns { ok: false, error } on 502 without throwing or faking success', async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: false,
          error:
            'Não foi possível concluir seu cadastro agora. Tente novamente ou fale com a gente no WhatsApp.',
        }),
        {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    );

    const result = await submitLead(samplePayload, mockFetch);

    expect(result).toEqual({
      ok: false,
      error:
        'Não foi possível concluir seu cadastro agora. Tente novamente ou fale com a gente no WhatsApp.',
    });
  });

  it('returns { ok: false, error } on network rejection or non-JSON error responses', async () => {
    const failingFetch = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new Error('Network down'));

    const networkResult = await submitLead(samplePayload, failingFetch);
    expect(networkResult.ok).toBe(false);
    if (!networkResult.ok) {
      expect(networkResult.error).toContain('Não foi possível concluir');
    }

    const htmlErrorFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response('<html>Bad Gateway</html>', {
        status: 502,
        headers: { 'Content-Type': 'text/html' },
      })
    );

    const htmlResult = await submitLead(samplePayload, htmlErrorFetch);
    expect(htmlResult.ok).toBe(false);
    if (!htmlResult.ok) {
      expect(htmlResult.error).toContain('Não foi possível concluir');
    }
  });
});
