'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import type { LaunchPhase, RuntimeSettings } from '@/config/launch';
import styles from './AdminPanel.module.css';

interface AdminPanelProps {
  authenticated: boolean;
  initialSettings: RuntimeSettings | null;
  adminConfigured: boolean;
}

const PHASE_OPTIONS: Array<{ value: LaunchPhase; label: string }> = [
  { value: 'desafio', label: 'Desafio (pré-lançamento / lives gratuitas)' },
  { value: 'matricula', label: 'Matrícula (turma aberta com checkout)' },
  { value: 'encerrado', label: 'Encerrado (lista de espera)' },
];

const FUNNEL_PAGES = [
  { href: '/', label: '1. Inscrição no desafio', path: '/' },
  { href: '/obrigado', label: '2. Obrigado', path: '/obrigado' },
  { href: '/matricula', label: '3. Matrícula', path: '/matricula' },
  { href: '/boas-vindas', label: '4. Boas-vindas', path: '/boas-vindas' },
  { href: '/encerrado', label: '5. Matrículas encerradas', path: '/encerrado' },
  { href: '/links', label: '6. Links da bio', path: '/links' },
  { href: '/privacidade', label: '7. Privacidade (LGPD)', path: '/privacidade' },
] as const;

function AdminLoginView({ adminConfigured }: { adminConfigured: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const passwordRef = useRef<HTMLInputElement>(null);
  const loginErrorRef = useRef<HTMLDivElement>(null);
  const shouldFocusLoginAlertRef = useRef(false);

  useEffect(() => {
    if (loginError && shouldFocusLoginAlertRef.current) {
      shouldFocusLoginAlertRef.current = false;
      loginErrorRef.current?.focus();
    }
  }, [loginError]);

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError(null);

    if (!password) {
      shouldFocusLoginAlertRef.current = false;
      setLoginError('Informe a senha de administrador.');
      passwordRef.current?.focus();
      return;
    }

    setLoggingIn(true);
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        shouldFocusLoginAlertRef.current = true;
        setLoginError(data.error ?? 'Não foi possível entrar.');
        return;
      }

      setPassword('');
      router.refresh();
    } catch {
      shouldFocusLoginAlertRef.current = true;
      setLoginError('Erro de conexão ao autenticar. Tente novamente.');
    } finally {
      setLoggingIn(false);
    }
  }

  return (
    <main className={styles.shell}>
      <div className={styles.container}>
        <div className={`card ${styles.loginCard}`}>
          <span className={styles.brandTag}>Área restrita</span>
          <h1 className={styles.title}>Painel Operacional</h1>
          <p className={styles.subtitle}>
            Controle ao vivo de fase do lançamento, vagas e links do funil.
          </p>

          {!adminConfigured ? (
            <div
              className={styles.alertWarn}
              role="alert"
              style={{ marginTop: 18 }}
            >
              ADMIN_PASSWORD não configurada no servidor. Defina a variável de
              ambiente para habilitar o acesso.
            </div>
          ) : (
            <form
              onSubmit={handleLoginSubmit}
              className={styles.formReset}
              style={{ marginTop: 20 }}
              noValidate
            >
              <label className={styles.field}>
                Senha de acesso
                <input
                  ref={passwordRef}
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={loginError ? 'true' : undefined}
                  disabled={loggingIn}
                  required
                />
              </label>

              {loginError ? (
                <div
                  ref={loginErrorRef}
                  className={styles.alertError}
                  role="alert"
                  tabIndex={-1}
                >
                  {loginError}
                </div>
              ) : null}

              <button
                type="submit"
                className={`btn ${styles.primaryBtn}`}
                disabled={loggingIn}
              >
                {loggingIn ? 'Entrando...' : 'Entrar no painel'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

function AdminSettingsView({
  initialSettings,
}: {
  initialSettings: RuntimeSettings;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<RuntimeSettings>(initialSettings);
  const [filledSeatsInput, setFilledSeatsInput] = useState<string>(
    initialSettings.filledSeats !== null
      ? String(initialSettings.filledSeats)
      : ''
  );
  const [totalSeatsInput, setTotalSeatsInput] = useState<string>(
    String(initialSettings.totalSeats)
  );
  const [offerPriceInput, setOfferPriceInput] = useState<string>(
    String(initialSettings.offerPriceNumeric)
  );
  const [offerInstallmentInput, setOfferInstallmentInput] = useState<string>(
    initialSettings.offerInstallmentText ?? ''
  );
  const [saveStatus, setSaveStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [invalidField, setInvalidField] = useState<
    'filledSeats' | 'totalSeats' | 'offerPriceNumeric' | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const filledSeatsRef = useRef<HTMLInputElement>(null);
  const totalSeatsRef = useRef<HTMLInputElement>(null);
  const offerPriceRef = useRef<HTMLInputElement>(null);
  const saveStatusRef = useRef<HTMLDivElement>(null);
  const shouldFocusSaveErrorRef = useRef(false);

  useEffect(() => {
    if (saveStatus?.type === 'error' && shouldFocusSaveErrorRef.current) {
      shouldFocusSaveErrorRef.current = false;
      saveStatusRef.current?.focus();
    }
  }, [saveStatus]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleSettingsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveStatus(null);
    setInvalidField(null);

    const parsedFilled =
      filledSeatsInput.trim() === '' ? null : Number(filledSeatsInput.trim());
    if (
      parsedFilled !== null &&
      (!Number.isInteger(parsedFilled) || parsedFilled < 0)
    ) {
      shouldFocusSaveErrorRef.current = false;
      setInvalidField('filledSeats');
      setSaveStatus({
        type: 'error',
        message: 'Vagas preenchidas deve ser vazio ou um número inteiro >= 0.',
      });
      filledSeatsRef.current?.focus();
      return;
    }

    const parsedTotal = Number(totalSeatsInput.trim());
    if (!Number.isInteger(parsedTotal) || parsedTotal < 1) {
      shouldFocusSaveErrorRef.current = false;
      setInvalidField('totalSeats');
      setSaveStatus({
        type: 'error',
        message: 'Total de vagas deve ser um número inteiro >= 1.',
      });
      totalSeatsRef.current?.focus();
      return;
    }

    const parsedOfferPrice = Number(offerPriceInput.trim().replace(',', '.'));
    if (!Number.isFinite(parsedOfferPrice) || parsedOfferPrice <= 0) {
      shouldFocusSaveErrorRef.current = false;
      setInvalidField('offerPriceNumeric');
      setSaveStatus({
        type: 'error',
        message: 'Valor da turma deve ser um número maior que zero.',
      });
      offerPriceRef.current?.focus();
      return;
    }

    const payload: RuntimeSettings = {
      ...settings,
      filledSeats: parsedFilled,
      totalSeats: parsedTotal,
      offerPriceNumeric: Math.round(parsedOfferPrice),
      offerInstallmentText: offerInstallmentInput.trim() || null,
    };

    setSaving(true);
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        settings?: RuntimeSettings;
      };

      if (!response.ok || !data.ok || !data.settings) {
        shouldFocusSaveErrorRef.current = true;
        setSaveStatus({
          type: 'error',
          message: data.error ?? 'Não foi possível salvar as configurações.',
        });
        return;
      }

      setSettings(data.settings);
      setFilledSeatsInput(
        data.settings.filledSeats !== null
          ? String(data.settings.filledSeats)
          : ''
      );
      setTotalSeatsInput(String(data.settings.totalSeats));
      setOfferPriceInput(String(data.settings.offerPriceNumeric));
      setOfferInstallmentInput(data.settings.offerInstallmentText ?? '');
      shouldFocusSaveErrorRef.current = false;
      setSaveStatus({
        type: 'success',
        message: 'Configurações salvas e páginas públicas revalidadas.',
      });
      router.refresh();
    } catch {
      shouldFocusSaveErrorRef.current = true;
      setSaveStatus({
        type: 'error',
        message: 'Erro de conexão ao salvar configurações.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className={styles.shell}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <span className={styles.brandTag}>Inglês Descomplicado</span>
            <h1 className={styles.title}>Painel Operacional</h1>
            <p className={styles.subtitle}>
              Alterações aqui atualizam o funil ao vivo sem redeploy.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className={styles.secondaryBtn}
          >
            {loggingOut ? 'Saindo...' : 'Sair'}
          </button>
        </div>

        <div className={`card ${styles.panelCard}`} style={{ marginBottom: 20 }}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Páginas do funil</h2>
            <div className={styles.pagesGrid}>
              {FUNNEL_PAGES.map((page) => (
                <a
                  key={page.href}
                  href={page.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.pageLink}
                >
                  <span>{page.label}</span>
                  <small>{page.path}</small>
                </a>
              ))}
            </div>
          </section>
        </div>

        <div className={`card ${styles.panelCard}`}>
          <form
            onSubmit={handleSettingsSubmit}
            className={styles.formReset}
            noValidate
          >
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Fase e visibilidade</h2>

              <label className={styles.field}>
                Fase do lançamento
                <select
                  name="launchPhase"
                  value={settings.launchPhase}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      launchPhase: e.target.value as LaunchPhase,
                    })
                  }
                >
                  {PHASE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className={styles.toggleList}>
                <label className={styles.toggleRow}>
                  <input
                    type="checkbox"
                    className={styles.checkboxInput}
                    checked={settings.showPriceOnChallenge}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        showPriceOnChallenge: e.target.checked,
                      })
                    }
                  />
                  <span>Mostrar preço na página do desafio</span>
                </label>

                <label className={styles.toggleRow}>
                  <input
                    type="checkbox"
                    className={styles.checkboxInput}
                    checked={settings.allowCheckoutDuringChallenge}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        allowCheckoutDuringChallenge: e.target.checked,
                      })
                    }
                  />
                  <span>Permitir checkout durante a fase de desafio</span>
                </label>

                <label className={styles.toggleRow}>
                  <input
                    type="checkbox"
                    className={styles.checkboxInput}
                    checked={settings.redirectEnrollmentWhenClosed}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        redirectEnrollmentWhenClosed: e.target.checked,
                      })
                    }
                  />
                  <span>
                    Redirecionar página de matrícula quando estiver encerrado
                  </span>
                </label>

                <label className={styles.toggleRow}>
                  <input
                    type="checkbox"
                    className={styles.checkboxInput}
                    checked={settings.showReviewBar}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        showReviewBar: e.target.checked,
                      })
                    }
                  />
                  <span>Exibir barra de revisão interna no topo</span>
                </label>
              </div>
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Vagas da turma</h2>

              <div className={styles.twoCols}>
                <label className={styles.field}>
                  Vagas preenchidas
                  <input
                    ref={filledSeatsRef}
                    type="number"
                    min={0}
                    step={1}
                    placeholder="Em branco = não exibir contador"
                    value={filledSeatsInput}
                    onChange={(e) => setFilledSeatsInput(e.target.value)}
                    aria-invalid={
                      invalidField === 'filledSeats' ? 'true' : undefined
                    }
                  />
                  <span className={styles.hint}>
                    Deixe vazio para ocultar o contador de vagas preenchidas.
                  </span>
                </label>

                <label className={styles.field}>
                  Total de vagas
                  <input
                    ref={totalSeatsRef}
                    type="number"
                    min={1}
                    step={1}
                    value={totalSeatsInput}
                    onChange={(e) => setTotalSeatsInput(e.target.value)}
                    aria-invalid={
                      invalidField === 'totalSeats' ? 'true' : undefined
                    }
                    required
                  />
                  <span className={styles.hint}>Mínimo de 1 vaga.</span>
                </label>
              </div>
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Valor da turma</h2>

              <div className={styles.twoCols}>
                <label className={styles.field}>
                  Valor total (6 meses) em R$
                  <input
                    ref={offerPriceRef}
                    type="number"
                    min={1}
                    step={1}
                    value={offerPriceInput}
                    onChange={(e) => setOfferPriceInput(e.target.value)}
                    aria-invalid={
                      invalidField === 'offerPriceNumeric' ? 'true' : undefined
                    }
                    required
                  />
                  <span className={styles.hint}>
                    {Number.isFinite(Number(offerPriceInput)) &&
                    Number(offerPriceInput) > 0
                      ? `Equivalente a R$ ${Math.round(
                          Number(offerPriceInput) / 6
                        ).toLocaleString('pt-BR')} por mês.`
                      : 'Informe o valor cheio dos 6 meses (ex: 1182).'}
                  </span>
                </label>

                <label className={styles.field}>
                  Texto de parcelamento (opcional)
                  <input
                    type="text"
                    placeholder="Ex: Em até 12x de R$ 122,25 na Kiwify"
                    value={offerInstallmentInput}
                    onChange={(e) => setOfferInstallmentInput(e.target.value)}
                  />
                  <span className={styles.hint}>
                    Deixe vazio para não exibir linha extra de parcelamento.
                  </span>
                </label>
              </div>
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Links do funil</h2>

              <label className={styles.field}>
                Grupo WhatsApp do Desafio
                <input
                  type="url"
                  placeholder="https://chat.whatsapp.com/..."
                  value={settings.challengeWhatsappGroup}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      challengeWhatsappGroup: e.target.value,
                    })
                  }
                />
              </label>

              <label className={styles.field}>
                Grupo WhatsApp da Turma
                <input
                  type="url"
                  placeholder="https://chat.whatsapp.com/..."
                  value={settings.cohortWhatsappGroup}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      cohortWhatsappGroup: e.target.value,
                    })
                  }
                />
              </label>

              <label className={styles.field}>
                WhatsApp de Suporte
                <input
                  type="url"
                  placeholder="https://wa.me/55..."
                  value={settings.supportWhatsapp}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      supportWhatsapp: e.target.value,
                    })
                  }
                />
              </label>

              <label className={styles.field}>
                URL de Checkout Kiwify
                <input
                  type="url"
                  placeholder="https://pay.kiwify.com.br/..."
                  value={settings.kiwifyCheckoutUrl}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      kiwifyCheckoutUrl: e.target.value,
                    })
                  }
                />
              </label>
            </section>

            {saveStatus ? (
              <div
                ref={saveStatusRef}
                className={
                  saveStatus.type === 'success'
                    ? styles.alertSuccess
                    : styles.alertError
                }
                role={saveStatus.type === 'error' ? 'alert' : 'status'}
                tabIndex={saveStatus.type === 'error' ? -1 : undefined}
              >
                {saveStatus.message}
              </div>
            ) : null}

            <div className={styles.actions}>
              <button
                type="submit"
                className={`btn ${styles.primaryBtn}`}
                disabled={saving}
              >
                {saving ? 'Salvando...' : 'Salvar configurações'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}

/**
 * Operational control panel for live launch phase, seat counters, and links.
 */
export function AdminPanel({
  authenticated,
  initialSettings,
  adminConfigured,
}: AdminPanelProps) {
  if (!authenticated || !initialSettings) {
    return <AdminLoginView adminConfigured={adminConfigured} />;
  }

  return <AdminSettingsView initialSettings={initialSettings} />;
}
