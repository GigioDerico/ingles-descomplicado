import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('@/lib/twenty-client', () => ({
  upsertTwentyLead: vi.fn(),
}));

import { POST } from '@/app/api/leads/route';
import { upsertTwentyLead } from '@/lib/twenty-client';

const mockedUpsert = vi.mocked(upsertTwentyLead);

function makeRequest(body: unknown): Request {
  return new Request('http://localhost:3000/api/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('POST /api/leads', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 { ok: true } silently without calling upsertTwentyLead when honeypot is filled', async () => {
    const res = await POST(
      makeRequest({
        formType: 'lista_espera',
        nome: 'Bot Spam',
        whatsapp: '11999998888',
        website: 'http://spam.com',
      })
    );

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true });
    expect(mockedUpsert).not.toHaveBeenCalled();
  });

  it('returns 400 { ok: false, error, fieldErrors } on invalid payload', async () => {
    const res = await POST(
      makeRequest({
        formType: 'desafio',
        nome: 'A',
        whatsapp: '123',
      })
    );

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(typeof json.error).toBe('string');
    expect(json.fieldErrors).toBeDefined();
    expect(json.fieldErrors.nome).toBeDefined();
    expect(json.fieldErrors.whatsapp).toBeDefined();
    expect(json.fieldErrors.nivel).toBeDefined();
    expect(json.fieldErrors.objetivo).toBeDefined();
    expect(mockedUpsert).not.toHaveBeenCalled();
  });

  it('returns 400 { ok: false, error, fieldErrors } on malformed JSON', async () => {
    const res = await POST(makeRequest('{invalid-json'));

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(typeof json.error).toBe('string');
    expect(json.fieldErrors).toEqual({});
    expect(mockedUpsert).not.toHaveBeenCalled();
  });

  it('delegates valid payload to upsertTwentyLead and returns 200 { ok: true, mode }', async () => {
    mockedUpsert.mockResolvedValueOnce({ id: 'p-1', action: 'created' });

    const res = await POST(
      makeRequest({
        formType: 'desafio',
        nome: 'Maria Souza',
        whatsapp: '(11) 99999-8888',
        email: 'maria@example.com',
        nivel: 'Nunca estudei',
        objetivo: 'Trabalho',
      })
    );

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true, mode: 'created' });
    expect(mockedUpsert).toHaveBeenCalledTimes(1);
    expect(mockedUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        formType: 'desafio',
        nome: 'Maria Souza',
        whatsapp: '11999998888',
        email: 'maria@example.com',
        nivel: 'Nunca estudei',
        objetivo: 'Trabalho',
      })
    );
  });

  it('returns 502 { ok: false, error } with friendly Portuguese message on upstream failure', async () => {
    mockedUpsert.mockRejectedValueOnce(new Error('Twenty API 500'));

    const res = await POST(
      makeRequest({
        formType: 'lista_espera',
        nome: 'Maria Souza',
        whatsapp: '11999998888',
      })
    );

    expect(res.status).toBe(502);
    await expect(res.json()).resolves.toEqual({
      ok: false,
      error:
        'Não foi possível concluir seu cadastro agora. Tente novamente ou fale com a gente no WhatsApp.',
    });
  });
});
