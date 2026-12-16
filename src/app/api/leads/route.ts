import { NextResponse } from 'next/server';
import { leadInputSchema } from '@/lib/lead-schema';
import { upsertTwentyLead } from '@/lib/twenty-client';

const UPSTREAM_ERROR_MESSAGE =
  'Não foi possível concluir seu cadastro agora. Tente novamente ou fale com a gente no WhatsApp.';

/**
 * Handles lead form submissions by checking the honeypot, validating fields
 * with Zod, and upserting the lead into Twenty CRM.
 */
export async function POST(req: Request): Promise<Response> {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Requisição inválida.', fieldErrors: {} },
      { status: 400 }
    );
  }

  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return NextResponse.json(
      { ok: false, error: 'Requisição inválida.', fieldErrors: {} },
      { status: 400 }
    );
  }

  const rawRecord = rawBody as Record<string, unknown>;
  if (typeof rawRecord.website === 'string' && rawRecord.website.trim().length > 0) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const parsed = leadInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const fieldKey = issue.path.join('.') || '_form';
      if (!fieldErrors[fieldKey]) {
        fieldErrors[fieldKey] = issue.message;
      }
    }

    return NextResponse.json(
      {
        ok: false,
        error: 'Verifique os campos destacados e tente novamente.',
        fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const result = await upsertTwentyLead(parsed.data);
    return NextResponse.json({ ok: true, mode: result.action }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[POST /api/leads] Twenty CRM upsert failed:', message);

    return NextResponse.json(
      { ok: false, error: UPSTREAM_ERROR_MESSAGE },
      { status: 502 }
    );
  }
}
