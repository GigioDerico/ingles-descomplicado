import { normalizeBrPhone, type LeadInput } from '@/lib/lead-schema';

export interface WaitlistFieldValues {
  nome: string;
  whatsapp: string;
}

export interface ChallengeFieldValues extends WaitlistFieldValues {
  email: string;
  nivel: string;
  objetivo: string;
}

export interface ChallengeValidationResult {
  valid: boolean;
  missing: string[];
  invalidFields: Record<string, boolean>;
  errorMessage: string;
}

export type SubmitLeadResult =
  | { ok: true; mode?: string }
  | { ok: false; error: string };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_SUBMIT_ERROR =
  'Não foi possível concluir seu cadastro agora. Tente novamente ou fale com a gente no WhatsApp.';

/**
 * Formats a Brazilian phone number progressively as `(XX) XXXX-XXXX` or
 * `(XX) XXXXX-XXXX` while typing, stripping an optional leading `55` country code
 * when more than 11 digits are present.
 */
export function formatBrPhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length > 11 && digits.startsWith('55')) {
    digits = digits.slice(2);
  }
  digits = digits.slice(0, 11);

  if (digits.length === 0) {
    return '';
  }
  if (digits.length <= 2) {
    return `(${digits}`;
  }
  if (digits.length <= 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function validateContactFields(fields: WaitlistFieldValues) {
  const nomeValid = fields.nome.trim().length >= 2;
  const whatsappDigits = normalizeBrPhone(fields.whatsapp);
  const whatsappValid = /^\d{10,11}$/.test(whatsappDigits);

  const missing: string[] = [];
  if (!nomeValid) missing.push('seu nome');
  if (!whatsappValid) missing.push('um WhatsApp com DDD');

  return { nomeValid, whatsappValid, missing };
}

/**
 * Validates required fields of the waitlist signup form (`nome` and `whatsapp`)
 * and returns per-field invalid flags plus a user-friendly Portuguese message.
 */
export function validateWaitlistFields(
  fields: WaitlistFieldValues
): ChallengeValidationResult {
  const { nomeValid, whatsappValid, missing } = validateContactFields(fields);

  return {
    valid: missing.length === 0,
    missing,
    invalidFields: {
      nome: !nomeValid,
      whatsapp: !whatsappValid,
    },
    errorMessage:
      missing.length > 0 ? `Falta preencher: ${missing.join(', ')}.` : '',
  };
}

/**
 * Validates all fields of the 5-day challenge signup form and returns
 * per-field invalid flags plus a user-friendly Portuguese error message.
 */
export function validateChallengeFields(
  fields: ChallengeFieldValues
): ChallengeValidationResult {
  const { nomeValid, whatsappValid, missing } = validateContactFields(fields);
  const trimmedEmail = fields.email.trim();
  const emailValid = trimmedEmail.length === 0 || EMAIL_REGEX.test(trimmedEmail);
  const nivelValid = fields.nivel.trim().length > 0;
  const objetivoValid = fields.objetivo.trim().length > 0;

  if (!nivelValid) missing.push('o seu nível');
  if (!objetivoValid) missing.push('para que você precisa do inglês');

  const invalidFields: Record<string, boolean> = {
    nome: !nomeValid,
    whatsapp: !whatsappValid,
    email: !emailValid,
    nivel: !nivelValid,
    objetivo: !objetivoValid,
  };

  const messages: string[] = [];
  if (missing.length > 0) {
    messages.push(`Falta preencher: ${missing.join(', ')}.`);
  }
  if (!emailValid) {
    messages.push('Informe um e-mail válido.');
  }

  return {
    valid: missing.length === 0 && emailValid,
    missing,
    invalidFields,
    errorMessage: messages.join(' '),
  };
}

/**
 * Submits a validated lead payload to `/api/leads` and returns a structured
 * outcome without ever throwing or masking backend errors as success.
 */
export async function submitLead(
  payload: LeadInput,
  fetchImpl: typeof fetch = fetch
): Promise<SubmitLeadResult> {
  try {
    const response = await fetchImpl('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    let json: { ok?: boolean; mode?: string; error?: string } | null = null;
    try {
      json = (await response.json()) as {
        ok?: boolean;
        mode?: string;
        error?: string;
      };
    } catch {
      json = null;
    }

    if (response.ok && json?.ok) {
      return json.mode ? { ok: true, mode: json.mode } : { ok: true };
    }

    const error =
      typeof json?.error === 'string' && json.error.trim().length > 0
        ? json.error
        : DEFAULT_SUBMIT_ERROR;

    return { ok: false, error };
  } catch {
    return { ok: false, error: DEFAULT_SUBMIT_ERROR };
  }
}
