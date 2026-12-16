import type { Metadata } from 'next';
import Link from 'next/link';
import { launchConfig, type LaunchPhase } from '@/config/launch';
import { buildRouteMetadata } from '@/lib/metadata';
import { getRuntimeSettings } from '@/lib/runtime-settings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildRouteMetadata({
  title: 'Links · Prof. Luigi · Inglês Descomplicado',
  description:
    'Links oficiais do Prof. Luigi e do Inglês Descomplicado: desafio gratuito, matrícula na turma ao vivo, atendimento no WhatsApp e depoimentos.',
});

interface BioAction {
  href: string;
  label: string;
  external?: boolean;
}

function getPrimaryBioAction(launchPhase: LaunchPhase): BioAction {
  if (launchPhase === 'matricula') {
    return {
      href: '/matricula?utm_source=instagram&utm_medium=bio&utm_campaign=matricula_bio',
      label: 'Matrículas abertas · Turma Básico 1',
    };
  }

  if (launchPhase === 'encerrado') {
    const freeClassUrl = launchConfig.links.freeClassUrl?.trim();
    if (freeClassUrl) {
      return {
        href: freeClassUrl,
        label: 'Aula gratuita · Assista agora',
        external: true,
      };
    }
    return {
      href: '/encerrado?utm_source=instagram&utm_medium=bio&utm_campaign=lista_espera_bio',
      label: 'Lista de espera · Próxima turma',
    };
  }

  return {
    href: '/?utm_source=instagram&utm_medium=bio&utm_campaign=desafio_bio',
    label: `Desafio gratuito · ${launchConfig.dates.challengeRange}`,
  };
}

/**
 * Mobile-first Instagram bio links page (`/links`) adapting its primary CTA
 * to the current launch phase with UTM attribution.
 */
export default async function LinksPage() {
  const runtime = await getRuntimeSettings();
  const primaryAction = getPrimaryBioAction(runtime.launchPhase);
  const avatarUrl = launchConfig.media.teacherAvatarUrl?.trim() || null;
  const supportWhatsapp = runtime.supportWhatsapp.trim();
  const hasTestimonials = launchConfig.testimonials.enrollment.length > 0;

  return (
    <main>
      <section className="hero band" style={{ minHeight: '100vh' }}>
        <div className="wrap" style={{ display: 'block' }}>
          <div className="linkbio center">
            {avatarUrl ? (
              <div className="avatar" style={{ overflow: 'hidden', padding: 0 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarUrl}
                  alt={launchConfig.teacher.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
            ) : (
              <div className="avatar">{launchConfig.teacher.name}</div>
            )}

            <div>
              <h1 style={{ fontSize: 'clamp(38px, 8vw, 52px)', margin: 0 }}>
                {launchConfig.teacher.name}
              </h1>
              <p
                className="hand"
                style={{ fontSize: 30, color: 'var(--yel)', margin: 0 }}
              >
                {launchConfig.brand.name}
              </p>
              <p style={{ margin: '6px 0 0' }}>
                {launchConfig.teacher.shortBio}
              </p>
            </div>

            {primaryAction.external ? (
              <a
                className="btn"
                href={primaryAction.href}
                target="_blank"
                rel="noopener noreferrer"
                style={{ border: '2px solid #fff' }}
              >
                {primaryAction.label}
              </a>
            ) : (
              <Link
                className="btn"
                href={primaryAction.href}
                style={{ border: '2px solid #fff' }}
              >
                {primaryAction.label}
              </Link>
            )}

            <Link
              className="btn alt"
              href="/matricula?utm_source=instagram&utm_medium=bio&utm_campaign=conheca_curso"
            >
              Conheça o curso
            </Link>

            {supportWhatsapp ? (
              <a
                className="btn wa"
                href={supportWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
              >
                <i aria-hidden="true" />
                Fale comigo no WhatsApp
              </a>
            ) : null}

            {hasTestimonials ? (
              <Link
                className="btn alt"
                href="/matricula?utm_source=instagram&utm_medium=bio&utm_campaign=depoimentos#matricula-quotes"
              >
                Depoimentos de alunos
              </Link>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
