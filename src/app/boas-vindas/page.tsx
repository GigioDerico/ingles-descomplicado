import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { VideoFrame } from '@/components/VideoFrame';
import { WelcomePurchaseTracker } from '@/components/WelcomePurchaseTracker';
import { WhatsappCtaLink } from '@/components/WhatsappCtaLink';
import { launchConfig } from '@/config/launch';
import { buildRouteMetadata } from '@/lib/metadata';
import { getRuntimeSettings } from '@/lib/runtime-settings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildRouteMetadata({
  title: 'Bem-vindo à turma · Inglês Descomplicado',
  description:
    'Orientações de boas-vindas para alunos matriculados na Turma Básico 1 do Inglês Descomplicado, acesso ao grupo da turma e calendário.',
  noIndex: true,
});

/**
 * Post-purchase onboarding page (`/boas-vindas`) with duplicate-guarded GA4
 * `purchase` tracking and cohort WhatsApp group onboarding steps.
 */
export default async function BoasVindasPage() {
  const runtime = await getRuntimeSettings();
  const cohortGroupUrl = runtime.cohortWhatsappGroup.trim();
  const supportUrl = runtime.supportWhatsapp.trim();

  return (
    <>
      <Suspense fallback={null}>
        <WelcomePurchaseTracker defaultPriceNumeric={runtime.offerPriceNumeric} />
      </Suspense>
      <Header />

      <main>
        <section className="hero band">
          <div className="wrap">
            <div>
              <span
                className="pill"
                style={{ background: 'var(--grn)', color: '#fff' }}
              >
                Matrícula confirmada
              </span>
              <h1>
                Bem-vindo à <span className="mark">turma</span>
              </h1>
              <p className="lead">
                Sua vaga está garantida. A primeira aula ao vivo é na{' '}
                {launchConfig.dates.cohortStartWeekday}. Siga os passos abaixo
                para chegar pronto.
              </p>
              {cohortGroupUrl ? (
                <a
                  className="btn wa big-wa"
                  href={cohortGroupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i aria-hidden="true" />
                  Entrar no grupo da turma
                </a>
              ) : (
                <p className="small" style={{ opacity: 1, fontWeight: 700 }}>
                  O link do grupo da turma será enviado no seu WhatsApp em
                  instantes.
                </p>
              )}
            </div>

            <VideoFrame
              url={launchConfig.media.postPurchaseVideoUrl}
              title="Vídeo do Luigi dando as boas-vindas à turma"
              borderColor="#fff"
            />
          </div>
        </section>

        <section className="band">
          <div className="wrap">
            <h2>Seus próximos passos</h2>
            <div className="grid steps" style={{ marginTop: 20 }}>
              <div className="card step">
                <span className="num">1</span>
                <b>Entre no grupo da turma</b>
                Avisos, links das aulas e dúvidas ficam lá. Este grupo é
                diferente do grupo do desafio.
              </div>
              <div className="card step">
                <span className="num">2</span>
                <b>Acesse a área do aluno</b>O acesso chega no e-mail usado na
                compra.
                {launchConfig.offer.livePlatform
                  ? ` As aulas ao vivo acontecem via ${launchConfig.offer.livePlatform}.`
                  : ''}
              </div>
              <div className="card step">
                <span className="num">3</span>
                <b>Faça o diagnóstico de nível</b>
                Para o Luigi confirmar a sua turma.
              </div>
              <div className="card step">
                <span className="num">4</span>
                <b>Esteja na primeira aula</b>
                Segunda, {launchConfig.dates.cohortStartFull}.
                {launchConfig.offer.classSchedule
                  ? ` Horário: ${launchConfig.offer.classSchedule}.`
                  : ''}
              </div>
            </div>
          </div>
        </section>

        <section
          className="band"
          style={{
            background: '#fff',
            borderBlock: '2px solid var(--navy)',
          }}
        >
          <div className="wrap">
            <h2>Calendário até a primeira aula</h2>
            <div className="cal" style={{ marginTop: 14 }}>
              <div style={{ borderColor: 'var(--navy)' }}>
                <small>Boas-vindas no grupo</small>
                <b>{launchConfig.dates.cohortWelcome}</b>
              </div>
              <div
                style={{
                  borderColor: 'var(--navy)',
                  background: 'var(--yel)',
                }}
              >
                <small>Primeira aula ao vivo</small>
                <b>{launchConfig.dates.cohortStart}</b>
              </div>
            </div>
            <p className="muted" style={{ marginTop: 14 }}>
              O comprovante de pagamento chega por e-mail, enviado pela
              plataforma de pagamento.
            </p>
          </div>
        </section>

        <section className="band">
          <div className="wrap narrow center">
            <p
              className="hand"
              style={{
                fontSize: 40,
                color: 'var(--red)',
                lineHeight: 1.15,
                marginBottom: 6,
              }}
            >
              Welcome aboard!
            </p>
            <p className="lead" style={{ marginInline: 'auto' }}>
              Alguma dúvida até lá? Fale com a gente no WhatsApp.
            </p>
            <WhatsappCtaLink
              href={supportUrl}
              label="Falar no WhatsApp"
              contentName="boas_vindas_whatsapp"
            />
            {launchConfig.links.supportWhatsappNumber ? (
              <p className="small" style={{ color: 'var(--gray)' }}>
                {launchConfig.links.supportWhatsappNumber}
              </p>
            ) : null}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
