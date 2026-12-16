'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { readStoredUtms } from '@/lib/analytics';
import {
  formatBrPhoneInput,
  submitLead,
  validateChallengeFields,
} from '@/lib/lead-client';
import { normalizeBrPhone, type LeadInput } from '@/lib/lead-schema';

export interface ChallengeFormProps {
  supportWhatsapp: string;
}

/**
 * Client-side 5-day challenge registration form with progressive BR phone mask,
 * accessible validation, honeypot protection, and explicit CRM error handling.
 */
export function ChallengeForm({ supportWhatsapp }: ChallengeFormProps) {
  const router = useRouter();

  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [nivel, setNivel] = useState('');
  const [objetivo, setObjetivo] = useState('');
  const [website, setWebsite] = useState('');

  const [invalidFields, setInvalidFields] = useState<Record<string, boolean>>(
    {}
  );
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitError, setIsSubmitError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const nomeRef = useRef<HTMLInputElement>(null);
  const whatsappRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const nivelRef = useRef<HTMLSelectElement>(null);
  const objetivoRef = useRef<HTMLSelectElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  const trimmedSupport = supportWhatsapp.trim();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const validation = validateChallengeFields({
      nome,
      whatsapp,
      email,
      nivel,
      objetivo,
    });

    if (!validation.valid) {
      setInvalidFields(validation.invalidFields);
      setErrorMessage(validation.errorMessage);
      setIsSubmitError(false);

      const orderedFields: Array<
        [
          keyof typeof validation.invalidFields,
          HTMLInputElement | HTMLSelectElement | null,
        ]
      > = [
        ['nome', nomeRef.current],
        ['whatsapp', whatsappRef.current],
        ['email', emailRef.current],
        ['nivel', nivelRef.current],
        ['objetivo', objetivoRef.current],
      ];
      orderedFields.find(([field]) => validation.invalidFields[field])?.[1]?.focus();
      return;
    }

    setInvalidFields({});
    setErrorMessage('');
    setIsSubmitError(false);
    setSubmitting(true);

    const utms = readStoredUtms();
    const trimmedEmail = email.trim();

    const payload: LeadInput = {
      formType: 'desafio',
      nome: nome.trim(),
      whatsapp: normalizeBrPhone(whatsapp),
      ...(trimmedEmail ? { email: trimmedEmail } : {}),
      nivel,
      objetivo,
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

    router.push('/obrigado');
  }

  return (
    <form id="desafio-f" noValidate onSubmit={handleSubmit}>
      <div className="fields">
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
          <label htmlFor="desafio-website">
            Website
            <input
              id="desafio-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </label>
        </div>

        <label htmlFor="desafio-nome">
          Seu nome
          <input
            ref={nomeRef}
            id="desafio-nome"
            name="nome"
            autoComplete="name"
            required
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            aria-invalid={invalidFields.nome ? 'true' : undefined}
          />
        </label>

        <label htmlFor="desafio-whats">
          WhatsApp com DDD
          <input
            ref={whatsappRef}
            id="desafio-whats"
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

        <label htmlFor="desafio-email">
          E-mail{' '}
          <span className="muted" style={{ fontWeight: 500 }}>
            (opcional)
          </span>
          <input
            ref={emailRef}
            id="desafio-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={invalidFields.email ? 'true' : undefined}
          />
        </label>

        <label htmlFor="desafio-nivel">
          Seu nível de inglês hoje
          <select
            ref={nivelRef}
            id="desafio-nivel"
            name="nivel"
            required
            value={nivel}
            onChange={(event) => setNivel(event.target.value)}
            aria-invalid={invalidFields.nivel ? 'true' : undefined}
          >
            <option value="">Escolha uma opção</option>
            <option value="Nunca estudei">Nunca estudei</option>
            <option value="Básico: sei pouco ou travei no começo">
              Básico: sei pouco ou travei no começo
            </option>
            <option value="Intermediário: me viro, mas travo para falar">
              Intermediário: me viro, mas travo para falar
            </option>
            <option value="Avançado">Avançado</option>
          </select>
        </label>

        <label htmlFor="desafio-obj">
          Para que você precisa do inglês?
          <select
            ref={objetivoRef}
            id="desafio-obj"
            name="obj"
            required
            value={objetivo}
            onChange={(event) => setObjetivo(event.target.value)}
            aria-invalid={invalidFields.objetivo ? 'true' : undefined}
          >
            <option value="">Escolha uma opção</option>
            <option value="Trabalho">Trabalho</option>
            <option value="Viagem">Viagem</option>
            <option value="Certificação (TOEIC, TOEFL, IELTS)">
              Certificação (TOEIC, TOEFL, IELTS)
            </option>
            <option value="Outro">Outro</option>
          </select>
        </label>

        <div className="err" id="desafio-err" role="alert" ref={errorRef} tabIndex={-1}>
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
          {submitting ? 'Enviando...' : 'Quero participar do desafio'}
        </button>

        <p className="legal">
          Ao enviar, você aceita receber mensagens do desafio pelo WhatsApp.
          Seus dados são tratados conforme a LGPD.{' '}
          <Link href="/privacidade">Política de privacidade</Link>.
        </p>
      </div>
    </form>
  );
}
