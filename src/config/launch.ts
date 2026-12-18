export type LaunchPhase = 'desafio' | 'matricula' | 'encerrado';

export interface RuntimeSettings {
  launchPhase: LaunchPhase;
  showPriceOnChallenge: boolean;
  allowCheckoutDuringChallenge: boolean;
  redirectEnrollmentWhenClosed: boolean;
  filledSeats: number | null;
  totalSeats: number;
  offerPriceNumeric: number;
  offerInstallmentText: string | null;
  challengeWhatsappGroup: string;
  cohortWhatsappGroup: string;
  supportWhatsapp: string;
  kiwifyCheckoutUrl: string;
  showReviewBar: boolean;
}

export interface ChallengeDay {
  day: string;
  date: string;
  shortDate: string;
  title: string;
  description: string;
  agendaTitle: string;
  isLast?: boolean;
}

export interface LevelCard {
  id: string;
  color: string;
  name: string;
  subtitle: string;
  topics: string[];
  badge?: string;
  highlighted?: boolean;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  city: string;
  quote: string;
  avatarUrl?: string | null;
  videoUrl?: string | null;
}

export interface FaqItem {
  question: string;
  answer: string | null;
  priceHiddenAnswer?: string;
}

export interface TimelineResults {
  days30: string;
  days90: string;
  days180: string;
}

export const launchConfig = {
  brand: {
    name: 'Inglês Descomplicado',
    copyright: '© 2027 Inglês Descomplicado · Prof. Luigi',
    siteTitle: 'Inglês Descomplicado · Prof. Luigi',
    siteDescription:
      'Desafio gratuito ao vivo de 5 dias e turma ao vivo de inglês para trabalho, viagens e confiança ao falar, com o Prof. Luigi.',
  },
  teacher: {
    name: 'Prof. Luigi',
    fullName: 'Luiz Tricarico',
    instagram: '@cursoinglesdescomplicado',
    instagramUrl: 'https://instagram.com/cursoinglesdescomplicado',
    experience: '+23 anos ensinando',
    bio: 'Luiz Tricarico (Prof. Luigi) ensina inglês há mais de 23 anos com uma missão clara: tornar o aprendizado prático, leve e eficiente. Formado pelo CCAA e certificado pelo TOEIC, leva para cada aula experiências reais vividas em viagens por diferentes países — ajudando adultos a usar o inglês com segurança no trabalho, em entrevistas, viagens, certificações, intercâmbio e crescimento pessoal.',
    bioClosing:
      'Aprender um novo idioma vai muito além da sala de aula: conecta pessoas, culturas e oportunidades.',
    credentials: [
      '+23 anos ensinando',
      'Formado pelo CCAA',
      'Certificação TOEIC',
      'Vivência internacional',
    ] as readonly string[],
    shortBio:
      'Formado pelo CCAA · Certificado TOEIC · +23 anos destravando inglês para trabalho e viagens',
  },
  dates: {
    challengeRange: '14 a 18 de dezembro',
    challengeShort: '14 a 18 dez',
    challengeTime: 'Às 20h, horário de Brasília',
    challengeWeekdays: 'Seg a sex',
    preLaunchWeek: 'semana de 18 a 24 de janeiro',
    enrollmentOpen: '29 jan',
    enrollmentOpenFull: '29 de janeiro',
    enrollmentDeadline: '31 dez · 23h59',
    enrollmentDeadlineFull: '31 de dezembro, 23h59',
    cohortWelcome: '13 e 14 fev',
    cohortStart: '11 jan',
    cohortStartFull: '11 de janeiro',
    cohortStartWeekday: 'segunda-feira, 11 de janeiro',
    nextCohort: 'depois da Páscoa',
  },
  challengeDays: [
    {
      day: 'Dia 1',
      date: 'Seg, 14 de dezembro',
      shortDate: 'Seg 14/dez',
      title: 'How to introduce yourself in English? (Como se apresentar em inglês?)',
      description:
        'Como se apresentar em inglês com naturalidade em reuniões, entrevistas e viagens, sem travar nas primeiras frases.',
      agendaTitle: 'How to introduce yourself in English? (Como se apresentar em inglês?)',
    },
    {
      day: 'Dia 2',
      date: 'Ter, 15 de dezembro',
      shortDate: 'Ter 15/dez',
      title: 'The WH questions (As perguntas com WH)',
      description:
        'Como fazer e responder perguntas com What, Where, When, Who, Why e How no dia a dia sem traduzir palavra por palavra.',
      agendaTitle: 'The WH questions (As perguntas com WH)',
    },
    {
      day: 'Dia 3',
      date: 'Qua, 16 de dezembro',
      shortDate: 'Qua 16/dez',
      title:
        'English for travel: airport, hotel and transport (Inglês para viagem: aeroporto, hotel e transporte)',
      description:
        'As frases essenciais para se virar no aeroporto, fazer check-in no hotel e usar transporte em viagens internacionais.',
      agendaTitle:
        'English for travel: airport, hotel and transport (Inglês para viagem)',
    },
    {
      day: 'Dia 4',
      date: 'Qui, 17 de dezembro',
      shortDate: 'Qui 17/dez',
      title: 'Restaurant and shopping (Como pedir comida, preço e tamanho)',
      description:
        'Situações práticas de restaurante e compras: como pedir comida, perguntar preços e escolher tamanhos com confiança.',
      agendaTitle: 'Restaurant and shopping (Como pedir comida, preço e tamanho)',
    },
    {
      day: 'Dia 5',
      date: 'Sex, 18 de dezembro',
      shortDate: 'Sex 18/dez',
      title:
        'Ending: CineTeach, Books & a class with CineTeach (Encerramento: CineTeach, livros e aula prática)',
      description:
        'Encerramento especial apresentando o CineTeach, livros recomendados e uma aula prática com CineTeach, além da abertura das matrículas da próxima turma.',
      agendaTitle:
        'Ending: CineTeach, Books & a class with CineTeach (Encerramento)',
      isLast: true,
    },
  ] satisfies ChallengeDay[],
  levels: [
    {
      id: 'basico',
      color: '#1FA971',
      name: 'Básico',
      subtitle: 'Fundação e destravamento',
      topics: [
        'Verb to be',
        'Present Continuous',
        'Frases rápidas: perguntar, responder, negar',
      ],
      badge: 'Turma aberta agora',
      highlighted: true,
    },
    {
      id: 'intermediario',
      color: '#1F4FD8',
      name: 'Intermediário',
      subtitle: 'Rotina, clareza e comunicação',
      topics: [
        'Simple Present e Simple Past',
        'Perguntas e negativas com do, does e did',
        'Vocabulário para trabalho e viagens',
      ],
      highlighted: false,
    },
    {
      id: 'avancado',
      color: '#FFC83D',
      name: 'Avançado',
      subtitle: 'Fluência funcional e refinamento',
      topics: [
        'Estruturas avançadas, sem complicar',
        'Speaking: reuniões e apresentações',
        'Writing: e-mails e textos com clareza',
      ],
      highlighted: false,
    },
    {
      id: 'certificacao',
      color: '#0B1B3F',
      name: 'Certificação',
      subtitle: 'Trilha TOEIC, TOEFL e IELTS',
      topics: [
        'Plano de estudo e rotina',
        'Simulados e mapa de evolução',
        'Estratégia por objetivo',
      ],
      highlighted: false,
    },
  ] satisfies LevelCard[],
  offer: {
    cohortName: 'Turma Básico 1',
    durationMonths: 6,
    priceNumeric: 1182,
    priceFormatted: 'R$ 1.182',
    monthlyEquivalent: 'R$ 197',
    installmentText:
      'Pagamento pela Kiwify: cartão em até 12x (com os juros do parcelamento do cartão).' as string | null,
    paymentMethodsNote: null as string | null,
    recordingPolicy: null as string | null,
    classSchedule: null as string | null,
    livePlatform: null as string | null,
    bonuses: null as string | null,
    guarantee:
      'Garantia de aprendizado do Básico 1 do inglês em 6 meses.' as string | null,
    oldMonthlyPrice: 399,
    oldTotalPrice: 2394,
    certificate: null as string | null,
    timelineResults: null as TimelineResults | null,
    filledSeats: null as number | null,
    totalSeats: 30,
  },
  links: {
    challengeWhatsappGroup: '',
    cohortWhatsappGroup: '',
    supportWhatsapp: '',
    supportWhatsappNumber: null as string | null,
    kiwifyCheckoutUrl: 'https://pay.kiwify.com.br/8nQ3Yp9',
    freeClassUrl: null as string | null,
  },
  media: {
    teacherHeroPhotoUrl: '/images/prof-luigi.jpg' as string | null,
    teacherBioPhotoUrl: '/images/prof-luigi.jpg' as string | null,
    teacherAvatarUrl: '/images/prof-luigi.jpg' as string | null,
    welcomeVideoUrl: '/videos/obrigado-boas-vindas.mp4' as string | null,
    enrollmentVideoUrl: null as string | null,
    studentAreaVideoUrl: null as string | null,
    postPurchaseVideoUrl: null as string | null,
  },
  testimonials: {
    challenge: [] as Testimonial[],
    enrollment: [] as Testimonial[],
  },
  faqs: {
    challenge: [
      {
        question: 'O desafio é gratuito mesmo?',
        answer:
          'Sim. As cinco lives e o grupo do WhatsApp são gratuitos. No último dia, o Luigi apresenta a turma paga, e você decide se quer entrar.',
      },
      {
        question: 'Preciso ter algum nível de inglês?',
        answer:
          'Não. O desafio é para quem está no básico ou travou nele. Se você já está num nível mais avançado, também aproveita, e avisamos quando abrir a turma do seu nível.',
      },
      {
        question: 'Em que horário são as lives?',
        answer:
          'Às 20h, horário de Brasília, de segunda a sexta. Cada live tem de 30 a 40 minutos.',
      },
      {
        question: 'Onde as lives acontecem?',
        answer: 'O link de cada live chega no grupo do WhatsApp.',
      },
      {
        question: 'E se eu perder uma live?',
        answer: null,
      },
      {
        question: 'Como é a tarefa de cada dia?',
        answer:
          'Depois de cada live, você grava um áudio curto no grupo praticando o que viu na aula.',
      },
      {
        question: 'Vou receber mensagens demais?',
        answer:
          'Você recebe os lembretes do desafio e o aviso da abertura da turma. Pode sair do grupo quando quiser.',
      },
      {
        question: 'Quando abre a turma e quanto custa?',
        answer:
          'As matrículas abrem no fim da live de 29 de janeiro, com condição especial até 31 de dezembro às 23h59. A turma de Básico 1 começa em 11 de janeiro e dura 6 meses, por R$ 1.182.{{parcelamento}}',
        priceHiddenAnswer:
          'As matrículas abrem no fim da live de 29 de janeiro, com condição especial até 31 de dezembro às 23h59. Os valores e a condição especial serão apresentados na live do Dia 5.',
      },
    ] satisfies FaqItem[],
    enrollment: [
      {
        question: 'Quanto tempo por dia eu preciso?',
        answer: null,
      },
      {
        question: 'Preciso ter algum nível?',
        answer:
          'Esta turma é de Básico 1, para quem nunca estudou ou travou no começo. Se você já está em outro nível, entre na lista de espera da sua turma. Na dúvida, o Luigi indica o seu nível pelo WhatsApp.',
      },
      {
        question: 'Por quanto tempo tenho acesso?',
        answer: 'A turma dura 6 meses, de 11 de janeiro em diante.',
      },
      {
        question: 'Tem certificado?',
        answer: null,
      },
      {
        question: 'Como funcionam as aulas ao vivo?',
        answer: 'As aulas são ao vivo, em turma, com o Luigi.',
      },
      {
        question: 'Quais são as formas de pagamento?',
        answer: 'Pela Kiwify.{{parcelamento}}',
      },
      {
        question: 'Como funciona o suporte?',
        answer: 'Você tem o grupo da turma no WhatsApp para dúvidas entre as aulas.',
      },
      {
        question: 'Como peço reembolso?',
        answer: null,
      },
    ] satisfies FaqItem[],
  },
  legal: {
    controllerName: null as string | null,
    documentId: null as string | null,
    contactEmail: null as string | null,
    updatedAt: null as string | null,
    paymentPlatformName: 'Kiwify' as string | null,
    servicesList: null as string | null,
    retentionPeriod: null as string | null,
  },
  flags: {
    showPriceOnChallenge: false,
    allowCheckoutDuringChallenge: false,
    redirectEnrollmentWhenClosed: true,
  },
  analytics: {
    fireMetaPurchaseOnWelcome: false,
  },
} as const;

const VALID_LAUNCH_PHASES: readonly LaunchPhase[] = [
  'desafio',
  'matricula',
  'encerrado',
];

function parseLaunchPhase(value: string | undefined): LaunchPhase {
  if (value && (VALID_LAUNCH_PHASES as readonly string[]).includes(value)) {
    return value as LaunchPhase;
  }
  return 'desafio';
}

/**
 * Formats an integer BRL amount consistently across server and client renders.
 */
export function formatBrl(amount: number): string {
  return `R$ ${Math.round(amount).toLocaleString('pt-BR')}`;
}

/**
 * Returns default runtime settings derived from environment variables and launchConfig.
 */
export function getDefaultRuntimeSettings(): RuntimeSettings {
  return {
    launchPhase: parseLaunchPhase(process.env.NEXT_PUBLIC_LAUNCH_PHASE),
    showPriceOnChallenge: launchConfig.flags.showPriceOnChallenge,
    allowCheckoutDuringChallenge: launchConfig.flags.allowCheckoutDuringChallenge,
    redirectEnrollmentWhenClosed: launchConfig.flags.redirectEnrollmentWhenClosed,
    filledSeats: launchConfig.offer.filledSeats,
    totalSeats: launchConfig.offer.totalSeats,
    offerPriceNumeric: launchConfig.offer.priceNumeric,
    offerInstallmentText: launchConfig.offer.installmentText,
    challengeWhatsappGroup: launchConfig.links.challengeWhatsappGroup,
    cohortWhatsappGroup: launchConfig.links.cohortWhatsappGroup,
    supportWhatsapp: launchConfig.links.supportWhatsapp,
    kiwifyCheckoutUrl: launchConfig.links.kiwifyCheckoutUrl,
    showReviewBar: process.env.NEXT_PUBLIC_SHOW_REVIEW_BAR === 'true',
  };
}

/**
 * Replaces the {{parcelamento}} token in FAQ answers with the installment text
 * configured in the admin panel (or removes it when empty).
 */
export function applyInstallmentText(
  items: FaqItem[],
  installmentText: string | null
): FaqItem[] {
  const text = installmentText?.trim() ?? '';
  const replacement = text
    ? ' ' + (/[.!?]$/.test(text) ? text : text + '.')
    : '';
  const apply = (value: string | null | undefined) =>
    typeof value === 'string'
      ? value.replace('{{parcelamento}}', () => replacement)
      : value;
  return items.map((item) => ({
    ...item,
    answer: apply(item.answer) ?? null,
    priceHiddenAnswer: apply(item.priceHiddenAnswer) ?? undefined,
  }));
}
