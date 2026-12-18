import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { EnrollmentOfferCtas } from '@/components/EnrollmentOfferCtas';
import { FaqAccordion } from '@/components/FaqAccordion';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { PageEventTrigger } from '@/components/PageEventTrigger';
import { TestimonialsGrid } from '@/components/TestimonialsGrid';
import { PhotoFrame } from '@/components/PhotoFrame';
import { VideoFrame } from '@/components/VideoFrame';
import { WhatsappCtaLink } from '@/components/WhatsappCtaLink';
import { applyInstallmentText, formatBrl, launchConfig } from '@/config/launch';
import { buildRouteMetadata } from '@/lib/metadata';
import { getRuntimeSettings } from '@/lib/runtime-settings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildRouteMetadata({
  title: 'Matrícula Turma Básico 1 · Inglês Descomplicado',
  description:
    'Garanta sua vaga na Turma Básico 1 ao vivo do Inglês Descomplicado com o Prof. Luigi. Aulas ao vivo, grupo da turma no WhatsApp e acompanhamento por nível.',
});

function computeSeatPercentage(
  filledSeats: number | null,
  totalSeats: number
): number | null {
  if (filledSeats === null || totalSeats <= 0) {
    return null;
  }
  return Math.min(100, Math.max(0, Math.round((filledSeats / totalSeats) * 100)));
}

/**
 * Enrollment sales page (`/matricula`) for Turma Básico 1, dynamically gated
 * between pre-launch challenge mode, live Kiwify checkout, and closed redirect.
 */
export default async function MatriculaPage() {
  const runtime = await getRuntimeSettings();

  if (
    runtime.launchPhase === 'encerrado' &&
    runtime.redirectEnrollmentWhenClosed
  ) {
    redirect('/encerrado');
  }

  const isPreLaunch =
    runtime.launchPhase === 'desafio' && !runtime.allowCheckoutDuringChallenge;
  const seatPercent = computeSeatPercentage(
    runtime.filledSeats,
    runtime.totalSeats
  );
  const timeline = launchConfig.offer.timelineResults;
  const hasBonusesOrGuarantee = Boolean(
    launchConfig.offer.bonuses || launchConfig.offer.guarantee
  );

  return (
    <>
      <PageEventTrigger
        eventName="ViewContent"
        params={{
          content_name: 'turma_basico_1',
          value: runtime.offerPriceNumeric,
          currency: 'BRL',
        }}
      />
      <Header
        ctaLabel={isPreLaunch ? 'Participar do desafio' : 'Garantir minha vaga'}
        ctaHref={isPreLaunch ? '/' : '#matricula-oferta'}
      />

      <main>
        <section className="hero band">
          <div className="wrap">
            <div>
              <span
                className="pill"
                style={{ background: 'var(--yel)', color: 'var(--navy)' }}
              >
                {launchConfig.offer.cohortName} · matrículas até{' '}
                {launchConfig.dates.enrollmentDeadlineFull}
              </span>
              <h1>
                Destrave o inglês e fale com{' '}
                <span className="mark">confiança</span>
              </h1>
              <p className="lead">
                Turma ao vivo com o {launchConfig.teacher.name}, do inglês básico
                e travado à fluência funcional: falando, escrevendo e usando o
                inglês no trabalho, em viagens e rumo à certificação. A turma de
                Básico 1 começa em {launchConfig.dates.cohortStartFull} e dura{' '}
                {launchConfig.offer.durationMonths} meses.
              </p>
              <div className="chips">
                <span>Aulas ao vivo</span>
                <span>Turma por nível</span>
                <span>Fala + escrita</span>
                <span>Trilha até a certificação</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                {isPreLaunch ? (
                  <Link
                    className="btn"
                    href="/"
                    style={{ border: '2px solid #fff' }}
                  >
                    Participar do desafio
                  </Link>
                ) : (
                  <a
                    className="btn"
                    href="#matricula-oferta"
                    style={{ border: '2px solid #fff' }}
                  >
                    Garantir minha vaga
                  </a>
                )}
                <WhatsappCtaLink
                  href={runtime.supportWhatsapp}
                  label="Tirar dúvidas no WhatsApp"
                  contentName="matricula_whatsapp"
                />
              </div>
            </div>

            <PhotoFrame
              url={launchConfig.media.teacherHeroPhotoUrl}
              alt={launchConfig.teacher.name}
              tag={launchConfig.teacher.name}
            />
          </div>
        </section>

        <section className="band">
          <div className="wrap">
            <h2>
              Você entende. Agora é hora de <span className="mark">falar</span>
            </h2>
            <p className="lead">
              No desafio você viu onde está a trava. Na turma, você treina toda
              semana, ao vivo, com correção do professor, até a frase sair na
              hora certa: na reunião, na entrevista e na viagem.
            </p>
            <div className="grid method" style={{ marginTop: 24 }}>
              <div className="card">
                <span className="n">1</span>
                <b>Base simples</b>Você aprende a estrutura das frases e começa
                a produzir sem travar.
              </div>
              <div className="card">
                <span className="n">2</span>
                <b>Inglês em ação</b>Treinos práticos de fala e escrita com
                situações reais do dia a dia.
              </div>
              <div className="card">
                <span className="n">3</span>
                <b>Evolução contínua</b>Do básico ao avançado com um caminho
                claro, sem excesso e sem confusão.
              </div>
            </div>
          </div>
        </section>

        <section className="band" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <h2>Seu caminho, nível a nível</h2>
            <p className="lead" style={{ marginBottom: 22 }}>
              Esta turma é de Básico 1. Os outros níveis abrem nas próximas
              turmas, e quem já está neles entra na lista de espera. Se não
              souber o seu nível, o Luigi indica pelo WhatsApp antes da
              matrícula.
            </p>
            <div className="grid levels" id="matricula-levels">
              {launchConfig.levels.map((level) => (
                <div
                  key={level.id}
                  className="card"
                  style={{
                    borderTopColor: level.color,
                    position: 'relative',
                    ...(level.highlighted
                      ? { boxShadow: '6px 6px 0 var(--red)' }
                      : {}),
                  }}
                >
                  <span
                    className="pill"
                    style={{
                      background: level.color,
                      color:
                        level.color === '#FFC83D' ? 'var(--navy)' : '#fff',
                      fontSize: 13,
                    }}
                  >
                    {level.name}
                  </span>
                  {level.badge ? (
                    <span
                      className="pill"
                      style={{
                        position: 'absolute',
                        right: 14,
                        top: 18,
                        background: 'var(--red)',
                        color: '#fff',
                        fontSize: 12,
                        textTransform: 'uppercase',
                      }}
                    >
                      {level.badge}
                    </span>
                  ) : null}
                  <h3 style={{ margin: '12px 0 8px', fontSize: 22 }}>
                    {level.subtitle}
                  </h3>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {level.topics.map((topic) => (
                      <li key={topic}>{topic}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {timeline !== null ? (
          <section
            className="band"
            style={{
              background: '#fff',
              borderBlock: '2px solid var(--navy)',
            }}
          >
            <div className="wrap">
              <h2>O que esperar com estudo regular</h2>
              <p className="lead">
                Sem promessa de fluência em dias. Uma linha do tempo honesta do
                que o aluno costuma conseguir.
              </p>
              <div className="grid" style={{ marginTop: 20 }}>
                {[
                  { label: '30 dias', text: timeline.days30 },
                  { label: '90 dias', text: timeline.days90 },
                  { label: '180 dias', text: timeline.days180 },
                ].map((milestone) => (
                  <div className="card" key={milestone.label}>
                    <b
                      style={{
                        fontFamily: 'var(--font-anton), sans-serif',
                        fontSize: 40,
                        color: 'var(--red)',
                        display: 'block',
                        lineHeight: 1,
                      }}
                    >
                      {milestone.label}
                    </b>
                    <p style={{ margin: '8px 0 0' }}>{milestone.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {launchConfig.testimonials.enrollment.length > 0 ? (
          <section className="band" id="matricula-quotes">
            <div className="wrap">
              <h2>Quem já destravou com o Luigi</h2>
              <TestimonialsGrid
                items={launchConfig.testimonials.enrollment}
                count={6}
              />
            </div>
          </section>
        ) : null}

        <section className="band" style={{ paddingTop: 0 }}>
          <div className="wrap prof">
            <VideoFrame
              url={launchConfig.media.studentAreaVideoUrl}
              title="Por dentro do curso: área do aluno"
            />
            <div>
              <h2>O que você recebe</h2>
              <ul className="check">
                <li>
                  <div>
                    <b>Aulas ao vivo com o Luigi,</b> em turma do seu nível.
                    {launchConfig.offer.classSchedule
                      ? ` Dias e horários: ${launchConfig.offer.classSchedule}.`
                      : ''}
                  </div>
                </li>
                <li>
                  <div>
                    <b>Todas as aulas gravadas</b> para rever ou recuperar uma
                    aula perdida.
                    {launchConfig.offer.recordingPolicy
                      ? ` ${launchConfig.offer.recordingPolicy}`
                      : ''}
                  </div>
                </li>
                <li>
                  <div>
                    <b>Grupo da turma no WhatsApp</b> para tirar dúvidas e
                    praticar entre as aulas.
                  </div>
                </li>
                <li>
                  <div>
                    <b>Trilha completa:</b> básico, intermediário, avançado e
                    preparação para certificação.
                  </div>
                </li>
                <li>
                  <div>
                    <b>Atividades e exercícios semanais</b> para fixar o que
                    você viu nas aulas.
                  </div>
                </li>
                <li>
                  <div>
                    <b>CineTeach:</b> aprenda inglês com cinema.
                  </div>
                </li>
                <li>
                  <div>
                    <b>Livro de Gramática de Inglês da Cambridge</b> (Inglaterra),
                    o melhor livro de gramática.
                  </div>
                </li>
                <li>
                  <div>
                    <b>E-book de inglês</b> para viagens, trabalho e entrevistas.
                  </div>
                </li>
                <li>
                  <div>
                    <b>Comunidade de alunos do Teacher Luigi</b> com cultura,
                    música e links de conteúdo todos os dias.
                  </div>
                </li>
                <li>
                  <div>
                    <b>Tutor Digital:</b> IA de conversação de inglês para
                    praticar a qualquer hora.
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="offer band" id="matricula-oferta">
          <div className="wrap">
            <div>
              <span
                className="pill"
                style={{ background: 'var(--yel)', color: 'var(--navy)' }}
              >
                Condição de lançamento até 4/fev, 23h59
              </span>
              <h2 style={{ marginTop: 16 }}>
                {launchConfig.offer.cohortName}
              </h2>
              <p className="lead">
                Seis meses de aulas ao vivo, a partir de{' '}
                {launchConfig.dates.cohortStartFull}. Vagas limitadas de
                verdade, porque as aulas são ao vivo. Se a turma lotar antes do
                prazo, as matrículas fecham.
              </p>
              <div className="cal">
                <div>
                  <small>Condição especial até</small>
                  <b>{launchConfig.dates.enrollmentDeadline}</b>
                </div>
                <div>
                  <small>Boas-vindas da turma</small>
                  <b>{launchConfig.dates.cohortWelcome}</b>
                </div>
                <div>
                  <small>Primeira aula</small>
                  <b>{launchConfig.dates.cohortStart}</b>
                </div>
              </div>
              {hasBonusesOrGuarantee ? (
                <div className="box" style={{ marginTop: 18 }}>
                  <dl>
                    {launchConfig.offer.bonuses ? (
                      <>
                        <dt>Bônus do lançamento</dt>
                        <dd>{launchConfig.offer.bonuses}</dd>
                      </>
                    ) : null}
                    {launchConfig.offer.guarantee ? (
                      <>
                        <dt>Garantia</dt>
                        <dd>{launchConfig.offer.guarantee}</dd>
                      </>
                    ) : null}
                  </dl>
                </div>
              ) : null}
            </div>

            <div
              className="box"
              style={{
                background: '#fff',
                color: 'var(--navy)',
                borderColor: 'var(--yel)',
                boxShadow: '8px 8px 0 var(--red)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ width: '100%', fontWeight: 700 }}>
                  Valor antigo:{' '}
                  <s style={{ color: 'var(--red)' }}>
                    {formatBrl(launchConfig.offer.oldMonthlyPrice)}/mês ·{' '}
                    {formatBrl(launchConfig.offer.oldTotalPrice)} o semestre
                  </s>
                </span>
                <span style={{ fontWeight: 700 }}>A investir:</span>
                <span className="price" style={{ color: 'var(--navy)' }}>
                  {formatBrl(runtime.offerPriceNumeric)}
                </span>
                <span style={{ fontWeight: 700 }}>
                  pelos {launchConfig.offer.durationMonths} meses
                </span>
              </div>
              <p style={{ fontWeight: 700, margin: '6px 0 4px' }}>
                O equivalente a{' '}
                {formatBrl(
                  Math.round(
                    runtime.offerPriceNumeric /
                      launchConfig.offer.durationMonths
                  )
                )}{' '}
                por mês.
              </p>
              {runtime.offerInstallmentText ? (
                <p style={{ margin: '0 0 16px' }}>
                  {runtime.offerInstallmentText}
                </p>
              ) : null}
              <ul
                style={{
                  margin: '12px 0 18px',
                  paddingLeft: 20,
                  lineHeight: 1.75,
                }}
              >
                <li>Aulas ao vivo em turma por nível</li>
                {launchConfig.offer.recordingPolicy ? (
                  <li>{launchConfig.offer.recordingPolicy}</li>
                ) : null}
                <li>Grupo da turma no WhatsApp</li>
                {launchConfig.offer.bonuses ? (
                  <li>{launchConfig.offer.bonuses}</li>
                ) : null}
              </ul>

              {seatPercent !== null ? (
                <>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 14,
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 6,
                    }}
                  >
                    <span>Vagas preenchidas</span>
                    <span>
                      {runtime.filledSeats}/{runtime.totalSeats} ({seatPercent}
                      %)
                    </span>
                  </div>
                  <div
                    className="prog"
                    role="progressbar"
                    aria-label="Vagas preenchidas"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={seatPercent}
                    style={{ background: '#e4e7f0', marginBottom: 20 }}
                  >
                    <div style={{ width: `${seatPercent}%` }} />
                  </div>
                </>
              ) : null}

              <EnrollmentOfferCtas
                isPreLaunch={isPreLaunch}
                kiwifyCheckoutUrl={runtime.kiwifyCheckoutUrl}
                supportWhatsapp={runtime.supportWhatsapp}
                priceNumeric={runtime.offerPriceNumeric}
              />
            </div>
          </div>
        </section>

        <section className="band">
          <div className="wrap faq">
            <h2>Perguntas frequentes</h2>
            <FaqAccordion items={applyInstallmentText(
                launchConfig.faqs.enrollment,
                runtime.offerInstallmentText
              )} />
          </div>
        </section>

        <section className="final band">
          <div className="wrap">
            <h2>A turma começa em {launchConfig.dates.cohortStartFull}</h2>
            <p className="lead" style={{ margin: '0 auto 24px' }}>
              A condição de lançamento vale até{' '}
              {launchConfig.dates.enrollmentDeadlineFull}, ou até as vagas
              acabarem.
            </p>
            {isPreLaunch ? (
              <Link className="btn" href="/">
                Participar do desafio
              </Link>
            ) : (
              <a className="btn" href="#matricula-oferta">
                Garantir minha vaga
              </a>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
