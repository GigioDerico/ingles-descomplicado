# Especificação de Design — Funil de Lançamento Inglês Descomplicado

**Data:** 2026-12-15  
**Autor:** Especificação baseada em `ingles-descomplicado-paginas.txt` e no schema do Twenty CRM  
**Status:** Aprovada

---

## 1. Intenção e Contexto

Transformar o protótipo HTML/CSS/JS único (`ingles-descomplicado-paginas.txt`) em uma aplicação web de produção construída com **Next.js (App Router) + TypeScript**, pronta para deploy na **Vercel** e integrada ao **Twenty CRM** (`https://ingles-descomplicado.crm.derico.dev`).

O site atende ao funil completo do lançamento de janeiro/fevereiro de 2027 do curso **Inglês Descomplicado (Prof. Luigi)**:
- Captação de leads para o desafio gratuito ao vivo de 5 dias (25 a 29 de janeiro, às 19h);
- Onboarding imediato para o grupo de WhatsApp do desafio;
- Página de vendas da turma de Básico 1 (matrículas até 4 de fevereiro, início em 15 de fevereiro);
- Boas-vindas pós-compra (redirecionamento da Kiwify);
- Lista de espera pós-encerramento;
- Página de links da bio do Instagram (`@cursoinglesdescomplicado`);
- Política de privacidade em conformidade com a LGPD (Lei 13.709/2018).

---

## 2. Objetivos, Não-objetivos e Anti-objetivos

### Objetivos
- **Fidelidade visual:** reproduzir integralmente o sistema visual do protótipo:
  - Fontes via `next/font/google`: `Anton` (títulos uppercase, peso 400), `Figtree` (corpo e UI, pesos 400–800) e `Caveat` (expressões manuscritas em inglês, pesos 600–700).
  - Paleta exata: Navy `#0B1B3F`, Red `#D72638`, Red Dark `#8E1424`, Blue `#1F4FD8`, Yellow `#FFC83D`, Green `#1FA971`, Paper `#F6F3EC`, Gray `#5B6784`.
  - Linguagem de componentes: cards com borda `2px solid #0B1B3F` e cantos arredondados (`16px`/`24px`), sombras sólidas deslocadas (`6px 6px 0` / `8px 8px 0`), botões em formato pill com efeito 3D (`box-shadow: 0 4px 0`), tags de marca-texto amarelo (`.mark`) e blocos de foto/vídeo com padrão listrado e badges inclinados.
- **7 rotas dedicadas** com metadata, título, descrição e OpenGraph próprios: `/`, `/obrigado`, `/matricula`, `/boas-vindas`, `/encerrado`, `/links`, `/privacidade`.
- **Captura segura de leads no servidor:** Route Handler `POST /api/leads` que valida entradas, captura UTMs e envia para a API REST do Twenty CRM (`/rest/people`), com deduplicação por telefone e fallback por e-mail.
- **Configuração centralizada:** todos os dados mutáveis e pendências de conteúdo/operação ficam em `src/config/launch.ts` (links de WhatsApp e Kiwify, datas, valores, parcelas, número de vagas, horários, depoimentos, mídias, controlador LGPD), permitindo atualização antes e durante o lançamento sem editar componentes.
- **Rastreamento condicionado à LGPD:** Meta Pixel e Google Analytics 4 (GA4) carregados apenas após consentimento explícito no banner de cookies.

### Não-objetivos
- Área do aluno / LMS próprio (as aulas e gravações ocorrem em plataforma externa configurável).
- Checkout próprio ou processamento de pagamento (permanece na Kiwify).
- CMS completo ou banco de dados de conteúdo/alunos (há apenas uma página operacional `/admin` leve protegida por senha para chaves ao vivo do lançamento).
- Webhook automático da Kiwify para registrar compras no Twenty CRM neste estágio.
- Criação automática de registros `Opportunity` no Twenty CRM (o funil de matrículas do workspace está vazio e destina-se apenas à etapa pós-aula experimental).

### Anti-objetivos
- **Nunca expor `TWENTY_API_KEY` ou URLs internas administrativas no código client-side.**
- **Nunca exibir elementos de rascunho em produção** — barra amarela de troca de página (`.switch`), tags `.pend` e seções `.todo` não devem aparecer quando o modo de revisão estiver desligado.
- **Nunca silenciar falhas de integração** — se o envio para o Twenty falhar em produção, o formulário deve informar o erro ao usuário e oferecer contato direto pelo WhatsApp, sem redirecionar para `/obrigado` nem exibir sucesso falso.

---

## 3. Abordagens Consideradas

| Abordagem | Prós | Contras | Decisão |
|---|---|---|---|
| **A. Next.js (App Router) + TypeScript** | Deploy zero-config na Vercel; Route Handler `/api/leads` nativa no mesmo projeto; `next/font/google` e `next/image` nativos; base pronta para futuras integrações (webhook Kiwify, vagas em tempo real). | Carrega runtime mínimo do React no cliente. | **Escolhida** |
| **B. Astro + `@astrojs/vercel`** | Zero JS em páginas estáticas; HTML mais enxuto em conexões móveis. | Exige adapter para o endpoint server-side e adiciona atrito caso o funil ganhe fluxos interativos (quiz de nível, checkout customizado). | Descartada |
| **C. HTML/CSS/JS estático puro** | Zero build, cópia direta do rascunho. | Sem backend para proteger `TWENTY_API_KEY`; exigiria hospedar função serverless separada. | Descartada |

---

## 4. Arquitetura e Mapa das 7 Rotas

### 4.1 Estrutura de Rotas

| Rota | Página | Header / Footer padrão | Eventos de Analytics |
|---|---|---|---|
| `/` | Inscrição no Desafio (5 dias) | Sim (logo + botão âncora `#desafio-inscricao`) | PageView |
| `/obrigado` | Obrigado (pós-inscrição no desafio) | Sim (só logo no header) | `Lead` ao carregar; clique no grupo WhatsApp |
| `/matricula` | Página de vendas (Turma Básico 1) | Sim (logo + botão âncora `#matricula-oferta`) | `ViewContent` ao carregar; `InitiateCheckout` (clique Kiwify); `Contact` (clique WhatsApp) |
| `/boas-vindas` | Boas-vindas pós-compra (redirect Kiwify) | Sim (só logo no header) | `Purchase` (com valor e moeda `BRL`) ao carregar |
| `/encerrado` | Matrículas encerradas / Lista de espera | Sim (só logo no header) | `Lead` (lista de espera) ao concluir formulário |
| `/links` | Links da bio do Instagram (mobile-first) | Não (tela cheia navy centralizada) | Cliques outbound/internos com UTMs |
| `/privacidade` | Política de Privacidade (LGPD) | Sim (logo linkando `/` + footer linkando `/`) | PageView |

### 4.2 Detalhamento por Página

1. **`/` — Inscrição no Desafio**
   - **Hero:** pílula de data (`Desafio gratuito e ao vivo · 25 a 29 de janeiro`), H1 `"Destrave seu inglês em 5 dias"` com `.mark`, subtítulo, 3 chips (`5 lives de 30 a 40 min`, `1 tarefa de áudio por dia`, `Grupo no WhatsApp`), CTA âncora `#desafio-inscricao` e card de foto do professor com selo manuscrito `"+23 anos ensinando"` e ticket lateral (`Seg a sex · 25 a 29 jan · Às 19h, horário de Brasília`).
   - **Seção de Dores:** H2, 3 cards (`Na reunião`, `Na entrevista`, `No aeroporto`) e faixa `.fix` (`I have 30 years.` riscado → `I'm 30 years old.`).
   - **Programação dos 5 dias (`#desafio-programacao`):** 5 cards horizontais (Dia 1 a Dia 5, com Dia 5 em fundo navy e sombra amarela).
   - **Como participar:** 3 passos numerados + faixa informativa (onde acontecem as lives e política de gravação, lidas de `launchConfig`).
   - **Quem vai te acompanhar:** foto do professor, bio, arroba `@cursoinglesdescomplicado` e 3 cards do método (`1. Base simples`, `2. Inglês em ação`, `3. Evolução contínua`).
   - **Depoimentos:** 3 cards de depoimento (alimentados por `launchConfig.testimonials.challenge`, exibindo apenas itens configurados ou placeholders visuais limpos quando ainda não preenchidos).
   - **Prévia da turma ao vivo:** seção navy apresentando a Turma Básico 1 (início 15 de fevereiro), calendário de 3 marcos (`29 jan`, `4 fev · 23h59`, `15 fev`) e box lateral de detalhes.
   - **Formulário de inscrição (`#desafio-inscricao`):** campos `nome` (obrigatório), `whatsapp` (obrigatório, máscara `(XX) XXXXX-XXXX` / `(XX) XXXX-XXXX`, validação 10–11 dígitos), `email` (opcional), `nivel` (obrigatório: `Nunca estudei`, `Básico: sei pouco ou travei no começo`, `Intermediário: me viro, mas travo para falar`, `Avançado`), `obj` (obrigatório: `Trabalho`, `Viagem`, `Certificação (TOEIC, TOEFL, IELTS)`, `Outro`) + campo honeypot oculto. Ao enviar com sucesso para `POST /api/leads`, redireciona via `router.push('/obrigado')`.
   - **FAQ:** 8 perguntas em `<details>/<summary>`.
   - **CTA final + Footer.**

2. **`/obrigado` — Pós-inscrição**
   - **Hero:** badge `"Inscrição recebida"`, H1 `"Falta só 1 passo"`, CTA verde destacado para entrar no grupo do desafio no WhatsApp (`launchConfig.links.challengeWhatsappGroup`), vídeo placeholder/player de boas-vindas (30–60s).
   - **Agenda do desafio:** grid de 5 cards (Dia 1 a Dia 5, Dia 5 destacado em navy).
   - **Enquanto o desafio não começa:** checklist com 3 ações (salvar número oficial, seguir `@cursoinglesdescomplicado`, responder enquete no grupo).
   - **Bloco final (`"See you on Monday!"`) + CTA WhatsApp + Footer.**

3. **`/matricula` — Página de Vendas**
   - **Hero:** pílula `"Turma Básico 1 · matrículas até 4 de fevereiro, 23h59"`, H1 `"Destrave o inglês e fale com confiança"`, 4 chips, 2 CTAs (`#matricula-oferta` e WhatsApp de dúvidas) + vídeo de apresentação da turma (60–90s).
   - **Método em 3 passos:** `1. Base simples`, `2. Inglês em ação`, `3. Evolução contínua`.
   - **Seu caminho, nível a nível:** 4 cards (`Básico`, `Intermediário`, `Avançado`, `Certificação`). *(Ver seção 5 sobre correção do destaque.)*
   - **O que esperar com estudo regular:** 3 cards (`30 dias`, `90 dias`, `180 dias`) com descrições lidas de `launchConfig`.
   - **Quem já destravou (`#matricula-quotes`):** grid com 6 depoimentos de `launchConfig.testimonials.enrollment`.
   - **O que você recebe:** vídeo tour da área do aluno + checklist de 4 benefícios.
   - **Oferta (`#matricula-oferta`):** bloco navy com calendário (`4 fev · 23h59`, `13 e 14 fev`, `15 fev`), bônus e garantia; card branco de preço (`R$ 1.182` pelos 6 meses, equivalente a `R$ 197/mês`, até 12x pela Kiwify), barra de progresso de vagas (exibida apenas quando `launchConfig.offer.filledSeats !== null`), botão principal Kiwify e botão secundário WhatsApp.
   - **FAQ (8 itens) + CTA final + Footer.**

4. **`/boas-vindas` — Pós-compra**
   - **Hero:** badge verde `"Matrícula confirmada"`, H1 `"Bem-vindo à turma"`, botão verde para o grupo exclusivo da turma no WhatsApp (`launchConfig.links.cohortWhatsappGroup`) + vídeo de boas-vindas.
   - **Seus próximos passos:** 4 cards numerados (entrar no grupo da turma, acessar área do aluno, fazer diagnóstico de nível, estar na 1ª aula em 15 de fevereiro).
   - **Calendário até a primeira aula:** `13 e 14 fev` (boas-vindas no grupo) e `15 fev` (primeira aula ao vivo) + aviso do comprovante por e-mail.
   - **Suporte (`"Welcome aboard!"`) + botão WhatsApp de atendimento + Footer.**

5. **`/encerrado` — Matrículas Encerradas**
   - **Hero:** badge `"Turma Básico 1 de fevereiro"`, H1 `"As matrículas fecharam"`, explicação + previsão da próxima turma (`launchConfig.dates.nextCohort`) + formulário de lista de espera (`nome` obrigatório, `nivel` opcional, `whatsapp` obrigatório + honeypot).
   - **Feedback pós-envio:** confirmação inline (`.done`) informando que o contato entrou na lista da próxima turma.
   - **Bloco Instagram (`"Practice makes perfect!"`) + Footer.**

6. **`/links` — Links da Bio**
   - Layout vertical centralizado em fundo navy (`min-height: 100vh`), sem header/footer padrão.
   - Avatar, título do professor, subtítulo `"Inglês Descomplicado"` em `Caveat`, bio curta e 4 botões com parâmetros UTM (`utm_source=instagram&utm_medium=bio&utm_campaign=...`):
     1. **Botão primário dinâmico por `launchPhase`:**
        - `'desafio'` → `"Desafio gratuito · 25 a 29 de janeiro"` → `/`
        - `'matricula'` → `"Matrículas abertas · Turma Básico 1"` → `/matricula`
        - `'encerrado'` → `"Lista de espera · Próxima turma"` → `/encerrado` (ou aula gratuita quando configurado)
     2. `"Conheça o curso"` → `/matricula`
     3. `"Fale comigo no WhatsApp"` → link WhatsApp atendimento
     4. `"Depoimentos de alunos"` → `/matricula#matricula-quotes`

7. **`/privacidade` — Política de Privacidade**
   - Texto completo baseado no rascunho, interpolando automaticamente os campos legais de `launchConfig.legal` (razão social/nome, CPF/CNPJ, e-mail de contato, data de atualização, lista de serviços, prazos de retenção).

---

## 5. Decisões de Design para Inconsistências e Pendências

1. **Exibição do preço na página `/` (Desafio):**
   - *Problema encontrado no rascunho:* a linha 296 afirma *"Os valores aparecem só no dia 5"*, mas o box da turma (linha 290) e o FAQ (linha 795) já mostram `R$ 1.182`.
   - *Decisão:* adicionar a flag `showPriceOnChallenge: boolean` em `src/config/launch.ts` com valor padrão **`false`**. Quando `false`, o box da turma e a resposta do FAQ em `/` informam que a condição especial e os valores serão revelados na live do Dia 5 (29/jan). Para exibir antes, basta mudar para `true`.
2. **Destaque do nível em `/matricula`:**
   - *Problema encontrado no rascunho:* o card **Intermediário** tinha a tag `"Mais escolhido"` e sombra vermelha, enquanto a turma aberta é **Básico 1**.
   - *Decisão:* mover o destaque visual (sombra vermelha + pílula `"Turma aberta agora"`) para o card **Básico**.
3. **Identidade do professor:**
   - Centralizada em `launchConfig.teacher.name` (padrão `"Prof. Luigi"`, facilmente alterável para `"Prof. Luiz Tricarico"`) e `launchConfig.teacher.instagram` (`"@cursoinglesdescomplicado"`).
4. **Controle de fase do lançamento (`launchPhase`):**
   - Valores possíveis: `'desafio' | 'matricula' | 'encerrado'`.
   - O padrão vem de `NEXT_PUBLIC_LAUNCH_PHASE` / `src/config/launch.ts` e pode ser alterado em tempo real via painel `/admin` (`RuntimeSettings`):
     - `'desafio'` (até 29/jan): `/` ativo para inscrição no desafio; `/links` destaca o Desafio; `/matricula` acessível pelo botão `"Conheça o curso"`, exibindo aviso de pré-abertura até 29/jan (com checkout liberado antecipadamente apenas se `allowCheckoutDuringChallenge === true`).
     - `'matricula'` (29/jan a 4/fev): `/` redireciona automaticamente para `/matricula`; `/links` destaca as Matrículas.
     - `'encerrado'` (a partir de 5/fev ou se lotar): `/` e `/matricula` (quando `redirectEnrollmentWhenClosed === true`) redirecionam automaticamente para `/encerrado`; `/links` destaca a Lista de espera.

### 5.1 Painel Operacional (`/admin`) e Persistência

Para operar ajustes ao vivo durante o lançamento sem precisar de Redeploy na Vercel:
- **Rota `/admin`:** página isolada com `robots: { index: false, follow: false }`, protegida por autenticação server-side com `ADMIN_PASSWORD` e cookie assinado por HMAC-SHA256 (`HttpOnly`, `SameSite=Lax`, `Secure` em produção) usando `ADMIN_SESSION_SECRET` e comparação `timingSafeEqual`.
- **Campos editáveis (`RuntimeSettings`):**
  - `launchPhase` (`'desafio' | 'matricula' | 'encerrado'`)
  - `showPriceOnChallenge` (`boolean`)
  - `allowCheckoutDuringChallenge` (`boolean`)
  - `redirectEnrollmentWhenClosed` (`boolean`)
  - `filledSeats` (`number | null`) e `totalSeats` (`number`)
  - `challengeWhatsappGroup`, `cohortWhatsappGroup`, `supportWhatsapp`, `kiwifyCheckoutUrl` (`string`)
  - `showReviewBar` (`boolean`)
- **Persistência:** utiliza **Upstash Redis REST API** (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`, chave `ingles-descomplicado:runtime-settings`) em produção na Vercel, com fallback automático para arquivo local `.data/runtime-settings.json` em desenvolvimento (`NODE_ENV !== 'production'`) e para os padrões de `src/config/launch.ts` caso não esteja configurado (ou se o Redis falhar).
- **Propagação imediata:** ao salvar em `POST /api/admin/settings`, o servidor executa `revalidatePath('/', 'layout')` para atualizar imediatamente todas as páginas públicas sem Redeploy.
5. **Barra de revisão e itens pendentes/mídias (`Minor — decisão explícita de design`):**
   - Variável `NEXT_PUBLIC_SHOW_REVIEW_BAR` (padrão `'false'`). Quando `'true'`, renderiza uma barra amarela fixa no topo com navegação rápida entre as 7 rotas para revisão interna.
   - Nenhum texto `.pend` ou seção `.todo` vai para o HTML renderizado. Fotos e vídeos sem URL real configurada exibem placeholders visuais limpos compatíveis com o layout (sem instruções de "Pendente:" visíveis para o visitante).
   - **Estratégia para campos comerciais/legais não confirmados em `src/config/launch.ts`:** todos os itens pendentes (horários e dias das aulas, plataforma das lives/aulas, política de gravação, valor exato da parcela em 12x, bônus, garantia, certificado, cards de evolução de 30/90/180 dias, respostas pendentes do FAQ e dados do controlador LGPD) são tipados como opcionais/anuláveis (`string | null`). Quando `null`, o bloco, card ou item de FAQ correspondente é **omitido do DOM** (sem caixas vazias nem promessas comerciais/legais não aprovadas no ar); na página `/privacidade`, campos legais ainda `null` exibem texto neutro de fallback sem placeholder de rascunho.

---

## 6. Integração com o Twenty CRM (`POST /api/leads`)

### 6.1 Configuração e Segurança
- Variáveis server-only:
  - `TWENTY_API_URL` (padrão: `https://ingles-descomplicado.crm.derico.dev`)
  - `TWENTY_API_KEY` (token Bearer gerado em *Configurações → Desenvolvedores* no Twenty)
- Flags opcionais server-only para evoluções futuras no schema do Twenty sem alterar código:
  - `TWENTY_ENABLE_UTM_FIELDS` (`'true' | 'false'`, padrão `'false'`): quando `'true'`, envia também os campos `utmSource`, `utmMedium`, `utmCampaign` caso sejam criados no objeto `Person`.
  - `TWENTY_ENABLE_FORM_FIELD` (`'true' | 'false'`, padrão `'false'`): quando `'true'`, envia também o campo `formulario` (`DESAFIO_5_DIAS` / `LISTA_ESPERA`).
  - `TWENTY_ATTACH_NOTE` (`'true' | 'false'`, padrão `'false'`): quando `'true'`, cria uma `Note` + `NoteTarget` vinculada à `Person` com o histórico completo do envio.

### 6.2 Contrato de Entrada (`POST /api/leads`)
Validação estrita com **Zod**:
```ts
{
  formType: 'desafio' | 'lista_espera',
  nome: string,        // obrigatório, trim, mín. 2 caracteres
  whatsapp: string,    // obrigatório, normalizado para dígitos: 10 ou 11 dígitos BR
  email?: string,      // opcional; se não vazio, deve ser e-mail válido
  nivel?: string,      // obrigatório quando formType === 'desafio'; opcional em 'lista_espera'
  objetivo?: string,   // obrigatório quando formType === 'desafio'; opcional em 'lista_espera'
  utms?: {
    source?: string,
    medium?: string,
    campaign?: string,
    content?: string,
    term?: string,
  },
  website?: string,    // honeypot anti-spam
}
```
- Se `website` vier preenchido, a API retorna imediatamente `200 { ok: true }` sem enviar ao CRM.
- Se houver erro de validação, retorna `400 { ok: false, error: string, fieldErrors?: Record<string, string> }`.

### 6.3 Captura de UTMs no Cliente
- Um componente client-side leve (`UtmCapture`) no layout raiz lê `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` da URL atual ao montar e persiste em `sessionStorage` (`id_utms`), preservando a origem inicial durante a navegação dentro do funil (ex.: `/links` → `/` → envio do formulário).

### 6.4 Mapeamento para o Objeto `Person` (`/rest/people`)
Centralizado em `src/config/twenty.ts` para facilitar ajustes caso os valores internos dos enums no Playground REST do Twenty usem outro formato:

- **`name`:** divide `nome.trim()` no primeiro espaço → `{ firstName, lastName }` (`lastName` vazio `""` quando houver apenas um nome).
- **`phones`:** normaliza os 10 ou 11 dígitos BR e configura o formato via `twentyConfig.phoneFormat` (`'national' | 'e164'`, padrão **`'national'`** → `"11999999999"`, alternável para `'e164'` → `"+5511999999999"` em 1 linha caso a instância exija DDI no número):
  ```json
  {
    "primaryPhoneNumber": "11999999999",
    "primaryPhoneCallingCode": "+55",
    "primaryPhoneCountryCode": "BR"
  }
  ```
- **`emails`:** incluído apenas se `email` foi informado:
  ```json
  {
    "primaryEmail": "lead@exemplo.com",
    "additionalEmails": []
  }
  ```
- **`nivelDeIngles` (`SELECT`):**
  - `"Nunca estudei"` → `"INICIANTE"`
  - `"Básico: sei pouco ou travei no começo"` / `"Básico"` → `"BASICO"`
  - `"Intermediário: me viro, mas travo para falar"` / `"Intermediário"` → `"INTERMEDIARIO"`
  - `"Avançado"` → `"AVANCADO"`
  - não informado / desconhecido → `"NAO_SABE"`
- **`objetivo` (`MULTI_SELECT`, array):**
  - `"Trabalho"` → `["TRABALHO_CARREIRA"]`
  - `"Viagem"` → `["VIAGEM"]`
  - `"Certificação (TOEIC, TOEFL, IELTS)"` → `["PROVA_CERTIFICACAO"]`
  - `"Outro"` → `["CONVERSACAO_LAZER"]`
  - não informado → omitido no payload
- **`origem` (`SELECT`):** derivada de `utms.source` (case-insensitive):
  - contém `meta`, `facebook`, `fb`, `fbads` → `"ANUNCIO_META"`
  - contém `google`, `gads`, `adwords` → `"ANUNCIO_GOOGLE"`
  - contém `instagram`, `ig` → `"INSTAGRAM_DIRETO"`
  - fallback → `"SITE_LANDING_PAGE"`
- **`campanha` (`TEXT`):** registra de forma legível o formulário de origem + UTMs disponíveis, garantindo rastreabilidade mesmo sem os campos extras criados no Twenty. Exemplo:
  `[desafio-5-dias] utm_source=instagram | utm_medium=bio | utm_campaign=jan2027`

### 6.5 Deduplicação, Notas e Resiliência (`Minor — decisão explícita de design`)
1. **Busca prévia (`GET /rest/people`):**
   - Usa a sintaxe de filtro REST do Twenty (`field[comparator]:value`):
     - Primeiro consulta por telefone usando os últimos 9–11 dígitos (`?filter=phones.primaryPhoneNumber[ilike]:%${nationalDigits}&limit=5`) para evitar falso negativo caso registros antigos no Twenty tenham sido salvos com ou sem `+55`, confirmando a correspondência exata pelos dígitos finais no servidor.
     - Se não encontrar e `email` tiver sido informado, consulta por `?filter=emails.primaryEmail[eq]:${encodeURIComponent(email)}&limit=1`.
   - O cliente REST lê defensivamente o envelope de resposta do Twenty (`data?.people ?? data ?? []` na listagem e `data?.createPerson ?? data?.updatePerson ?? data` nas mutações).
2. **Upsert:**
   - Se encontrar um registro existente (`id`), executa `PATCH /rest/people/{id}` atualizando os campos informados (preservando dados já existentes quando o novo formulário omitir `email` ou `objetivo`).
   - Se não encontrar, executa `POST /rest/people`.
3. **Notas opcionais (`TWENTY_ATTACH_NOTE=true`):**
   - Cria a nota em `POST /rest/notes` com `{ title, bodyV2: { markdown } }` (ou `body` configurável em `twentyConfig.noteBodyField`) e vincula em `POST /rest/noteTargets` com `{ noteId, personId }` (nome da chave configurável via `twentyConfig.noteTargetPersonField`, padrão `'personId'`).
4. **Modo desenvolvimento sem chave:**
   - Quando `NODE_ENV !== 'production'` e `TWENTY_API_KEY` estiver vazio, loga o payload mapeado no servidor e retorna `200 { ok: true, mode: 'dry-run' }` para permitir testar o fluxo completo localmente.
5. **Falha em produção:**
   - Se `TWENTY_API_KEY` faltar em produção ou a API do Twenty retornar erro/timeout (timeout de 8s), retorna `502 { ok: false, error: 'Não foi possível concluir seu cadastro agora. Tente novamente ou fale com a gente no WhatsApp.' }` e o formulário exibe a mensagem com link direto para o WhatsApp de atendimento.

---

## 7. Analytics, Cookies (LGPD) e Acessibilidade

- **CookieBanner:** barra discreta fixa no rodapé inferior com opções `"Aceitar"` e `"Recusar cookies de medição"`, persistida em `localStorage` (`id_cookie_consent`). Enquanto não aceito, nenhum script de Meta Pixel ou GA4 é injetado.
- **Disparo de eventos (`Minor — decisão explícita de design`):** wrapper `trackEvent(name, params)` que verifica o consentimento e dispara `fbq('track', ...)` (se `NEXT_PUBLIC_META_PIXEL_ID` estiver definido) e `gtag('event', ...)` (se `NEXT_PUBLIC_GA4_ID` estiver definido).
- **Prevenção de duplicidade de `Purchase` em `/boas-vindas`:** conforme o rascunho prevê integração nativa da plataforma de pagamento para o Pixel, `launchConfig.analytics.fireMetaPurchaseOnWelcome` fica `false` por padrão (evitando contagem dupla com a Kiwify) e `GA4 purchase` lê `transaction_id`/`order_id` (e `value`, quando presente) da query string e usa guarda em `sessionStorage` por sessão/ID para evitar disparo repetido ao recarregar a página.
- **Acessibilidade:**
  - `prefers-reduced-motion` respeitado em rolagem e transições;
  - `focus-visible` com contorno amarelo `#FFC83D` de `3px`;
  - Erros de formulário conectados via `aria-invalid`, `role="alert"` e foco no resumo/primeiro campo inválido;
  - Alvos clicáveis com altura mínima de `44px`;
  - Semântica HTML5 com headings em hierarquia e landmarks (`header`, `main`, `footer`, `nav`).

---

## 8. Variáveis de Ambiente e Deploy na Vercel

Arquivo `.env.example` incluído na raiz do projeto:

```env
# Twenty CRM (server-only)
TWENTY_API_URL=https://ingles-descomplicado.crm.derico.dev
TWENTY_API_KEY=

# Flags opcionais do schema Twenty (ativar se criar esses campos no workspace)
TWENTY_ENABLE_UTM_FIELDS=false
TWENTY_ENABLE_FORM_FIELD=false
TWENTY_ATTACH_NOTE=false

# Fase do funil ('desafio' | 'matricula' | 'encerrado')
NEXT_PUBLIC_LAUNCH_PHASE=desafio

# Mostrar barra amarela de navegação de revisão (usar 'false' em produção)
NEXT_PUBLIC_SHOW_REVIEW_BAR=false

# Analytics (carregados após aceite de cookies)
NEXT_PUBLIC_META_PIXEL_ID=
NEXT_PUBLIC_GA4_ID=

# Painel Operacional /admin (server-only)
ADMIN_PASSWORD=
ADMIN_SESSION_SECRET=

# Persistência em produção na Vercel (Upstash Redis REST)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

Deploy na Vercel sem configuração especial de build (`next build`), bastando cadastrar as variáveis acima nas Environment Variables do projeto na Vercel.

---

## 9. Escopo Aberto ao Implementador

Ficam a critério do plano de implementação:
- Organização interna dos módulos CSS (`globals.css` com tokens/utilitários + CSS Modules por seção/componente).
- Organização dos componentes compartilhados (Header, Footer, FAQ, Depoimentos, Formulários, VideoPlaceholder, PhotoFrame, ReviewBar).
- Suíte de testes unitários com **Vitest** cobrindo:
  - validação Zod de `/api/leads` (desafio e lista de espera, máscaras de telefone, honeypot);
  - mapper Twenty (`name`, `phones`, `nivelDeIngles`, `objetivo`, `origem`, `campanha`);
  - lógica de deduplicação (busca por telefone, fallback por e-mail, `PATCH` vs `POST`, comportamento `dry-run` e falha `502`).
- Verificação de lint, typecheck e `next build` antes da entrega.
