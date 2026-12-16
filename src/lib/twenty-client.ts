import { twentyConfig } from '@/config/twenty';
import { normalizeBrPhone, type LeadInput } from '@/lib/lead-schema';
import { buildLeadNoteMarkdown, mapLeadToTwentyPayload } from '@/lib/twenty-mapper';

export interface UpsertTwentyLeadResult {
  id: string | null;
  action: 'created' | 'updated' | 'dry-run';
}

interface TwentyPersonRecord {
  id?: unknown;
  phones?: {
    primaryPhoneNumber?: unknown;
  };
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function resolveEnvBoolean(envValue: string | undefined, fallback: boolean): boolean {
  return envValue !== undefined ? envValue === 'true' : fallback;
}

function resolveBaseUrl(): string {
  const configured = process.env.TWENTY_API_URL?.trim();
  return configured ? configured.replace(/\/+$/, '') : twentyConfig.baseUrl;
}

function extractPeopleList(json: unknown): TwentyPersonRecord[] {
  if (Array.isArray(json)) {
    return json as TwentyPersonRecord[];
  }
  if (!isRecord(json)) {
    return [];
  }
  const data = isRecord(json.data) ? json.data : undefined;
  const candidate = data?.people ?? json.people ?? json.data;
  return Array.isArray(candidate) ? (candidate as TwentyPersonRecord[]) : [];
}

function extractRecordId(json: unknown, keys: readonly string[]): string | null {
  if (!isRecord(json)) {
    return null;
  }
  const data = isRecord(json.data) ? json.data : undefined;
  const containers = data ? [data, json] : [json];

  for (const container of containers) {
    for (const key of keys) {
      const nested = container[key];
      if (isRecord(nested) && typeof nested.id === 'string' && nested.id.length > 0) {
        return nested.id;
      }
    }
    if (typeof container.id === 'string' && container.id.length > 0) {
      return container.id;
    }
  }
  return null;
}

function isPhoneTailMatch(person: TwentyPersonRecord, targetDigits: string): boolean {
  const rawPhone = person.phones?.primaryPhoneNumber;
  if (typeof rawPhone !== 'string') {
    return false;
  }
  const recordDigits = rawPhone.replace(/\D/g, '');
  if (recordDigits.length === 0) {
    return false;
  }
  return (
    recordDigits.endsWith(targetDigits) ||
    (recordDigits.length >= 8 && targetDigits.endsWith(recordDigits))
  );
}

async function twentyRequest(
  url: string,
  apiKey: string,
  init: RequestInit,
  fetchImpl: typeof fetch
): Promise<unknown> {
  const response = await fetchImpl(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(twentyConfig.requestTimeoutMs),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    const snippet = bodyText.slice(0, 200);
    throw new Error(`Twenty CRM request failed (${response.status}): ${snippet}`);
  }

  const text = await response.text();
  if (!text) {
    return {};
  }
  return JSON.parse(text) as unknown;
}

async function findExistingPersonId(
  lead: LeadInput,
  baseUrl: string,
  apiKey: string,
  fetchImpl: typeof fetch
): Promise<string | null> {
  const digits = normalizeBrPhone(lead.whatsapp);
  const phoneUrl = `${baseUrl}/rest/people?filter=phones.primaryPhoneNumber[ilike]:%${encodeURIComponent(digits)}&limit=5`;
  const phoneRes = await twentyRequest(phoneUrl, apiKey, { method: 'GET' }, fetchImpl);
  const phoneMatches = extractPeopleList(phoneRes);
  const matchedByPhone = phoneMatches.find(
    (person) => typeof person.id === 'string' && isPhoneTailMatch(person, digits)
  );
  if (matchedByPhone && typeof matchedByPhone.id === 'string') {
    return matchedByPhone.id;
  }

  const trimmedEmail = lead.email?.trim();
  if (!trimmedEmail) {
    return null;
  }

  const emailUrl = `${baseUrl}/rest/people?filter=emails.primaryEmail[eq]:${encodeURIComponent(trimmedEmail)}&limit=1`;
  const emailRes = await twentyRequest(emailUrl, apiKey, { method: 'GET' }, fetchImpl);
  const emailMatches = extractPeopleList(emailRes);
  const matchedByEmail = emailMatches.find((person) => typeof person.id === 'string');
  return matchedByEmail && typeof matchedByEmail.id === 'string' ? matchedByEmail.id : null;
}

async function attachLeadNote(
  lead: LeadInput,
  personId: string,
  baseUrl: string,
  apiKey: string,
  fetchImpl: typeof fetch
): Promise<void> {
  const formLabel = lead.formType === 'desafio' ? 'Desafio 5 Dias' : 'Lista de Espera';
  const notePayload = {
    title: `Lead ${formLabel} — ${lead.nome.trim()}`,
    [twentyConfig.noteBodyField]: {
      markdown: buildLeadNoteMarkdown(lead),
    },
  };

  const noteRes = await twentyRequest(
    `${baseUrl}/rest/notes`,
    apiKey,
    { method: 'POST', body: JSON.stringify(notePayload) },
    fetchImpl
  );
  const noteId = extractRecordId(noteRes, ['createNote', 'note']);
  if (!noteId) {
    return;
  }

  await twentyRequest(
    `${baseUrl}/rest/noteTargets`,
    apiKey,
    {
      method: 'POST',
      body: JSON.stringify({
        noteId,
        [twentyConfig.noteTargetPersonField]: personId,
      }),
    },
    fetchImpl
  );
}

/**
 * Upserts a validated lead into Twenty CRM using phone-first deduplication
 * with email fallback, and optionally attaches a structured markdown note.
 */
export async function upsertTwentyLead(
  lead: LeadInput,
  fetchImpl: typeof fetch = fetch
): Promise<UpsertTwentyLeadResult> {
  const apiKey = process.env.TWENTY_API_KEY?.trim() || '';
  const baseUrl = resolveBaseUrl();
  const attachNote = resolveEnvBoolean(process.env.TWENTY_ATTACH_NOTE, twentyConfig.attachNote);
  const includeUtmFields = resolveEnvBoolean(
    process.env.TWENTY_ENABLE_UTM_FIELDS,
    twentyConfig.enableUtmFields
  );
  const includeFormField = resolveEnvBoolean(
    process.env.TWENTY_ENABLE_FORM_FIELD,
    twentyConfig.enableFormField
  );

  if (!apiKey) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('TWENTY_API_KEY is missing in production environment.');
    }
    const dryRunPayload = mapLeadToTwentyPayload(lead, {
      includeUtmFields,
      includeFormField,
      forUpdate: false,
    });
    console.info(
      '[twenty-client] dry-run mode (TWENTY_API_KEY not configured)',
      dryRunPayload
    );
    return { id: null, action: 'dry-run' };
  }

  const existingId = await findExistingPersonId(lead, baseUrl, apiKey, fetchImpl);

  let personId: string | null;
  let action: 'created' | 'updated';

  if (existingId) {
    const updatePayload = mapLeadToTwentyPayload(lead, {
      includeUtmFields,
      includeFormField,
      forUpdate: true,
    });
    const updateRes = await twentyRequest(
      `${baseUrl}/rest/people/${encodeURIComponent(existingId)}`,
      apiKey,
      { method: 'PATCH', body: JSON.stringify(updatePayload) },
      fetchImpl
    );
    personId = extractRecordId(updateRes, ['updatePerson', 'person']) ?? existingId;
    action = 'updated';
  } else {
    const createPayload = mapLeadToTwentyPayload(lead, {
      includeUtmFields,
      includeFormField,
      forUpdate: false,
    });
    const createRes = await twentyRequest(
      `${baseUrl}/rest/people`,
      apiKey,
      { method: 'POST', body: JSON.stringify(createPayload) },
      fetchImpl
    );
    personId = extractRecordId(createRes, ['createPerson', 'person']);
    action = 'created';
  }

  if (attachNote && personId) {
    await attachLeadNote(lead, personId, baseUrl, apiKey, fetchImpl);
  }

  return { id: personId, action };
}
