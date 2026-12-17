import type { Metadata } from 'next';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { PageEventTrigger } from '@/components/PageEventTrigger';
import { VideoFrame } from '@/components/VideoFrame';
import { WhatsappCtaLink } from '@/components/WhatsappCtaLink';
import { launchConfig } from '@/config/launch';
import { buildRouteMetadata } from '@/lib/metadata';
import { getRuntimeSettings } from '@/lib/runtime-settings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildRouteMetadata({
  title: 'Inscrição confirmada · Inglês Descomplicado',
  description:
    'Confirmação da sua inscrição no Desafio de 5 Dias do Inglês Descomplicado e acesso ao grupo oficial no WhatsApp.',
  noIndex: true,
});

function GroupCta({
  groupUrl,
  marginTop,
  boldFallback = false,
}: {
  groupUrl: string;
  marginTop: number;
  boldFallback?: boolean;
}) {
  if (groupUrl) {
    return (
      <WhatsappCtaLink
        href={groupUrl}
        label="Entrar no grupo do desafio"
        contentName="obrigado_grupo_desafio"
        className="btn wa big-wa"
        style={{ marginTop }}
      />
    );
  }

  return (
    <p
      className="small"
      style={{
        marginTop,
        opacity: 1,
        ...(boldFallback ? { fontWeight: 700 } : {}),
      }}
    >
      O link do grupo será enviado no seu WhatsApp em instantes.
    </p>
  );
}

/**
 * Post-signup thank-you page (`/obrigado`) that triggers the `Lead` tracking
 * event and directs the lead into the challenge WhatsApp group.
 */
export default async function ObrigadoPage() {
  const runtime = await getRuntimeSettings();
  const groupUrl = runtime.challengeWhatsappGroup.trim();

  return (
    <>
      <PageEventTrigger
        eventName="Lead"
        params={{ content_name: 'desafio_5_dias' }}
      />
      <Header />

      <main>
        <section className="hero band">
          <div className="wrap">
            <div>
              <span
                className="pill"
                style={{ background: 'var(--yel)', color: 'var(--navy)' }}
              >
                Inscrição recebida
              </span>
              <h1>
                Falta só <span className="mark">1 passo</span>
              </h1>
              <p className="lead">
                Entre agora no grupo do desafio no WhatsApp. É por lá que chegam
                os links das 5 lives, os lembretes e as tarefas de cada dia.
                Quem não entra no grupo não recebe o link da primeira aula.
              </p>
              <GroupCta groupUrl={groupUrl} marginTop={10} boldFallback />
            </div>

            <VideoFrame
              url={launchConfig.media.welcomeVideoUrl}
              title="Vídeo de boas-vindas do Luigi, 30 a 60 segundos"
              borderColor="#fff"
            />
          </div>
        </section>

        <section className="band">
          <div className="wrap">
            <h2>Sua agenda do desafio</h2>
            <p className="lead" style={{ marginBottom: 22 }}>
              Cinco lives de 30 a 40 minutos, de segunda a sexta, às 20h
              (horário de Brasília).
            </p>
            <div className="grid" id="obrigado-agenda">
              {launchConfig.challengeDays.map((item, index) => {
                const isLast = Boolean(item.isLast) || index === 4;
                return (
                  <div
                    key={item.day}
                    className="card"
                    style={
                      isLast
                        ? {
                            background: 'var(--navy)',
                            color: '#fff',
                            boxShadow: '6px 6px 0 var(--yel)',
                          }
                        : undefined
                    }
                  >
                    <div
                      style={{
                        fontFamily: 'var(--font-anton), sans-serif',
                        fontSize: 40,
                        lineHeight: 1,
                        color: isLast ? 'var(--yel)' : 'var(--red)',
                      }}
                    >
                      {item.day}
                    </div>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 14,
                        opacity: 0.8,
                      }}
                    >
                      {item.shortDate}
                    </div>
                    <b
                      style={{
                        display: 'block',
                        fontSize: 19,
                        marginTop: 6,
                      }}
                    >
                      {item.agendaTitle}
                    </b>
                  </div>
                );
              })}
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
            <h2>Enquanto o desafio não começa</h2>
            <ul className="check" style={{ maxWidth: 780 }}>
              <li>
                <div>
                  <b>Salve o número do Luigi</b> para as mensagens do grupo não
                  caírem como desconhecidas.
                  {launchConfig.links.supportWhatsappNumber
                    ? ` (${launchConfig.links.supportWhatsappNumber})`
                    : ''}
                </div>
              </li>
              <li>
                <div>
                  <b>Siga {launchConfig.teacher.instagram}</b> e ative as
                  notificações dos Stories. A contagem regressiva e a pré-aula
                  saem por lá na {launchConfig.dates.preLaunchWeek}.
                </div>
              </li>
              <li>
                <div>
                  <b>Responda a enquete no grupo:</b> qual é a sua maior trava
                  no inglês? O Luigi usa as respostas para montar as aulas.
                </div>
              </li>
            </ul>
          </div>
        </section>

        <section className="band">
          <div className="wrap narrow center">
            <p
              className="hand"
              style={{
                fontSize: 38,
                color: 'var(--red)',
                lineHeight: 1.15,
                marginBottom: 6,
              }}
            >
              See you on Monday!
            </p>
            <p className="lead" style={{ marginInline: 'auto' }}>
              Nos vemos na primeira live, segunda-feira, 25 de janeiro.
            </p>
            <GroupCta groupUrl={groupUrl} marginTop={8} />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
