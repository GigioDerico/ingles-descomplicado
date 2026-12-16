import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { upsertTwentyLead } from '@/lib/twenty-client';

describe('upsertTwentyLead', () => {
  const envBackup = { ...process.env };

  beforeEach(() => {
    process.env = { ...envBackup, TWENTY_API_KEY: 'test-key' };
  });

  afterEach(() => {
    process.env = envBackup;
    vi.restoreAllMocks();
  });

  it('finds existing person stored with +55 via ilike tail search and PATCHes instead of POSTing', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { people: [{ id: 'p-123', phones: { primaryPhoneNumber: '+5511999998888' } }] },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { updatePerson: { id: 'p-123' } },
          }),
          { status: 200 }
        )
      );

    const res = await upsertTwentyLead(
      {
        formType: 'desafio',
        nome: 'Ana',
        whatsapp: '(11) 99999-8888',
        nivel: 'Nunca estudei',
        objetivo: 'Trabalho',
      },
      fetchMock as unknown as typeof fetch
    );

    expect(res).toEqual({ id: 'p-123', action: 'updated' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('phones.primaryPhoneNumber[ilike]:%11999998888');
    expect(fetchMock.mock.calls[1][1]?.method).toBe('PATCH');
    expect(fetchMock.mock.calls[1][0]).toContain('/rest/people/p-123');
  });

  it('falls back to email search when phone is absent and POSTs when no match exists', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { people: [] } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { people: [] } }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { createPerson: { id: 'p-new' } } }), { status: 201 })
      );

    const res = await upsertTwentyLead(
      {
        formType: 'desafio',
        nome: 'Ana',
        whatsapp: '11911112222',
        email: 'ana@ex.com',
        nivel: 'Básico',
        objetivo: 'Viagem',
      },
      fetchMock as unknown as typeof fetch
    );

    expect(res).toEqual({ id: 'p-new', action: 'created' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1][0]).toContain('emails.primaryEmail[eq]:ana%40ex.com');
    expect(fetchMock.mock.calls[2][1]?.method).toBe('POST');
    expect(fetchMock.mock.calls[2][0]).toContain('/rest/people');
  });

  it('throws on Twenty 5xx and returns dry-run in non-production without key', async () => {
    const failFetch = vi.fn().mockResolvedValue(new Response('Server error', { status: 500 }));
    await expect(
      upsertTwentyLead(
        {
          formType: 'lista_espera',
          nome: 'Ana',
          whatsapp: '11911112222',
        },
        failFetch as unknown as typeof fetch
      )
    ).rejects.toThrow();

    process.env.TWENTY_API_KEY = '';
    (process.env as Record<string, string | undefined>).NODE_ENV = 'development';
    const dry = await upsertTwentyLead({
      formType: 'lista_espera',
      nome: 'Ana',
      whatsapp: '11911112222',
    });
    expect(dry).toEqual({ id: null, action: 'dry-run' });
  });

  it('throws in NODE_ENV=production when TWENTY_API_KEY is missing (never dry-runs)', async () => {
    process.env.TWENTY_API_KEY = '';
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    const fetchMock = vi.fn();

    await expect(
      upsertTwentyLead(
        {
          formType: 'lista_espera',
          nome: 'Ana',
          whatsapp: '11911112222',
        },
        fetchMock as unknown as typeof fetch
      )
    ).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('creates /rest/notes and /rest/noteTargets when TWENTY_ATTACH_NOTE=true', async () => {
    process.env.TWENTY_ATTACH_NOTE = 'true';

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { people: [] } }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { createPerson: { id: 'p-note-1' } } }), { status: 201 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { createNote: { id: 'n-1' } } }), { status: 201 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { createNoteTarget: { id: 'nt-1' } } }), { status: 201 })
      );

    const res = await upsertTwentyLead(
      {
        formType: 'desafio',
        nome: 'Ana Silva',
        whatsapp: '11911112222',
        nivel: 'Nunca estudei',
        objetivo: 'Trabalho',
      },
      fetchMock as unknown as typeof fetch
    );

    expect(res).toEqual({ id: 'p-note-1', action: 'created' });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls[2][0]).toContain('/rest/notes');
    expect(fetchMock.mock.calls[2][1]?.method).toBe('POST');
    const noteBody = JSON.parse(String(fetchMock.mock.calls[2][1]?.body));
    expect(noteBody.bodyV2.markdown).toContain('Ana Silva');

    expect(fetchMock.mock.calls[3][0]).toContain('/rest/noteTargets');
    expect(fetchMock.mock.calls[3][1]?.method).toBe('POST');
    const targetBody = JSON.parse(String(fetchMock.mock.calls[3][1]?.body));
    expect(targetBody).toEqual({ noteId: 'n-1', personId: 'p-note-1' });
  });

  it('ignores non-matching phone tails (different DDD) and passes dynamic UTM/form env flags', async () => {
    process.env.TWENTY_ENABLE_UTM_FIELDS = 'true';
    process.env.TWENTY_ENABLE_FORM_FIELD = 'true';

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { people: [{ id: 'p-wrong-ddd', phones: { primaryPhoneNumber: '+5521999998888' } }] },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { createPerson: { id: 'p-created' } } }), { status: 201 })
      );

    const res = await upsertTwentyLead(
      {
        formType: 'lista_espera',
        nome: 'Carlos',
        whatsapp: '11999998888',
        utms: { source: 'meta', campaign: 'launch' },
      },
      fetchMock as unknown as typeof fetch
    );

    expect(res).toEqual({ id: 'p-created', action: 'created' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][1]?.method).toBe('POST');
    const body = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    expect(body.utmSource).toBe('meta');
    expect(body.utmCampaign).toBe('launch');
    expect(body.formulario).toBe('LISTA_ESPERA');
    expect(body.nivelDeIngles).toBe('NAO_SABE');
    expect(body.origem).toBe('ANUNCIO_META');
  });

  it('preserves existing nivelDeIngles and origem on PATCH when omitted from incoming lead', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { people: [{ id: 'p-existing', phones: { primaryPhoneNumber: '+5511999998888' } }] },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ data: { updatePerson: { id: 'p-existing' } } }),
          { status: 200 }
        )
      );

    const res = await upsertTwentyLead(
      {
        formType: 'lista_espera',
        nome: 'Ana',
        whatsapp: '11999998888',
      },
      fetchMock as unknown as typeof fetch
    );

    expect(res).toEqual({ id: 'p-existing', action: 'updated' });
    expect(fetchMock.mock.calls[1][1]?.method).toBe('PATCH');
    const patchBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    expect(patchBody.nivelDeIngles).toBeUndefined();
    expect(patchBody.origem).toBeUndefined();
    expect('nivelDeIngles' in patchBody).toBe(false);
    expect('origem' in patchBody).toBe(false);
  });
});
