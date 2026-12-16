import { z } from 'zod';

/**
 * Normalizes a Brazilian phone number to 10 or 11 digits by stripping
 * non-digits and removing an optional leading country code `55` when
 * the resulting digit string has 12 or 13 characters.
 */
export function normalizeBrPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    return digits.slice(2);
  }
  return digits;
}

const optionalNonEmptyString = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

export const utmParamsSchema = z.object({
  source: optionalNonEmptyString,
  medium: optionalNonEmptyString,
  campaign: optionalNonEmptyString,
  content: optionalNonEmptyString,
  term: optionalNonEmptyString,
});

export type UtmParams = z.infer<typeof utmParamsSchema>;

export const leadInputSchema = z
  .object({
    formType: z.enum(['desafio', 'lista_espera']),
    nome: z.string().trim().min(2, 'Informe seu nome completo.'),
    whatsapp: z
      .string()
      .trim()
      .transform((value) => normalizeBrPhone(value))
      .refine((digits) => /^\d{10,11}$/.test(digits), {
        message: 'Informe um WhatsApp válido com DDD (10 ou 11 dígitos).',
      }),
    email: optionalNonEmptyString.pipe(
      z.string().email('Informe um e-mail válido.').optional()
    ),
    nivel: optionalNonEmptyString,
    objetivo: optionalNonEmptyString,
    utms: utmParamsSchema.optional(),
    website: optionalNonEmptyString,
  })
  .superRefine((data, ctx) => {
    if (data.formType !== 'desafio') {
      return;
    }
    if (!data.nivel) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['nivel'],
        message: 'Selecione seu nível de inglês.',
      });
    }
    if (!data.objetivo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['objetivo'],
        message: 'Selecione seu objetivo.',
      });
    }
  });

export type LeadInput = z.infer<typeof leadInputSchema>;
