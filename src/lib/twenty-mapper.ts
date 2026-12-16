import { twentyConfig } from '@/config/twenty';
import { normalizeBrPhone, type LeadInput, type UtmParams } from '@/lib/lead-schema';

export interface TwentyPersonName {
  firstName: string;
  lastName: string;
}

export interface TwentyPersonPhones {
  primaryPhoneNumber: string;
  primaryPhoneCallingCode: string;
  primaryPhoneCountryCode: string;
}

export interface TwentyPersonEmails {
  primaryEmail: string;
  additionalEmails: string[];
}

export interface TwentyPersonPayload {
  name: TwentyPersonName;
  phones: TwentyPersonPhones;
  emails?: TwentyPersonEmails;
  nivelDeIngles?: string;
  objetivo?: string[];
  origem?: string;
  campanha: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  formulario?: 'DESAFIO_5_DIAS' | 'LISTA_ESPERA';
}

export interface MapLeadOptions {
  includeUtmFields?: boolean;
  includeFormField?: boolean;
  forUpdate?: boolean;
}

const UTM_KEYS: ReadonlyArray<keyof UtmParams> = [
  'source',
  'medium',
  'campaign',
  'content',
  'term',
];

function splitFullName(rawName: string): TwentyPersonName {
  const trimmed = rawName.trim();
  const firstSpace = trimmed.search(/\s/);
  if (firstSpace === -1) {
    return { firstName: trimmed, lastName: '' };
  }
  return {
    firstName: trimmed.slice(0, firstSpace),
    lastName: trimmed.slice(firstSpace).trim(),
  };
}

function buildPhones(rawPhone: string): TwentyPersonPhones {
  const nationalDigits = normalizeBrPhone(rawPhone);
  const primaryPhoneNumber =
    twentyConfig.phoneFormat === 'e164'
      ? `${twentyConfig.phoneCallingCode}${nationalDigits}`
      : nationalDigits;

  return {
    primaryPhoneNumber,
    primaryPhoneCallingCode: twentyConfig.phoneCallingCode,
    primaryPhoneCountryCode: twentyConfig.phoneCountryCode,
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesOrigemKeyword(candidate: string, keyword: string): boolean {
  const escaped = escapeRegExp(keyword.toLowerCase());
  const pattern = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`);
  return pattern.test(candidate);
}

function resolveOrigem(utms?: UtmParams): string {
  const candidates = [utms?.source, utms?.medium]
    .map((value) => value?.trim().toLowerCase())
    .filter((value): value is string => Boolean(value));

  for (const candidate of candidates) {
    const matched = twentyConfig.origemKeywords.find((rule) =>
      rule.keywords.some((keyword) => matchesOrigemKeyword(candidate, keyword))
    );
    if (matched) {
      return matched.value;
    }
  }

  return twentyConfig.origemDefault;
}

function formatUtmPairs(utms?: UtmParams): string[] {
  if (!utms) {
    return [];
  }
  const pairs: string[] = [];
  for (const key of UTM_KEYS) {
    const value = utms[key]?.trim();
    if (value) {
      pairs.push(`utm_${key}=${value}`);
    }
  }
  return pairs;
}

function buildCampanhaSummary(formType: LeadInput['formType'], utms?: UtmParams): string {
  const tag = formType === 'desafio' ? '[desafio-5-dias]' : '[lista-espera]';
  const utmPairs = formatUtmPairs(utms);
  return utmPairs.length > 0 ? `${tag} | ${utmPairs.join(' | ')}` : tag;
}

/**
 * Maps a validated or raw lead input into the Twenty CRM `/rest/people` composite payload.
 */
export function mapLeadToTwentyPayload(
  lead: LeadInput,
  options?: MapLeadOptions
): TwentyPersonPayload {
  const includeUtmFields = options?.includeUtmFields ?? twentyConfig.enableUtmFields;
  const includeFormField = options?.includeFormField ?? twentyConfig.enableFormField;
  const forUpdate = options?.forUpdate ?? false;

  const trimmedEmail = lead.email?.trim();
  const trimmedNivel = lead.nivel?.trim();
  const trimmedObjetivo = lead.objetivo?.trim();
  const hasOrigemAttribution = Boolean(
    lead.utms?.source?.trim() || lead.utms?.medium?.trim()
  );

  const mappedNivel =
    (trimmedNivel ? twentyConfig.nivelMap[trimmedNivel] : undefined) ??
    twentyConfig.nivelDefault;
  const mappedObjetivo = trimmedObjetivo
    ? twentyConfig.objetivoMap[trimmedObjetivo]
    : undefined;

  const payload: TwentyPersonPayload = {
    name: splitFullName(lead.nome),
    phones: buildPhones(lead.whatsapp),
    campanha: buildCampanhaSummary(lead.formType, lead.utms),
  };

  if (!forUpdate || trimmedNivel) {
    payload.nivelDeIngles = mappedNivel;
  }

  if (!forUpdate || hasOrigemAttribution) {
    payload.origem = resolveOrigem(lead.utms);
  }

  if (trimmedEmail) {
    payload.emails = {
      primaryEmail: trimmedEmail,
      additionalEmails: [],
    };
  }

  if (mappedObjetivo) {
    payload.objetivo = [mappedObjetivo];
  }

  if (includeUtmFields && lead.utms) {
    if (lead.utms.source?.trim()) payload.utmSource = lead.utms.source.trim();
    if (lead.utms.medium?.trim()) payload.utmMedium = lead.utms.medium.trim();
    if (lead.utms.campaign?.trim()) payload.utmCampaign = lead.utms.campaign.trim();
    if (lead.utms.content?.trim()) payload.utmContent = lead.utms.content.trim();
    if (lead.utms.term?.trim()) payload.utmTerm = lead.utms.term.trim();
  }

  if (includeFormField) {
    payload.formulario =
      lead.formType === 'desafio' ? 'DESAFIO_5_DIAS' : 'LISTA_ESPERA';
  }

  return payload;
}

/**
 * Builds a structured Markdown note summarizing a lead submission for Twenty CRM notes.
 */
export function buildLeadNoteMarkdown(lead: LeadInput): string {
  const formLabel =
    lead.formType === 'desafio' ? 'Desafio 5 Dias' : 'Lista de Espera';
  const lines: string[] = [
    `## Lead captado — ${formLabel}`,
    '',
    `- **Nome:** ${lead.nome.trim()}`,
    `- **WhatsApp:** ${normalizeBrPhone(lead.whatsapp)}`,
  ];

  if (lead.email?.trim()) {
    lines.push(`- **E-mail:** ${lead.email.trim()}`);
  }
  if (lead.nivel?.trim()) {
    lines.push(`- **Nível de inglês:** ${lead.nivel.trim()}`);
  }
  if (lead.objetivo?.trim()) {
    lines.push(`- **Objetivo:** ${lead.objetivo.trim()}`);
  }

  const utmPairs = formatUtmPairs(lead.utms);
  if (utmPairs.length > 0) {
    lines.push(`- **UTMs:** ${utmPairs.join(', ')}`);
  }

  return lines.join('\n');
}
