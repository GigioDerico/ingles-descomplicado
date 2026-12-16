'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { readStoredUtms, trackEvent } from '@/lib/analytics';
import {
  formatBrPhoneInput,
  submitLead,
  validateWaitlistFields,
} from '@/lib/lead-client';
import { normalizeBrPhone, type LeadInput } from '@/lib/lead-schema';

export interface WaitlistFormProps {
  supportWhatsapp: string;
}

const WAITLIST_LEVEL_OPTIONS = [
  'Nunca estudei',
  'Básico',
  'Intermediário',
  'Avançado',
] as const;

/**
 * Client-side waitlist signup form (`/encerrado`) with progressive BR phone mask,
 * accessible validation, honeypot protection, and explicit CRM error handling.
 */
export function WaitlistForm({ supportWhatsapp }: WaitlistFormProps) {
  const [nome, setNome] = useState('');
  const [nivel, setNivel] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [website, setWebsite] = useState('');

  const [invalidFields, setInvalidFields] = useState<Record<string, boolean>>(
    {}
  );
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitError, setIsSubmitError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const nomeRef = useRef<HTMLInputElement>(null);
  const whatsappRef = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  const trimmedSupport = supportWhatsapp.trim();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || sent) {
      return;
    }

    const validation = validateWaitlistFields({ nome, whatsapp });
    if (!validation.valid) {
      setInvalidFields(validation.invalidFields);
      setErrorMessage(validation.errorMessage);
      setIsSubmitError(false);

      if (validation.invalidFields.nome) {
        nomeRef.current?.focus();
      } else if (validation.invalidFields.whatsapp) {
        whatsappRef.current?.focus();
      }
      return;
    }

    setInvalidFields({});
    setErrorMessage('');
    setIsSubmitError(false);
    setSubmitting(true);

    const utms = readStoredUtms();
    const trimmedNivel = nivel.trim();

    const payload: LeadInput = {
      formType: 'lista_espera',
      nome: nome.trim(),
      whatsapp: normalizeBrPhone(whatsapp),
      ...(trimmedNivel ? { nivel: trimmedNivel } : {}),
      ...(Object.keys(utms).length > 0 ? { utms } : {}),
      ...(website ? { website } : {}),
    };

    const result = await submitLead(payload);
    if (!result.ok) {
      setSubmitting(false);
      setErrorMessage(result.error);
      setIsSubmitError(true);
      errorRef.current?.focus();
      return;
    }

    trackEvent('Lead', { content_name: 'lista_espera' });
    setSubmitting(false);
    setSent(true);
  }

  return (
    <form
      id="encerrado-f"
      className={sent ? 'sent' : undefined}
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="fields">
        <h2 style={{ fontSize: 30 }}>Lista da próxima turma</h2>

        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '-9999px',
            width: 1,
            height: 1,
            overflow: 'hidden',
          }}
        >
          <label htmlFor="encerrado-website">
            Website
            <input
              id="encerrado-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </label>
        </div>

        <label htmlFor="encerrado-nome">
          Seu nome
          <input
            ref={nomeRef}
            id="encerrado-nome"
            name="nome"
            autoComplete="name"
            required
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            aria-invalid={invalidFields.nome ? 'true' : undefined}
          />
        </label>

        <label htmlFor="encerrado-nivel">
          Seu nível de inglês hoje
          <select
            id="encerrado-nivel"
            name="nivel"
            value={nivel}
            onChange={(event) => setNivel(event.target.value)}
          >
            <option value="">Escolha uma opção</option>
            {WAITLIST_LEVEL_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor="encerrado-whats">
          WhatsApp com DDD
          <input
            ref={whatsappRef}
            id="encerrado-whats"
            name="whats"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 90000-0000"
            required
            value={whatsapp}
            onChange={(event) =>
              setWhatsapp(formatBrPhoneInput(event.target.value))
            }
            aria-invalid={invalidFields.whatsapp ? 'true' : undefined}
          />
        </label>

        <div className="err" id="encerrado-err" role="alert" ref={errorRef} tabIndex={-1}>
          {errorMessage ? (
            <>
              <span>{errorMessage}</span>
              {isSubmitError && trimmedSupport ? (
                <>
                  {' '}
                  <a
                    href={trimmedSupport}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Falar no WhatsApp
                  </a>
                </>
              ) : null}
            </>
          ) : null}
        </div>

        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? 'Enviando...' : 'Quero entrar na lista'}
        </button>

        <p className="legal">
          Ao enviar, você aceita receber o aviso da próxima turma pelo
          WhatsApp. <Link href="/privacidade">Política de privacidade</Link>.
        </p>
      </div>

      <div className="done" role="status">
        <b>Pronto, você está na lista.</b>Você receberá o aviso com prioridade e
        condição especial pelo WhatsApp antes da próxima turma abrir.
      </div>
    </form>
  );
}
