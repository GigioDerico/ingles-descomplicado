import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, verifySessionToken } from '@/lib/admin-auth';
import {
  runtimeSettingsSchema,
  saveRuntimeSettings,
} from '@/lib/runtime-settings';

/**
 * Updates persisted runtime settings and revalidates the public layout cache.
 */
export async function POST(req: Request): Promise<Response> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  if (!verifySessionToken(sessionToken)) {
    return NextResponse.json(
      { ok: false, error: 'Não autorizado.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Requisição inválida.' },
      { status: 400 }
    );
  }

  const parsed = runtimeSettingsSchema.partial().safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.') || '_form';
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }

    return NextResponse.json(
      { ok: false, error: 'Dados inválidos.', fieldErrors },
      { status: 400 }
    );
  }

  try {
    const settings = await saveRuntimeSettings(parsed.data);
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, settings }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[POST /api/admin/settings] Failed to save settings:', message);

    const safeReason = message.includes('not configured')
      ? 'Redis/Upstash não configurado nas variáveis da Vercel (UPSTASH_REDIS_REST_URL / KV_REST_API_URL). Verifique Storage e faça Redeploy.'
      : message.startsWith('Upstash ')
        ? `Falha ao comunicar com o Redis (${message}).`
        : 'Não foi possível salvar as configurações no servidor.';

    return NextResponse.json(
      {
        ok: false,
        error: safeReason,
      },
      { status: 500 }
    );
  }
}
