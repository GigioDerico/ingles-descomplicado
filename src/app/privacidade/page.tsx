import type { Metadata } from 'next';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { launchConfig } from '@/config/launch';
import { buildRouteMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildRouteMetadata({
  title: 'Política de Privacidade · Inglês Descomplicado',
  description:
    'Política de Privacidade e tratamento de dados pessoais do Inglês Descomplicado conforme a LGPD (Lei 13.709/2018).',
});

/**
 * LGPD privacy policy page (`/privacidade`) interpolating confirmed legal
 * metadata from launchConfig with clean neutral fallbacks when fields are null.
 */
export default function PrivacidadePage() {
  const {
    controllerName,
    documentId,
    contactEmail,
    updatedAt,
    paymentPlatformName,
    servicesList,
    retentionPeriod,
  } = launchConfig.legal;

  const controllerLabel = controllerName
    ? documentId
      ? `${controllerName} (${documentId})`
      : controllerName
    : `equipe do ${launchConfig.brand.name} (${launchConfig.teacher.name})`;

  const services =
    servicesList ??
    'hospedagem do site, WhatsApp, plataforma de pagamento, plataforma de aulas e ferramentas de medição como o Meta e o Google';

  const retention =
    retentionPeriod ??
    'Enquanto você estiver na nossa lista ou for aluno, e depois pelo prazo exigido por lei.';

  return (
    <>
      <Header logoHref="/" />

      <main>
        <section className="band legaltext">
          <div className="wrap narrow">
            <h1 style={{ fontSize: 'clamp(40px, 6vw, 60px)' }}>
              Política de privacidade
            </h1>

            {updatedAt ? (
              <p className="muted">Última atualização: {updatedAt}</p>
            ) : null}

            <h2>Quem cuida dos seus dados</h2>
            <p>
              Esta política vale para as páginas do {launchConfig.brand.name},
              curso do {launchConfig.teacher.name}. O responsável pelo
              tratamento dos dados é {controllerLabel}. Para falar sobre os seus
              dados,{' '}
              {contactEmail ? (
                <>
                  escreva para{' '}
                  <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
                </>
              ) : (
                'entre em contato por nossos canais oficiais de atendimento.'
              )}
            </p>

            <h2>Quais dados coletamos</h2>
            <ul>
              <li>
                Nos formulários: nome, número de WhatsApp, e-mail (quando você
                informa) e o motivo pelo qual você precisa do inglês.
              </li>
              <li>
                Na compra: os dados pedidos pela plataforma de pagamento
                {paymentPlatformName ? ` (${paymentPlatformName})` : ''}, que
                trata o pagamento por conta própria.
              </li>
              <li>
                Na navegação: dados técnicos coletados por cookies e ferramentas
                de medição, como páginas visitadas, origem da visita e tipo de
                dispositivo.
              </li>
            </ul>

            <h2>Para que usamos</h2>
            <ul>
              <li>
                Enviar os links, lembretes e materiais do desafio e das aulas.
              </li>
              <li>
                Avisar sobre a abertura de turmas e condições especiais, quando
                você se inscreve para isso.
              </li>
              <li>
                Indicar o nível certo de turma e responder às suas dúvidas.
              </li>
              <li>Medir o desempenho das páginas e dos anúncios.</li>
            </ul>

            <h2>Com quem compartilhamos</h2>
            <p>
              Só com os serviços necessários para fazer as páginas e o curso
              funcionarem: {services}. Não vendemos seus dados.
            </p>

            <h2>Cookies</h2>
            <p>
              Usamos cookies para o site funcionar e para medir visitas e
              anúncios. Você pode recusar os cookies de medição no aviso de
              cookies ou nas configurações do seu navegador.
            </p>

            <h2>Por quanto tempo guardamos</h2>
            <p>{retention}</p>

            <h2>Seus direitos</h2>
            <p>
              Pela Lei Geral de Proteção de Dados (Lei 13.709/2018), você pode
              pedir a qualquer momento para ver, corrigir ou apagar seus dados,
              saber com quem foram compartilhados e deixar de receber
              mensagens. Basta escrever para o contato acima ou sair do grupo do
              WhatsApp.
            </p>
          </div>
        </section>
      </main>

      <Footer linkHref="/" linkLabel="Voltar ao desafio" />
    </>
  );
}
