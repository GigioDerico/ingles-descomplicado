# Funil de Lançamento Inglês Descomplicado Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the 7-page launch funnel for **Inglês Descomplicado (Prof. Luigi)** in Next.js App Router + TypeScript, ready for Vercel deploy, integrated server-side with **Twenty CRM** (`https://ingles-descomplicado.crm.derico.dev`) and operable live via a password-protected `/admin` panel backed by Upstash Redis REST.

**Architecture:** Server-rendered Next.js App Router pages read static copy/pendencies from `src/config/launch.ts` merged with live `RuntimeSettings` (Upstash Redis REST in production, `.data/runtime-settings.json` in dev, safe fallback to `launch.ts` defaults). Lead forms submit to `POST /api/leads` (Zod validation + phone-first deduplication on `/rest/people`), and `/admin` writes settings via HMAC-SHA256 cookie auth + `revalidatePath('/', 'layout')`.

**Tech Stack:** Next.js 15 (App Router, `next/font/google`, `next/image`), React 19, TypeScript, Zod, Vitest + `@testing-library/react` (optional) / Node test runner via Vitest, CSS Tokens + CSS Modules, Twenty CRM REST API, Upstash Redis REST API.

**Spec:** [docs/superpowers/specs/2026-12-15-ingles-descomplicado-design.md](file:///c:/Users/giorg/Projetos/ingles-descomplicado/docs/superpowers/specs/2026-12-15-ingles-descomplicado-design.md)

## Global Constraints

- Exact visual palette (`--navy: #0B1B3F`, `--red: #D72638`, `--red2: #8E1424`, `--blue: #1F4FD8`, `--yel: #FFC83D`, `--grn: #1FA971`, `--paper: #F6F3EC`, `--gray: #5B6784`) and Google Fonts (`Anton` 400, `Figtree` 400–800, `Caveat` 600–700).
- `TWENTY_API_KEY`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` are strictly server-only (never `NEXT_PUBLIC_*`, never sent to client components).
- Never render draft `.switch` (unless `showReviewBar === true`), `.pend`, or `.todo` elements in production HTML; unconfirmed nullable fields (`string | null`) in `launchConfig` are omitted cleanly from the DOM.
- Twenty CRM `phones` uses `phoneFormat: 'national'` by default (`primaryPhoneNumber: "11999999999"`, `primaryPhoneCallingCode: "+55"`, `primaryPhoneCountryCode: "BR"`), with phone-first deduplication and `PATCH` vs `POST`.
- Meta Pixel and GA4 load only after `localStorage['id_cookie_consent'] === 'accepted'`; `fireMetaPurchaseOnWelcome` defaults to `false`; `/boas-vindas` GA4 `purchase` has a `sessionStorage` reload guard.
- `/admin` sets `robots: { index: false, follow: false }`, enforces `ADMIN_PASSWORD` via `timingSafeEqual` and HMAC-SHA256 `HttpOnly` cookie, and triggers `revalidatePath('/', 'layout')` on save.
- Accessibility: `prefers-reduced-motion`, `focus-visible` `3px solid #FFC83D`, `aria-invalid`, `role="alert"`, min-height `44px` interactive targets.

## Review Focus

- **Masked / formatted BR WhatsApp numbers & cross-format dedup:** Inputs like `"(11) 99999-9999"`, `"+55 11 99999-9999"`, or 10-digit landlines `"(11) 3333-4444"` must normalize cleanly to 10–11 national digits, reject 9 or 12+ digits, and match existing Twenty records whether stored with or without `+55` (pinned in Task 2 & Task 3 tests).
- **Twenty CRM outage, 5xx, 8s timeout, or missing prod key:** `POST /api/leads` must return `502` with a friendly message and never silently succeed or redirect to `/obrigado` in production; local dev without `TWENTY_API_KEY` returns `200 { ok: true, mode: 'dry-run' }` (pinned in Task 3 & Task 6 tests).
- **Unauthenticated / forged `/admin` requests & unset `ADMIN_PASSWORD`:** `POST /api/admin/login` with wrong password or unset env must fail closed with `401`/`503`; `POST /api/admin/settings` without a valid HMAC cookie must return `401` (pinned in Task 4 tests).
- **Reloading `/boas-vindas` or missing cookie consent:** `trackWelcomePurchase` must fire GA4 `purchase` at most once per `transaction_id`/session, never fire Meta `Purchase` when `fireMetaPurchaseOnWelcome` is `false`, and emit nothing when consent is not `'accepted'` (pinned in Task 5 tests).
- **Upstash Redis failure or missing credentials:** `getRuntimeSettings()` must catch network/HTTP/parse errors from Upstash and seamlessly fall back to `launchConfig` defaults so public pages never return 500 (pinned in Task 4 tests).

---

### Task 1: Project Scaffold, Design Tokens & Core Config

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `vitest.config.ts`
- Create: `.env.example`
- Create: `.gitignore`
- Create: `src/config/launch.ts`
- Create: `src/config/twenty.ts`
- Create: `src/app/globals.css`
- Create: `src/app/layout.tsx`
- Create: `tests/config.test.ts`

**Interfaces:**
- Produces `launchConfig` and types `LaunchPhase` (`'desafio' | 'matricula' | 'encerrado'`), `RuntimeSettings`, `Testimonial`, `FaqItem`, `LevelCard` in `src/config/launch.ts`.
- Produces `twentyConfig` and `TwentyPhoneFormat` (`'national' | 'e164'`) in `src/config/twenty.ts`.

- [ ] **Step 1: Initialize Git & package configuration**

Initialize git if `.git` does not exist (`git init`), create `package.json` with Next.js (`next`, `react`, `react-dom`), `zod`, and devDependencies (`typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `vitest`, `eslint`, `eslint-config-next`), plus `tsconfig.json`, `next.config.ts`, `vitest.config.ts` (alias `@` -> `./src`), `.gitignore` (ignore `node_modules`, `.next`, `.env*` except `.env.example`, `.data`), and `.env.example` with all variables from Spec Section 8.

- [ ] **Step 2: Install dependencies**

Run: `npm install`
Expected: `node_modules` installed and `package-lock.json` generated with exit code 0.

- [ ] **Step 3: Write failing config test**

Create `tests/config.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { launchConfig, getDefaultRuntimeSettings } from '@/config/launch';
import { twentyConfig } from '@/config/twenty';

describe('core config defaults', () => {
  it('hides challenge price and disables Meta Purchase on welcome by default', () => {
    expect(launchConfig.flags.showPriceOnChallenge).toBe(false);
    expect(launchConfig.analytics.fireMetaPurchaseOnWelcome).toBe(false);
    expect(getDefaultRuntimeSettings().launchPhase).toBe('desafio');
  });

  it('uses national phone format and expected Twenty defaults', () => {
    expect(twentyConfig.phoneFormat).toBe('national');
    expect(twentyConfig.baseUrl).toBe('https://ingles-descomplicado.crm.derico.dev');
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npx vitest run tests/config.test.ts`
Expected: FAIL because `@/config/launch` and `@/config/twenty` do not exist yet.

- [ ] **Step 5: Implement `src/config/launch.ts` and `src/config/twenty.ts`**

- `src/config/launch.ts`: port all confirmed copy, dates, 5 challenge days, 4 levels (with `Básico` having `badge: 'Turma aberta agora'` and `highlighted: true`, NOT `Intermediário`), confirmed FAQ answers, and nullable (`string | null`) unconfirmed fields (`recordingPolicy`, `classSchedule`, `livePlatform`, `installmentText`, `bonuses`, `guarantee`, `certificate`, `timelineResults`, `filledSeats`, `legal.controllerName`, `legal.documentId`, `legal.contactEmail`, `legal.updatedAt`, `legal.servicesList`, `legal.retentionPeriod`, media URLs). Export `getDefaultRuntimeSettings(): RuntimeSettings` reading `NEXT_PUBLIC_LAUNCH_PHASE` and `NEXT_PUBLIC_SHOW_REVIEW_BAR`.
- `src/config/twenty.ts`: export `twentyConfig` with `baseUrl`, `phoneFormat: 'national'`, `nivelMap`, `objetivoMap`, `origemKeywords`, `noteBodyField: 'bodyV2'`, `noteTargetPersonField: 'personId'`, and env flags (`enableUtmFields`, `enableFormField`, `attachNote`).

- [ ] **Step 6: Create `src/app/globals.css` and `src/app/layout.tsx`**

- `src/app/globals.css`: port the full CSS design tokens (`--navy`, `--red`, `--red2`, `--blue`, `--yel`, `--grn`, `--paper`, `--gray`), typography rules using CSS variables `--font-anton`, `--font-figtree`, `--font-caveat`, and all prototype classes (`.wrap`, `.band`, `.mark`, `.hand`, `.pill`, `.btn`, `.wa`, `.card`, `.grid`, `.hero`, `.photo`, `.ticket`, `.fix`, `.days`, `.day`, `.steps`, `.prof`, `.method`, `.quote`, `.offer`, `.box`, `.cal`, `.form-band`, `form`, `.done`, `.faq`, `.final`, `footer`, `.video`, `.check`, `.prog`, `.levels`, `.price`, `.legaltext`, `.linkbio`, `.avatar`, `.switch`) plus `prefers-reduced-motion` and `:focus-visible`. Omit `.pend` and `.todo`.
- `src/app/layout.tsx`: load `Anton` (weight `'400'`), `Figtree` (weights `['400','500','600','700','800']`), and `Caveat` (weights `['600','700']`) via `next/font/google`, attach CSS variables to `<html>`, set base Portuguese metadata (`lang="pt-BR"`), and compose `globals.css`.

- [ ] **Step 7: Run tests and TypeScript check**

Run: `npx vitest run tests/config.test.ts` and `npx tsc --noEmit`
Expected: 2 tests PASS, TypeScript check exits 0.

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json tsconfig.json next.config.ts vitest.config.ts .env.example .gitignore src/config/launch.ts src/config/twenty.ts src/app/globals.css src/app/layout.tsx tests/config.test.ts
git commit -m "chore: scaffold Next.js app, design tokens, and core configs"
```

---

### Task 2: Lead Validation Schema & Twenty CRM Mapper

**Files:**
- Create: `src/lib/lead-schema.ts`
- Create: `src/lib/twenty-mapper.ts`
- Create: `tests/lead-schema.test.ts`
- Create: `tests/twenty-mapper.test.ts`

**Interfaces:**
- Consumes `twentyConfig` from `src/config/twenty.ts`.
- Produces `leadInputSchema`, `normalizeBrPhone(raw: string): string`, `LeadInput` in `src/lib/lead-schema.ts`.
- Produces `mapLeadToTwentyPayload(lead: LeadInput, options?: { includeUtmFields?: boolean; includeFormField?: boolean }): TwentyPersonPayload` and `buildLeadNoteMarkdown(lead: LeadInput): string` in `src/lib/twenty-mapper.ts`.

- [ ] **Step 1: Write failing tests for lead validation and BR phone normalization**

Create `tests/lead-schema.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { leadInputSchema, normalizeBrPhone } from '@/lib/lead-schema';

describe('normalizeBrPhone & leadInputSchema', () => {
  it('strips formatting and optional +55 country prefix to 10-11 digits', () => {
    expect(normalizeBrPhone('(11) 99999-9999')).toBe('11999999999');
    expect(normalizeBrPhone('+55 11 99999-9999')).toBe('11999999999');
    expect(normalizeBrPhone('551133334444')).toBe('1133334444');
  });

  it('rejects 9-digit or 12-digit invalid numbers and missing challenge fields', () => {
    const badPhone = leadInputSchema.safeParse({
      formType: 'desafio',
      nome: 'Ana Silva',
      whatsapp: '119999999',
      nivel: 'Nunca estudei',
      objetivo: 'Trabalho',
    });
    expect(badPhone.success).toBe(false);

    const missingNivel = leadInputSchema.safeParse({
      formType: 'desafio',
      nome: 'Ana Silva',
      whatsapp: '11999999999',
      objetivo: 'Trabalho',
    });
    expect(missingNivel.success).toBe(false);
  });

  it('allows optional email, nivel, and objetivo on lista_espera', () => {
    const waitlist = leadInputSchema.safeParse({
      formType: 'lista_espera',
      nome: 'Carlos',
      whatsapp: '(21) 98888-7777',
      email: '',
    });
    expect(waitlist.success).toBe(true);
  });
});
```

- [ ] **Step 2: Write failing tests for Twenty CRM payload mapper**

Create `tests/twenty-mapper.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { mapLeadToTwentyPayload } from '@/lib/twenty-mapper';

describe('mapLeadToTwentyPayload', () => {
  it('maps desafio lead to national phones, select enums, and campanha summary', () => {
    const payload = mapLeadToTwentyPayload({
      formType: 'desafio',
      nome: 'Maria Clara Souza',
      whatsapp: '(11) 99999-8888',
      email: 'maria@example.com',
      nivel: 'Intermediário: me viro, mas travo para falar',
      objetivo: 'Trabalho',
      utms: { source: 'instagram', medium: 'bio', campaign: 'jan2027' },
    });

    expect(payload.name).toEqual({ firstName: 'Maria', lastName: 'Clara Souza' });
    expect(payload.phones).toEqual({
      primaryPhoneNumber: '11999998888',
      primaryPhoneCallingCode: '+55',
      primaryPhoneCountryCode: 'BR',
    });
    expect(payload.emails).toEqual({ primaryEmail: 'maria@example.com', additionalEmails: [] });
    expect(payload.nivelDeIngles).toBe('INTERMEDIARIO');
    expect(payload.objetivo).toEqual(['TRABALHO_CARREIRA']);
    expect(payload.origem).toBe('INSTAGRAM_DIRETO');
    expect(payload.campanha).toContain('[desafio-5-dias]');
    expect(payload.campanha).toContain('utm_source=instagram');
  });

  it('handles single-word name, missing email/objetivo on lista_espera, and meta source', () => {
    const payload = mapLeadToTwentyPayload(
      {
        formType: 'lista_espera',
        nome: 'Pedro',
        whatsapp: '1133334444',
        utms: { source: 'fbads' },
      },
      { includeUtmFields: true, includeFormField: true }
    );

    expect(payload.name).toEqual({ firstName: 'Pedro', lastName: '' });
    expect(payload.emails).toBeUndefined();
    expect(payload.objetivo).toBeUndefined();
    expect(payload.nivelDeIngles).toBe('NAO_SABE');
    expect(payload.origem).toBe('ANUNCIO_META');
    expect(payload.utmSource).toBe('fbads');
    expect(payload.formulario).toBe('LISTA_ESPERA');
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run tests/lead-schema.test.ts tests/twenty-mapper.test.ts`
Expected: FAIL with missing module errors.

- [ ] **Step 4: Implement `src/lib/lead-schema.ts` and `src/lib/twenty-mapper.ts`**

- `src/lib/lead-schema.ts`: `normalizeBrPhone` strips non-digits and removes leading `55` when length is 12 or 13; `leadInputSchema` validates `formType`, `nome` (trimmed, min 2), `whatsapp` (10–11 normalized digits), `email` (empty string normalized to `undefined`, otherwise valid email), optional `nivel`/`objetivo` required via `.superRefine` when `formType === 'desafio'`, optional `utms`, and optional `website` honeypot.
- `src/lib/twenty-mapper.ts`: splits `nome` on first whitespace, formats `phones` according to `twentyConfig.phoneFormat` (`national` vs `e164`), maps `nivelDeIngles`, `objetivo`, `origem`, builds `campanha` string (`[desafio-5-dias]` or `[lista-espera]` + UTMs), conditionally includes `utmSource`/`utmMedium`/`utmCampaign` and `formulario`, and implements `buildLeadNoteMarkdown(lead)`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run tests/lead-schema.test.ts tests/twenty-mapper.test.ts`
Expected: PASS (all 5 tests).

- [ ] **Step 6: Commit**

```bash
git add src/lib/lead-schema.ts src/lib/twenty-mapper.ts tests/lead-schema.test.ts tests/twenty-mapper.test.ts
git commit -m "feat: add Zod lead validation schema and Twenty CRM payload mapper"
```

---

### Task 3: Twenty CRM REST Client & `POST /api/leads` Route Handler

**Files:**
- Create: `src/lib/twenty-client.ts`
- Create: `src/app/api/leads/route.ts`
- Create: `tests/twenty-client.test.ts`
- Create: `tests/api-leads.test.ts`

**Interfaces:**
- Consumes `leadInputSchema`, `normalizeBrPhone` from `src/lib/lead-schema.ts`, `mapLeadToTwentyPayload`, `buildLeadNoteMarkdown` from `src/lib/twenty-mapper.ts`, and `twentyConfig` from `src/config/twenty.ts`.
- Produces `upsertTwentyLead(lead: LeadInput, fetchImpl?: typeof fetch): Promise<{ id: string | null; action: 'created' | 'updated' | 'dry-run' }>` in `src/lib/twenty-client.ts` and `POST(req: Request)` in `src/app/api/leads/route.ts`.

- [ ] **Step 1: Write failing tests for Twenty REST client deduplication & resilience**

Create `tests/twenty-client.test.ts`:
```ts
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { upsertTwentyLead } from '@/lib/twenty-client';

describe('upsertTwentyLead', () => {
  const envBackup = { ...process.env };
  beforeEach(() => { process.env = { ...envBackup, TWENTY_API_KEY: 'test-key' }; });
  afterEach(() => { process.env = envBackup; vi.restoreAllMocks(); });

  it('finds existing person stored with +55 via ilike tail search and PATCHes instead of POSTing', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        data: { people: [{ id: 'p-123', phones: { primaryPhoneNumber: '+5511999998888' } }] }
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        data: { updatePerson: { id: 'p-123' } }
      }), { status: 200 }));

    const res = await upsertTwentyLead({
      formType: 'desafio', nome: 'Ana', whatsapp: '(11) 99999-8888', nivel: 'Nunca estudei', objetivo: 'Trabalho'
    }, fetchMock as unknown as typeof fetch);

    expect(res).toEqual({ id: 'p-123', action: 'updated' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('phones.primaryPhoneNumber[ilike]:%11999998888');
    expect(fetchMock.mock.calls[1][1]?.method).toBe('PATCH');
  });

  it('falls back to email search when phone is absent and POSTs when no match exists', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { people: [] } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { people: [] } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { createPerson: { id: 'p-new' } } }), { status: 201 }));

    const res = await upsertTwentyLead({
      formType: 'desafio', nome: 'Ana', whatsapp: '11911112222', email: 'ana@ex.com', nivel: 'Básico', objetivo: 'Viagem'
    }, fetchMock as unknown as typeof fetch);

    expect(res).toEqual({ id: 'p-new', action: 'created' });
    expect(fetchMock.mock.calls[1][0]).toContain('emails.primaryEmail[eq]:ana%40ex.com');
    expect(fetchMock.mock.calls[2][1]?.method).toBe('POST');
  });

  it('throws on Twenty 5xx and returns dry-run in non-production without key', async () => {
    const failFetch = vi.fn().mockResolvedValue(new Response('Server error', { status: 500 }));
    await expect(upsertTwentyLead({
      formType: 'lista_espera', nome: 'Ana', whatsapp: '11911112222'
    }, failFetch as unknown as typeof fetch)).rejects.toThrow();

    process.env.TWENTY_API_KEY = '';
    process.env.NODE_ENV = 'development';
    const dry = await upsertTwentyLead({ formType: 'lista_espera', nome: 'Ana', whatsapp: '11911112222' });
    expect(dry.action).toBe('dry-run');
  });
});
```

- [ ] **Step 2: Write failing tests for `POST /api/leads` route**

Create `tests/api-leads.test.ts` testing:
1. Honeypot (`website: 'http://spam.com'`) returns `200 { ok: true }` without calling `upsertTwentyLead`.
2. Invalid payload returns `400 { ok: false, fieldErrors }`.
3. Valid payload delegates to `upsertTwentyLead` and returns `200 { ok: true, mode }`.
4. Upstream failure returns `502 { ok: false, error }` with user-friendly Portuguese message.

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run tests/twenty-client.test.ts tests/api-leads.test.ts`
Expected: FAIL because modules do not exist.

- [ ] **Step 4: Implement `src/lib/twenty-client.ts` and `src/app/api/leads/route.ts`**

- `src/lib/twenty-client.ts`:
  - Uses `AbortSignal.timeout(8000)` on all `fetch` calls.
  - Phone search uses `?filter=phones.primaryPhoneNumber[ilike]:%${digits}&limit=5` and confirms exact tail match on stripped digits (`recordDigits.endsWith(digits)` or `digits.endsWith(recordDigits)`), avoiding false positives from `ilike` substrings.
  - Parses envelopes defensively (`json?.data?.people ?? json?.people ?? json?.data ?? json`).
  - When `twentyConfig.attachNote` is `true`, creates `POST /rest/notes` (`{ title, [twentyConfig.noteBodyField]: { markdown } }`) and links `POST /rest/noteTargets` (`{ noteId, [twentyConfig.noteTargetPersonField]: personId }`).
- `src/app/api/leads/route.ts`: validates JSON body with `leadInputSchema`, returns `200 { ok: true }` on non-empty honeypot, calls `upsertTwentyLead`, catches errors and returns `502` with friendly Portuguese message.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run tests/twenty-client.test.ts tests/api-leads.test.ts`
Expected: PASS (all tests in both suites).

- [ ] **Step 6: Commit**

```bash
git add src/lib/twenty-client.ts src/app/api/leads/route.ts tests/twenty-client.test.ts tests/api-leads.test.ts
git commit -m "feat: implement Twenty CRM REST client and /api/leads endpoint"
```

---

### Task 4: Runtime Settings Store, Admin Auth & `/admin` Operational Panel

**Files:**
- Create: `src/lib/runtime-settings.ts`
- Create: `src/lib/admin-auth.ts`
- Create: `src/app/api/admin/login/route.ts`
- Create: `src/app/api/admin/logout/route.ts`
- Create: `src/app/api/admin/settings/route.ts`
- Create: `src/components/AdminPanel.tsx`
- Create: `src/components/AdminPanel.module.css`
- Create: `src/app/admin/page.tsx`
- Create: `tests/runtime-settings.test.ts`
- Create: `tests/admin-auth.test.ts`

**Interfaces:**
- Consumes `RuntimeSettings`, `getDefaultRuntimeSettings` from `src/config/launch.ts`.
- Produces `getRuntimeSettings(): Promise<RuntimeSettings>`, `saveRuntimeSettings(patch: Partial<RuntimeSettings>): Promise<RuntimeSettings>`, `runtimeSettingsSchema` in `src/lib/runtime-settings.ts`.
- Produces `verifyAdminPassword(candidate: string): boolean`, `createSessionToken(): string`, `verifySessionToken(token: string | undefined): boolean`, `ADMIN_COOKIE_NAME` in `src/lib/admin-auth.ts`.

- [ ] **Step 1: Write failing tests for runtime settings & admin auth**

- Create `tests/runtime-settings.test.ts`: test merging partial Redis JSON over `getDefaultRuntimeSettings()`, Upstash REST write payload (`SET` key + JSON string), and graceful fallback to defaults when Upstash returns 500 or throws a network error.
- Create `tests/admin-auth.test.ts`: test `verifyAdminPassword` fails closed when `ADMIN_PASSWORD` is unset/empty, rejects wrong passwords, accepts exact password via `timingSafeEqual`; test `createSessionToken` + `verifySessionToken` rejects tampered/expired tokens.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/runtime-settings.test.ts tests/admin-auth.test.ts`
Expected: FAIL with missing module errors.

- [ ] **Step 3: Implement `src/lib/runtime-settings.ts` and `src/lib/admin-auth.ts`**

- `src/lib/runtime-settings.ts`:
  - `runtimeSettingsSchema` (Zod) validating `launchPhase`, `showPriceOnChallenge`, `allowCheckoutDuringChallenge`, `redirectEnrollmentWhenClosed`, `filledSeats` (`number | null`), `totalSeats` (`number >= 1`), `challengeWhatsappGroup`, `cohortWhatsappGroup`, `supportWhatsapp`, `kiwifyCheckoutUrl`, `showReviewBar`.
  - When `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` are set, read via `GET ${url}/get/${encodeURIComponent(KEY)}` and write via `POST ${url}/set/${encodeURIComponent(KEY)}` with `Authorization: Bearer ${token}`; parse Upstash `{ result: string | null }`.
  - In non-production without Upstash, read/write `.data/runtime-settings.json`.
  - Wrap `getRuntimeSettings()` in `try/catch` so any error logs and falls back to `getDefaultRuntimeSettings()`.
- `src/lib/admin-auth.ts`: uses Node `crypto.scryptSync`/`timingSafeEqual` for password check and `crypto.createHmac('sha256', secret)` for cookie token (`exp.sig`, 7-day TTL; `ADMIN_SESSION_SECRET` falls back to HMAC-derived key from `ADMIN_PASSWORD` only if `ADMIN_SESSION_SECRET` is omitted, and fails closed if `ADMIN_PASSWORD` is unset).

- [ ] **Step 4: Implement Admin API routes & `/admin` page**

- `POST /api/admin/login`: validates password, sets `HttpOnly`, `SameSite=Lax`, `Secure` (in prod) cookie. Returns `401` on invalid password, `503` if `ADMIN_PASSWORD` is not configured.
- `POST /api/admin/logout`: clears session cookie.
- `POST /api/admin/settings`: verifies session cookie (`401` if invalid), validates body with `runtimeSettingsSchema`, calls `saveRuntimeSettings`, runs `revalidatePath('/', 'layout')`, returns `200 { ok: true, settings }`.
- `src/app/admin/page.tsx`: `export const dynamic = 'force-dynamic'`, `metadata.robots = { index: false, follow: false }`, checks cookie server-side and renders `AdminPanel` (login form when unauthenticated; settings form matching site palette with instant save + logout button when authenticated).

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run tests/runtime-settings.test.ts tests/admin-auth.test.ts`
Expected: PASS (all tests).

- [ ] **Step 6: Commit**

```bash
git add src/lib/runtime-settings.ts src/lib/admin-auth.ts src/app/api/admin/ src/components/AdminPanel.tsx src/components/AdminPanel.module.css src/app/admin/page.tsx tests/runtime-settings.test.ts tests/admin-auth.test.ts
git commit -m "feat: add Upstash runtime settings store and password-protected /admin panel"
```

---

### Task 5: Analytics, UTM Capture, Cookie Banner & Shared UI Components

**Files:**
- Create: `src/lib/analytics.ts`
- Create: `src/components/UtmCapture.tsx`
- Create: `src/components/CookieBanner.tsx`
- Create: `src/components/AnalyticsProvider.tsx`
- Create: `src/components/Header.tsx`
- Create: `src/components/Footer.tsx`
- Create: `src/components/ReviewBar.tsx`
- Create: `src/components/FaqAccordion.tsx`
- Create: `src/components/VideoFrame.tsx`
- Create: `src/components/PhotoFrame.tsx`
- Create: `src/components/TestimonialsGrid.tsx`
- Modify: `src/app/layout.tsx`
- Create: `tests/analytics.test.ts`

**Interfaces:**
- Consumes `launchConfig` from `src/config/launch.ts` and `getRuntimeSettings` from `src/lib/runtime-settings.ts`.
- Produces `hasAnalyticsConsent(): boolean`, `trackEvent(name: string, params?: Record<string, unknown>): void`, `trackWelcomePurchase(searchParams: URLSearchParams, defaultValue: number): void`, `readStoredUtms(): UtmParams` in `src/lib/analytics.ts`.
- Produces reusable UI components used by Tasks 6, 7, and 8.

- [ ] **Step 1: Write failing tests for analytics consent & `Purchase` reload guard**

Create `tests/analytics.test.ts` (using `@vitest-environment jsdom` or explicit `window`/`localStorage`/`sessionStorage` mocks) verifying:
1. `trackEvent` does NOT call `fbq` or `gtag` when `id_cookie_consent` is missing or `'rejected'`.
2. `trackEvent` calls both `fbq` and `gtag` when `id_cookie_consent === 'accepted'`.
3. `trackWelcomePurchase` fires GA4 `purchase` with `transaction_id` & `value` from query params, does NOT fire Meta `Purchase` when `fireMetaPurchaseOnWelcome === false`, and does NOT fire a second time on reload for the same `transaction_id` / session key.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/analytics.test.ts`
Expected: FAIL because `src/lib/analytics.ts` does not exist.

- [ ] **Step 3: Implement `src/lib/analytics.ts` and client tracking components**

- `src/lib/analytics.ts`: `CONSENT_KEY = 'id_cookie_consent'`, `UTMS_KEY = 'id_utms'`, `PURCHASE_GUARD_PREFIX = 'id_purchase_tracked:'`. Exports `hasAnalyticsConsent`, `setAnalyticsConsent`, `readStoredUtms`, `persistUtmsFromSearch`, `trackEvent`, `trackWelcomePurchase`.
- `UtmCapture.tsx`: reads `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` on mount and persists non-empty values to `sessionStorage`.
- `CookieBanner.tsx`: renders fixed accessible banner until user picks `"Aceitar"` or `"Recusar cookies de medição"`, dispatching a custom `id-consent-change` window event.
- `AnalyticsProvider.tsx`: injects Meta Pixel / GA4 `<Script>` tags only when `consent === 'accepted'` and the respective `NEXT_PUBLIC_*` ID is non-empty.

- [ ] **Step 4: Implement shared UI components & wire root layout**

- `Header.tsx`: navy sticky header with logo (`Inglês <span>Descomplicado</span>`) and optional right CTA button (`ctaLabel`, `ctaHref`).
- `Footer.tsx`: navy footer with `© 2027 Inglês Descomplicado · ${teacherName}` and link to `/privacidade` (or `/` on `/privacidade`).
- `ReviewBar.tsx`: yellow sticky bar rendered only when `showReviewBar === true`, linking the 7 routes (`/` .. `/privacidade`) with `aria-current="page"`.
- `FaqAccordion.tsx`: `<details>/<summary>` list omitting any item where `answer === null`.
- `VideoFrame.tsx` & `PhotoFrame.tsx`: render `<iframe>`/`<video>` or `next/image` when URL is provided, otherwise clean styled striped visual frame without `.pend` text.
- `TestimonialsGrid.tsx`: renders `Testimonial[]` cards (stars + quote + author/role).
- Update `src/app/layout.tsx` to read `getRuntimeSettings()` (async Server Component) and include `ReviewBar` (when enabled), `UtmCapture`, `AnalyticsProvider`, and `CookieBanner`.

- [ ] **Step 5: Run tests and TypeScript check**

Run: `npx vitest run tests/analytics.test.ts` and `npx tsc --noEmit`
Expected: PASS and exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/lib/analytics.ts src/components/UtmCapture.tsx src/components/CookieBanner.tsx src/components/AnalyticsProvider.tsx src/components/Header.tsx src/components/Footer.tsx src/components/ReviewBar.tsx src/components/FaqAccordion.tsx src/components/VideoFrame.tsx src/components/PhotoFrame.tsx src/components/TestimonialsGrid.tsx src/app/layout.tsx tests/analytics.test.ts
git commit -m "feat: add cookie-gated analytics, UTM capture, and shared UI components"
```

---

### Task 6: Challenge Funnel Pages (`/` and `/obrigado`)

**Files:**
- Create: `src/components/ChallengeForm.tsx`
- Create: `src/components/PageEventTrigger.tsx`
- Create: `src/app/page.tsx`
- Create: `src/app/obrigado/page.tsx`
- Create: `tests/challenge-form.test.ts`

**Interfaces:**
- Consumes `launchConfig` (`src/config/launch.ts`), `getRuntimeSettings` (`src/lib/runtime-settings.ts`), `Header`, `Footer`, `FaqAccordion`, `PhotoFrame`, `VideoFrame`, `TestimonialsGrid`, `readStoredUtms`, `trackEvent`.
- Produces `ChallengeForm` (submitting `formType: 'desafio'` to `POST /api/leads`) and `PageEventTrigger`.

- [ ] **Step 1: Write failing test for `ChallengeForm` submission & error fallback**

Create `tests/challenge-form.test.ts` (testing client validation + `POST /api/leads` contract handling: redirects to `/obrigado` on `200`, shows friendly error + WhatsApp fallback link and does NOT redirect when `POST /api/leads` returns `502`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/challenge-form.test.ts`
Expected: FAIL because `ChallengeForm` does not exist.

- [ ] **Step 3: Implement `ChallengeForm.tsx`, `PageEventTrigger.tsx`, `src/app/page.tsx`, and `src/app/obrigado/page.tsx`**

- `src/app/page.tsx` (`export const dynamic = 'force-dynamic'`):
  - Checks `runtime.launchPhase`: if `'matricula'`, `redirect('/matricula')`; if `'encerrado'`, `redirect('/encerrado')`.
  - Renders all sections from prototype `#desafio`: Hero (`Destrave seu inglês em 5 dias` + ticket `25 a 29 jan`), Dores + `.fix`, Programação dos 5 dias, Como participar (omitting `livePlatform` / `recordingPolicy` tags when `null`), Quem vai te acompanhar + 3-step method, Depoimentos, Prévia da Turma Básico 1 (respecting `runtime.showPriceOnChallenge` for price visibility in box & FAQ), `ChallengeForm` (`#desafio-inscricao`), FAQ (omitting items with `answer === null`), CTA final, Footer.
- `ChallengeForm.tsx`: auto-formats `(11) 99999-9999` on input, validates all required fields with `aria-invalid` + `role="alert"`, includes invisible honeypot `website` field, sends `utms: readStoredUtms()`, disables submit while loading, navigates to `/obrigado` on success, shows friendly error + `supportWhatsapp` link on `502`.
- `src/app/obrigado/page.tsx`: fires `Lead` via `PageEventTrigger`, renders Hero `"Falta só 1 passo"` + green WhatsApp CTA (`runtime.challengeWhatsappGroup`), welcome video frame, 5-day agenda grid, 3-item checklist (including official support number only if configured), `"See you on Monday!"` CTA, Footer.

- [ ] **Step 4: Run tests and TypeScript check**

Run: `npx vitest run tests/challenge-form.test.ts` and `npx tsc --noEmit`
Expected: PASS and exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/components/ChallengeForm.tsx src/components/PageEventTrigger.tsx src/app/page.tsx src/app/obrigado/page.tsx tests/challenge-form.test.ts
git commit -m "feat: build challenge signup (/) and thank-you (/obrigado) pages"
```

---

### Task 7: Enrollment & Post-Purchase Pages (`/matricula` and `/boas-vindas`)

**Files:**
- Create: `src/components/EnrollmentOfferCtas.tsx`
- Create: `src/components/WelcomePurchaseTracker.tsx`
- Create: `src/app/matricula/page.tsx`
- Create: `src/app/boas-vindas/page.tsx`

**Interfaces:**
- Consumes `launchConfig`, `getRuntimeSettings`, `Header`, `Footer`, `FaqAccordion`, `VideoFrame`, `TestimonialsGrid`, `PageEventTrigger`, `trackEvent`, `trackWelcomePurchase`.

- [ ] **Step 1: Implement `EnrollmentOfferCtas.tsx` and `src/app/matricula/page.tsx`**

- `src/app/matricula/page.tsx` (`export const dynamic = 'force-dynamic'`):
  - If `runtime.launchPhase === 'encerrado'` and `runtime.redirectEnrollmentWhenClosed`, `redirect('/encerrado')`.
  - Fires `ViewContent` via `PageEventTrigger`.
  - Renders Hero + 60–90s video, Método em 3 passos, Trilha de 4 níveis (with **Básico** highlighted as `"Turma aberta agora"`), Evolução 30/90/180 dias (section omitted if `launchConfig.enrollment.timelineResults` are all `null`), 6+ Depoimentos (`#matricula-quotes`), Por dentro do curso + checklist (omitting unconfirmed schedule/recording notes when `null`), Oferta (`#matricula-oferta`) with calendar, optional bonus/guarantee box (omitted if both `null`), white price card (`R$ 1.182`, `R$ 197/mês`, optional `installmentText`), seats progress bar rendered ONLY when `runtime.filledSeats !== null`, and `EnrollmentOfferCtas`.
  - When `runtime.launchPhase === 'desafio'` and `!runtime.allowCheckoutDuringChallenge`, displays clear pre-launch notice (`"Matrículas abrem em 29 de janeiro às 20h"`) and links primary CTA to `/` (participar do desafio) instead of live Kiwify checkout.
- `EnrollmentOfferCtas.tsx`: tracks `InitiateCheckout` on Kiwify CTA click and `Contact` on WhatsApp CTA click.

- [ ] **Step 2: Implement `WelcomePurchaseTracker.tsx` and `src/app/boas-vindas/page.tsx`**

- `WelcomePurchaseTracker.tsx`: reads `useSearchParams()` inside `<Suspense>`, calls `trackWelcomePurchase(params, launchConfig.offer.priceNumeric)` once per consent/mount.
- `src/app/boas-vindas/page.tsx`: Hero `"Matrícula confirmada"` / `"Bem-vindo à turma"` + green CTA to `runtime.cohortWhatsappGroup` + welcome video frame, 4 next-step cards, calendar (`13 e 14 fev`, `15 fev`), `"Welcome aboard!"` WhatsApp support CTA (`runtime.supportWhatsapp`), Footer.

- [ ] **Step 3: Run TypeScript check**

Run: `npx tsc --noEmit`
Expected: Exits 0 with no errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/EnrollmentOfferCtas.tsx src/components/WelcomePurchaseTracker.tsx src/app/matricula/page.tsx src/app/boas-vindas/page.tsx
git commit -m "feat: build enrollment (/matricula) and post-purchase (/boas-vindas) pages"
```

---

### Task 8: Waitlist, Bio Links, Privacy Policy & Final Build Verification

**Files:**
- Create: `src/components/WaitlistForm.tsx`
- Create: `src/app/encerrado/page.tsx`
- Create: `src/app/links/page.tsx`
- Create: `src/app/privacidade/page.tsx`

**Interfaces:**
- Consumes `launchConfig`, `getRuntimeSettings`, `Header`, `Footer`, `PhotoFrame`, `readStoredUtms`, `trackEvent`.
- Produces `WaitlistForm` (submitting `formType: 'lista_espera'` to `POST /api/leads`).

- [ ] **Step 1: Implement `WaitlistForm.tsx` and `src/app/encerrado/page.tsx`**

- `WaitlistForm.tsx`: validates `nome` and `whatsapp` (BR 10–11 digits), optional `nivel`, hidden honeypot `website`, sends `utms: readStoredUtms()` to `POST /api/leads`, triggers `trackEvent('Lead', { content_name: 'lista_espera' })` and switches form to `.sent` inline confirmation (`"Pronto, você está na lista."`), or shows friendly error + WhatsApp support link on `502`.
- `src/app/encerrado/page.tsx`: renders Hero `"As matrículas fecharam"`, next cohort info (`launchConfig.dates.nextCohort`), `WaitlistForm`, `"Practice makes perfect!"` Instagram callout, Footer.

- [ ] **Step 2: Implement `src/app/links/page.tsx` and `src/app/privacidade/page.tsx`**

- `src/app/links/page.tsx` (`export const dynamic = 'force-dynamic'`): full-height navy mobile-first layout without Header/Footer, avatar/photo frame, teacher title & bio, and 4 UTM-tagged buttons (`utm_source=instagram&utm_medium=bio`):
  1. Primary CTA adapts to `runtime.launchPhase` (`desafio` → `/` *"Desafio gratuito · 25 a 29 de janeiro"*, `matricula` → `/matricula` *"Matrículas abertas · Turma Básico 1"*, `encerrado` → `/encerrado` *"Lista de espera · Próxima turma"*).
  2. `"Conheça o curso"` → `/matricula?utm_source=instagram&utm_medium=bio&utm_campaign=conheca_curso`.
  3. `"Fale comigo no WhatsApp"` → `runtime.supportWhatsapp`.
  4. `"Depoimentos de alunos"` → `/matricula?utm_source=instagram&utm_medium=bio&utm_campaign=depoimentos#matricula-quotes`.
- `src/app/privacidade/page.tsx`: renders LGPD Privacy Policy interpolating `launchConfig.legal` fields (using clean neutral fallback phrasing when optional fields are `null`, never rendering `.pend` tags), with Header and Footer linking back to `/`.

- [ ] **Step 3: Run full test suite, lint, typecheck, and production build**

Run:
- `npx vitest run`
- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`
Expected: All tests PASS, TypeScript & ESLint pass with 0 errors, and `next build` succeeds listing routes `/`, `/obrigado`, `/matricula`, `/boas-vindas`, `/encerrado`, `/links`, `/privacidade`, `/admin`, `/api/leads`, `/api/admin/login`, `/api/admin/logout`, `/api/admin/settings`.

- [ ] **Step 4: Commit**

```bash
git add src/components/WaitlistForm.tsx src/app/encerrado/page.tsx src/app/links/page.tsx src/app/privacidade/page.tsx
git commit -m "feat: add waitlist (/encerrado), bio (/links), and LGPD privacy (/privacidade) pages"
```
