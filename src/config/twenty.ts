export type TwentyPhoneFormat = 'national' | 'e164';

export interface TwentyOrigemRule {
  keywords: readonly string[];
  value: string;
}

const DEFAULT_TWENTY_BASE_URL = 'https://ingles-descomplicado.crm.derico.dev';

function resolveBaseUrl(): string {
  const configured = process.env.TWENTY_API_URL?.trim();
  if (!configured) {
    return DEFAULT_TWENTY_BASE_URL;
  }
  return configured.replace(/\/+$/, '');
}

export const twentyConfig = {
  baseUrl: resolveBaseUrl(),
  phoneFormat: 'national' as TwentyPhoneFormat,
  phoneCallingCode: '+55',
  phoneCountryCode: 'BR',
  nivelMap: {
    'Nunca estudei': 'INICIANTE',
    'Básico: sei pouco ou travei no começo': 'BASICO',
    Básico: 'BASICO',
    'Intermediário: me viro, mas travo para falar': 'INTERMEDIARIO',
    Intermediário: 'INTERMEDIARIO',
    Avançado: 'AVANCADO',
  } as Record<string, string>,
  nivelDefault: 'NAO_SABE',
  objetivoMap: {
    Trabalho: 'TRABALHO_CARREIRA',
    Viagem: 'VIAGEM',
    'Certificação (TOEIC, TOEFL, IELTS)': 'PROVA_CERTIFICACAO',
    Outro: 'CONVERSACAO_LAZER',
  } as Record<string, string>,
  origemKeywords: [
    {
      keywords: ['meta', 'facebook', 'fb', 'fbads'],
      value: 'ANUNCIO_META',
    },
    {
      keywords: ['google', 'gads', 'adwords'],
      value: 'ANUNCIO_GOOGLE',
    },
    {
      keywords: ['instagram', 'ig'],
      value: 'INSTAGRAM_DIRETO',
    },
  ] as readonly TwentyOrigemRule[],
  origemDefault: 'SITE_LANDING_PAGE',
  noteBodyField: 'bodyV2',
  noteTargetPersonField: 'personId',
  requestTimeoutMs: 8000,
  enableUtmFields: process.env.TWENTY_ENABLE_UTM_FIELDS === 'true',
  enableFormField: process.env.TWENTY_ENABLE_FORM_FIELD === 'true',
  attachNote: process.env.TWENTY_ATTACH_NOTE === 'true',
} as const;
