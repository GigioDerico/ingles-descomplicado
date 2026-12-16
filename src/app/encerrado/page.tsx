import type { Metadata } from 'next';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { WaitlistForm } from '@/components/WaitlistForm';
import { launchConfig } from '@/config/launch';
import { buildRouteMetadata } from '@/lib/metadata';
import { getRuntimeSettings } from '@/lib/runtime-settings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildRouteMetadata({
  title: 'Matrículas encerradas · Inglês Descomplicado',
  description:
    'As matrículas da Turma Básico 1 estão encerradas. Entre na lista de espera para receber aviso com prioridade quando a próxima turma abrir.',
});

/**
 * Closed-enrollment waitlist page (`/encerrado`) allowing prospective students
 * to register for the next cohort opening via WhatsApp.
 */
export default async function EncerradoPage() {
  const runtime = await getRuntimeSettings();

  return (
    <>
      <Header />

      <main>
        <section className="hero band">
          <div className="wrap">
            <div>
              <span
                className="pill"
                style={{ background: 'var(--yel)', color: 'var(--navy)' }}
              >
                {launchConfig.offer.cohortName} de fevereiro
              </span>
              <h1>
                As matrículas <span className="mark">fecharam</span>
              </h1>
              <p className="lead">
                A condição de lançamento terminou em 4 de fevereiro, ou as vagas
                da turma acabaram antes. Como as aulas são ao vivo, o número de
                alunos por turma é limitado.
              </p>
              <p className="lead">
                A próxima turma abre {launchConfig.dates.nextCohort}. Entre na
                lista e receba o aviso antes de todo mundo, com prioridade e
                condição especial.
              </p>
            </div>

            <WaitlistForm supportWhatsapp={runtime.supportWhatsapp} />
          </div>
        </section>

        <section className="band">
          <div className="wrap narrow center">
            <h2>Enquanto isso, continue praticando</h2>
            <p className="lead" style={{ marginInline: 'auto' }}>
              O Luigi posta dicas toda semana no Instagram,{' '}
              <a
                href={launchConfig.teacher.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {launchConfig.teacher.instagram}
              </a>
              .
            </p>
            <p className="hand" style={{ fontSize: 36, color: 'var(--red)' }}>
              Practice makes perfect!
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
