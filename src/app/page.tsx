import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ChallengeForm } from '@/components/ChallengeForm';
import { FaqAccordion } from '@/components/FaqAccordion';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { PhotoFrame } from '@/components/PhotoFrame';
import { TestimonialsGrid } from '@/components/TestimonialsGrid';
import { applyInstallmentText, formatBrl, launchConfig } from '@/config/launch';
import { buildRouteMetadata } from '@/lib/metadata';
import { getRuntimeSettings } from '@/lib/runtime-settings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildRouteMetadata({
  title: launchConfig.brand.siteTitle,
  description:
    'Desafio gratuito e ao vivo de 5 dias com o Prof. Luigi para destravar seu inglês no trabalho e em viagens.',
});

/**
 * Challenge landing page (`/`), dynamically routing visitors when the
 * launch phase advances to `matricula` or `encerrado`.
 */
export default async function ChallengePage() {
  const runtime = await getRuntimeSettings();

  if (runtime.launchPhase === 'matricula') {
    redirect('/matricula');
  }
  if (runtime.launchPhase === 'encerrado') {
    redirect('/encerrado');
  }

  const hasLiveInfo = Boolean(
    launchConfig.offer.livePlatform || launchConfig.offer.recordingPolicy
  );

  return (
    <>
      <Header ctaLabel="Quero participar" ctaHref="#desafio-inscricao" />

      <main>
        <section className="hero band" id="desafio-topo">
          <div className="wrap">
            <div>
              <span
                className="pill"
                style={{ background: 'var(--yel)', color: 'var(--navy)' }}
              >
                Desafio gratuito e ao vivo · {launchConfig.dates.challengeRange}
              </span>
              <h1>
                <span className="mark">Destrave</span> seu inglês em 5 dias
              </h1>
              <p className="lead">
                Já estudou inglês, mas na hora de montar uma frase dá branco? Em
                cinco aulas ao vivo, às 20h, o {launchConfig.teacher.name}{' '}
                mostra onde está a sua trava e como começar a falar com
                segurança no trabalho e em viagens.
              </p>
              <div className="chips">
                <span>5 lives de 30 a 40 min</span>
                <span>1 tarefa de áudio por dia</span>
                <span>Grupo no WhatsApp</span>
              </div>
              <a
                className="btn"
                href="#desafio-inscricao"
                style={{ border: '2px solid #fff' }}
              >
                Quero participar do desafio
              </a>
              <p className="small">
                É gratuito. Você só precisa do seu nome e do WhatsApp.
              </p>
            </div>

            <PhotoFrame
              url={launchConfig.media.teacherHeroPhotoUrl}
              alt={launchConfig.teacher.name}
              tag={launchConfig.teacher.experience}
            >
              <div className="ticket">
                <b>{launchConfig.dates.challengeWeekdays}</b>
                <b style={{ color: 'var(--red)' }}>
                  {launchConfig.dates.challengeShort}
                </b>
                <small>{launchConfig.dates.challengeTime}</small>
              </div>
            </PhotoFrame>
          </div>
        </section>

        <section className="band">
          <div className="wrap">
            <h2>
              Estudou anos, entende tudo e <span className="mark">trava</span>{' '}
              na hora de falar?
            </h2>
            <p className="lead" style={{ marginBottom: 24 }}>
              Você não está sozinho. É a queixa mais comum de quem chega até o
              Luigi, e ela aparece sempre nos mesmos lugares.
            </p>
            <div className="grid">
              <div className="card scene">
                <b>Na reunião</b>
                Você sabe o que quer dizer, mas as palavras não saem a tempo e a
                conversa segue sem você.
              </div>
              <div className="card scene">
                <b>Na entrevista</b>A vaga pedia inglês intermediário. Você tinha,
                mas na hora de responder, travou.
              </div>
              <div className="card scene">
                <b>No aeroporto</b>
                Uma pergunta simples na imigração e você responde com uma palavra
                só, torcendo para dar certo.
              </div>
            </div>
            <div className="fix">
              <p>Isso não é falta de estudo. É falta de prática do jeito certo.</p>
              <div className="hand">
                <s>I have 30 years.</s>
                <br />
                <em>I&apos;m 30 years old.</em>
              </div>
            </div>
          </div>
        </section>

        <section
          className="band"
          style={{ paddingTop: 0 }}
          id="desafio-programacao"
        >
          <div className="wrap">
            <h2>O que acontece em cada dia</h2>
            <p className="lead" style={{ marginBottom: 22 }}>
              Uma live por dia e, depois dela, uma tarefa de áudio no grupo para
              você praticar o que viu.
            </p>
            <div className="days" id="desafio-days">
              {launchConfig.challengeDays.map((item) => (
                <div
                  key={item.day}
                  className={item.isLast ? 'day last' : 'day'}
                >
                  <div>
                    <div className="n">{item.day}</div>
                    <div className="d">{item.date}</div>
                  </div>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                </div>
              ))}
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
            <h2>Como participar</h2>
            <div className="grid steps">
              <div className="card step">
                <span className="num">1</span>
                <b>Faça sua inscrição</b>
                Nome e WhatsApp, aqui nesta página. Leva menos de um minuto.
              </div>
              <div className="card step">
                <span className="num">2</span>
                <b>Entre no grupo</b>
                Depois do cadastro aparece o link do grupo do desafio no
                WhatsApp. É lá que chegam os lembretes e os links das lives.
              </div>
              <div className="card step">
                <span className="num">3</span>
                <b>Assista e pratique</b>
                Participe da live do dia e mande seu áudio no grupo com a
                tarefa.
              </div>
            </div>
            {hasLiveInfo ? (
              <div className="info">
                {launchConfig.offer.livePlatform ? (
                  <span>Onde são as lives: {launchConfig.offer.livePlatform}</span>
                ) : null}
                {launchConfig.offer.recordingPolicy ? (
                  <span>
                    As lives ficam gravadas?{' '}
                    {launchConfig.offer.recordingPolicy}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>

        <section className="band">
          <div className="wrap">
            <div className="prof">
              <PhotoFrame
                url={launchConfig.media.teacherBioPhotoUrl}
                alt={launchConfig.teacher.name}
                tag={launchConfig.teacher.name}
              />
              <div>
                <h2>Quem vai te acompanhar</h2>
                <p className="lead">{launchConfig.teacher.bio}</p>
                <p style={{ marginTop: 10 }}>{launchConfig.teacher.bioClosing}</p>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    margin: '14px 0',
                  }}
                >
                  {launchConfig.teacher.credentials.map((cred) => (
                    <span
                      key={cred}
                      className="pill"
                      style={{
                        background: '#fff',
                        color: 'var(--navy)',
                        border: '2px solid var(--navy)',
                      }}
                    >
                      {cred}
                    </span>
                  ))}
                </div>
                <p className="muted" style={{ fontSize: 15, marginBottom: 0 }}>
                  {launchConfig.teacher.fullName} · No Instagram,{' '}
                  <a
                    href={launchConfig.teacher.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {launchConfig.teacher.instagram}
                  </a>
                  .
                </p>
              </div>
            </div>
            <div className="grid method" style={{ marginTop: 28 }}>
              <div className="card">
                <span className="n">1</span>
                <b>Base simples</b>A estrutura das frases, para começar a
                produzir sem travar.
              </div>
              <div className="card">
                <span className="n">2</span>
                <b>Inglês em ação</b>
                Treinos de fala e escrita com situações reais do dia a dia.
              </div>
              <div className="card">
                <span className="n">3</span>
                <b>Evolução contínua</b>
                Do básico ao avançado, com um caminho claro.
              </div>
            </div>
          </div>
        </section>

        {launchConfig.testimonials.challenge.length > 0 ? (
          <section className="band" style={{ paddingTop: 0 }}>
            <div className="wrap">
              <h2>Quem já destravou com o Luigi</h2>
              <TestimonialsGrid
                items={launchConfig.testimonials.challenge}
                count={3}
              />
            </div>
          </section>
        ) : null}

        <section className="offer band">
          <div className="wrap">
            <div>
              <span
                className="pill"
                style={{ background: 'var(--yel)', color: 'var(--navy)' }}
              >
                No último dia do desafio
              </span>
              <h2 style={{ marginTop: 16 }}>
                Abrem as matrículas da turma ao vivo
              </h2>
              <p className="lead">
                Na live do dia 5, o Luigi apresenta a turma de Básico 1 do Inglês
                Descomplicado, que começa em {launchConfig.dates.cohortStartFull}
                . Quem participou do desafio recebe uma condição especial de
                lançamento. Quem está na Lista VIP tem 24 horas de prioridade.
              </p>
              <ul>
                <li>Aulas ao vivo com o Luigi, em turma por nível</li>
                {launchConfig.offer.recordingPolicy ? (
                  <li>{launchConfig.offer.recordingPolicy}</li>
                ) : null}
                {launchConfig.offer.bonuses ? (
                  <li>{launchConfig.offer.bonuses}</li>
                ) : null}
              </ul>
              <div className="cal">
                <div>
                  <small>Matrículas abrem</small>
                  <b>{launchConfig.dates.enrollmentOpen}</b>
                </div>
                <div>
                  <small>Condição especial até</small>
                  <b>{launchConfig.dates.enrollmentDeadline}</b>
                </div>
                <div>
                  <small>Início da turma</small>
                  <b>{launchConfig.dates.cohortStart}</b>
                </div>
              </div>
            </div>

            <div className="box">
              {runtime.showPriceOnChallenge ? (
                <dl>
                  <dt>Investimento</dt>
                  <dd>
                    {formatBrl(runtime.offerPriceNumeric)} pelos{' '}
                    {launchConfig.offer.durationMonths} meses de turma, o
                    equivalente a{' '}
                    {formatBrl(
                      Math.round(
                        runtime.offerPriceNumeric /
                          launchConfig.offer.durationMonths
                      )
                    )}{' '}
                    por mês.
                  </dd>
                  {runtime.offerInstallmentText ? (
                    <>
                      <dt>Parcelamento</dt>
                      <dd>{runtime.offerInstallmentText}</dd>
                    </>
                  ) : null}
                  <dt>Vagas</dt>
                  <dd>
                    {launchConfig.offer.cohortName}, com vagas limitadas de
                    verdade ({runtime.totalSeats} vagas). Alunos de outros
                    níveis entram na lista da próxima turma do seu nível.
                  </dd>
                  {launchConfig.offer.classSchedule ? (
                    <>
                      <dt>Dias e horários das aulas</dt>
                      <dd>{launchConfig.offer.classSchedule}</dd>
                    </>
                  ) : null}
                  {launchConfig.offer.guarantee ? (
                    <>
                      <dt>Garantia</dt>
                      <dd>{launchConfig.offer.guarantee}</dd>
                    </>
                  ) : null}
                </dl>
              ) : (
                <>
                  <dl>
                    <dt>Vagas</dt>
                    <dd>
                      {launchConfig.offer.cohortName}, com vagas limitadas de
                      verdade ({runtime.totalSeats} vagas). Alunos de outros
                      níveis entram na lista da próxima turma do seu nível.
                    </dd>
                    <dt>Duração</dt>
                    <dd>
                      {launchConfig.offer.durationMonths} meses de aulas ao vivo
                      com o Luigi.
                    </dd>
                    {launchConfig.offer.classSchedule ? (
                      <>
                        <dt>Dias e horários das aulas</dt>
                        <dd>{launchConfig.offer.classSchedule}</dd>
                      </>
                    ) : null}
                    {launchConfig.offer.guarantee ? (
                      <>
                        <dt>Garantia</dt>
                        <dd>{launchConfig.offer.guarantee}</dd>
                      </>
                    ) : null}
                  </dl>
                  <p className="small" style={{ margin: '18px 0 0' }}>
                    Os valores e a condição especial de lançamento serão
                    revelados na live do dia 5 (
                    {launchConfig.dates.enrollmentOpenFull}).
                  </p>
                </>
              )}
            </div>
          </div>
        </section>

        <section className="band form-band" id="desafio-inscricao">
          <div className="wrap">
            <div>
              <h2>Garanta seu lugar no desafio</h2>
              <p className="lead">
                Cinco dias, cinco lives e um grupo para praticar. Faça a
                inscrição e entre no grupo para receber o link da primeira aula.
              </p>
              <p
                className="hand"
                style={{
                  fontSize: 34,
                  color: 'var(--red)',
                  lineHeight: 1.15,
                  marginTop: 18,
                }}
              >
                Small phrases, big results!
              </p>
            </div>
            <ChallengeForm supportWhatsapp={runtime.supportWhatsapp} />
          </div>
        </section>

        <section className="band">
          <div className="wrap faq">
            <h2>Perguntas frequentes</h2>
            <FaqAccordion
              items={applyInstallmentText(
                launchConfig.faqs.challenge,
                runtime.offerInstallmentText
              )}
              showPrice={runtime.showPriceOnChallenge}
            />
          </div>
        </section>

        <section className="final band">
          <div className="wrap">
            <h2>Comece 2027 falando inglês</h2>
            <p className="lead" style={{ margin: '0 auto 24px' }}>
              De {launchConfig.dates.challengeRange}, ao vivo e de graça, com o{' '}
              {launchConfig.teacher.name}.
            </p>
            <a className="btn" href="#desafio-inscricao">
              Quero participar do desafio
            </a>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
