# Convite por email e perfil no primeiro acesso: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** quem cadastra informa nome, email e posição; o sistema manda o convite por email (SMTP) e a pessoa completa o perfil numa tela obrigatória no primeiro acesso.

**Architecture:** módulo `src/lib/email` (SMTP genérico via nodemailer, desligado sem variáveis) + um auxiliar único de envio de convite chamado pelas três actions que criam ou reemitem convite, sempre depois do commit. Coluna `perfil_confirmado_em` em `usuario`; o layout de `(app)` redireciona quem a tem nula para `/bem-vindo`, que grava nome, telefone e a data.

**Tech Stack:** Next.js (App Router, server actions), Prisma/PostgreSQL, zod, vitest, nodemailer (novo).

**Spec:** `docs/superpowers/specs/2026-12-03-convite-por-email-design.md`

## Global Constraints

- Branch `feat/convite-por-email` a partir de `origin/main` (`2fdc20e`).
- Commits: só com ok do Gabriel; **nunca** linha de atribuição ao Claude/Anthropic. Mensagens no padrão do repositório (`feat(usuarios): …`, em português).
- Sem `SMTP_HOST`, `SMTP_USUARIO`, `SMTP_SENHA` e `EMAIL_REMETENTE` todos preenchidos, o comportamento é o atual (link na tela).
- Falha de envio nunca desfaz nem falha o cadastro.
- Token e link de convite nunca vão para log. Email em log só mascarado (`mascararEmail`, `src/lib/auth/conta.ts`).
- Migration só aditiva (o CI `scripts/checar-migrations.sh` recusa `DROP`/`RENAME`/troca de tipo).
- Textos de interface em português, no tom dos atuais. Nada de "CRM" novo em texto visto pela pessoa convidada: usar "plataforma da Inteli Júnior".
- Testes: `pnpm test` (vitest). O que toca o banco é `*.int.test.ts` e precisa do Postgres do `docker compose`.
- Antes de cada commit: `pnpm lint` e `pnpm exec tsc --noEmit` limpos.

## Review Focus

1. **Nome com HTML ou quebra de linha** (`<b>Ana</b>`, `Ana\r\nBcc: x@y`): o email sai com o nome escapado no HTML e sem quebra de linha no assunto/cabeçalho. → Task 2.
2. **SMTP que não responde** (porta bloqueada, IP não autorizado na Brevo): a action devolve em ~10 s com "não deu para enviar" e o link na tela; não fica pendurada. → Task 1.
3. **`APP_URL` ausente em produção**: o cadastro já gravado não vira erro 500; resultado é `enviado: false` e a tela avisa. → Task 2.
4. **Conta não confirmada chamando action de `(app)` direto** (sem passar pelo layout): `/bem-vindo` é a única tela alcançável por navegação; a trava é de navegação, não de permissão (spec). Conferir que a action de `/bem-vindo` não aceita campo além de nome/telefone. → Task 4.
5. **Duplo envio em `/bem-vindo`** (duplo clique, duas abas): o segundo envio não dá erro nem regrava a data; cai na home. → Task 4.

---

### Task 1: Módulo de email (SMTP)

**Files:**
- Create: `src/lib/email/enviar.ts`, `src/lib/email/enviar.test.ts`
- Modify: `package.json` (dependência `nodemailer`, dev `@types/nodemailer`), `.env.example`, `.env.prod.example`, `compose.coolify.yml` (repasse ao serviço `app`, todas com `:-`), `README.md` (seção Produção e deploy), `docs/coolify.md`

**Interfaces:**
- Produces:
  - `type ConfigEmail = { host: string; porta: number; usuario: string; senha: string; remetente: string }`
  - `configEmail(env?: NodeJS.ProcessEnv): ConfigEmail | null` — `null` se faltar host, usuário, senha ou remetente; porta padrão `587`.
  - `emailConfigurado(env?: NodeJS.ProcessEnv): boolean`
  - `type Mensagem = { para: string; assunto: string; texto: string; html: string }`
  - `type Transporte = { sendMail(m: { from: string; to: string; subject: string; text: string; html: string }): Promise<unknown> }`
  - `enviarEmail(m: Mensagem, opcoes?: { transporte?: Transporte; env?: NodeJS.ProcessEnv }): Promise<{ ok: true } | { ok: false; motivo: "DESLIGADO" | "FALHA" }>` — nunca lança.
  - `EMAIL_TEMPO_LIMITE_MS = 10_000`

- [ ] **Step 1: testes que falham** em `enviar.test.ts`:
  - `configEmail` devolve `null` com qualquer uma das quatro variáveis vazia; com todas, porta `587` por padrão e `2525` quando `SMTP_PORT=2525`.
  - `enviarEmail` sem config → `{ ok: false, motivo: "DESLIGADO" }` e o transporte falso não é chamado.
  - com transporte falso que resolve → `{ ok: true }`; `sendMail` recebe `from` = `EMAIL_REMETENTE`, `to`, `subject`, `text`, `html`.
  - com transporte falso que rejeita → `{ ok: false, motivo: "FALHA" }`, sem lançar; `console.error` chamado com o destinatário mascarado e **sem** o texto do corpo (spy em `console.error`, `expect(saida).not.toContain("corpo-secreto")`).
  - assunto com `"a\r\nBcc: x@y.com"` chega ao transporte sem `\r` nem `\n`.
  - transporte falso que nunca resolve + `vi.useFakeTimers()`: avançar `EMAIL_TEMPO_LIMITE_MS` → `{ ok: false, motivo: "FALHA" }`.
- [ ] **Step 2:** `pnpm test src/lib/email/enviar.test.ts` → FALHA (módulo não existe).
- [ ] **Step 3:** `pnpm add nodemailer && pnpm add -D @types/nodemailer`; implementar `enviar.ts`. Transporte real: `nodemailer.createTransport({ host, port, secure: port === 465, auth, connectionTimeout/greetingTimeout/socketTimeout: EMAIL_TEMPO_LIMITE_MS })`, criado sob demanda. O limite de 10 s é garantido por `Promise.race` próprio, independente do transporte.
- [ ] **Step 4:** `pnpm test src/lib/email/enviar.test.ts` → PASSA.
- [ ] **Step 5: variáveis e documentação.** Acrescentar `SMTP_HOST`, `SMTP_PORT`, `SMTP_USUARIO`, `SMTP_SENHA`, `EMAIL_REMETENTE` (vazias, comentadas com o exemplo da Brevo: `smtp-relay.brevo.com`, `587`) em `.env.example` e `.env.prod.example`; repassar em `compose.coolify.yml` como `SMTP_HOST: ${SMTP_HOST:-}` etc.; README e `docs/coolify.md` ganham um parágrafo "Email (convites)" dizendo: opcional, provedor atual Brevo, domínio remetente precisa de DKIM/DMARC, e a Brevo bloqueia IP não autorizado (autorizar o IP do servidor). Rodar `bash scripts/checar-compose-coolify.sh` se existir (ver `.github/workflows/verificacoes.yml`) → ok.
- [ ] **Step 6: commit** `feat(email): envio por SMTP, desligado sem configuração`.

### Task 2: Email de convite e auxiliar de envio

**Files:**
- Create: `src/lib/email/convite.ts`, `src/lib/email/convite.test.ts`, `src/lib/auth/enviar-convite.ts`, `src/lib/auth/enviar-convite.test.ts`, `src/lib/auth/link.ts`
- Modify: `src/app/(app)/gestao/usuarios/actions.ts` (passa a importar `linkConvite` de `@/lib/auth/link`; a função local sai)

**Interfaces:**
- Consumes: `enviarEmail`, `emailConfigurado`, `Transporte` (Task 1); `googleConfigurado`, `lerDominios` (`src/lib/auth/google.ts`); `CONVITE_VALIDADE_DIAS` (`src/lib/auth/convite.ts`).
- Produces:
  - `linkConvite(token: string, caminho?: "convite" | "redefinir"): string` em `src/lib/auth/link.ts` — mesmo corpo de hoje (lança em produção sem `APP_URL`).
  - `urlLogin(): string` em `src/lib/auth/link.ts` — `<APP_URL>/login`, mesma regra de base.
  - `montarEmailConvite(p: { nome: string; email: string; link: string; urlLogin: string; google: boolean }): { assunto: string; texto: string; html: string }` em `src/lib/email/convite.ts`.
  - `googleValePara(email: string, env?: NodeJS.ProcessEnv): boolean` em `enviar-convite.ts` — `googleConfigurado(env)` e (lista de domínios vazia ou domínio do email, em minúsculas, na lista).
  - `enviarConvite(p: { nome: string; email: string; token: string }, opcoes?: { transporte?: Transporte; env?: NodeJS.ProcessEnv }): Promise<boolean | null>` em `enviar-convite.ts` — `null` = email desligado (não tenta); `true` = enviado; `false` = falhou (inclui `APP_URL` ausente em produção). Nunca lança. Registra `[auditoria] usuario.convite_email enviado=<bool> para=<email mascarado>`.

- [ ] **Step 1: testes que falham** (`convite.test.ts`):
  - assunto é exatamente `Seu acesso à plataforma da Inteli Júnior`.
  - `google: true`: `texto` e `html` contêm `urlLogin`, o email da pessoa e o `link`; o botão principal do `html` aponta para `urlLogin` e o link de senha vem depois ("prefiro criar uma senha").
  - `google: false`: nem `texto` nem `html` contêm `urlLogin` nem a palavra "Google"; contêm o `link`.
  - os dois citam `7 dias`; com `google: true` citam que o link deixa de valer depois do primeiro login com Google.
  - nome `<b>Ana</b> & Cia` aparece no `html` como `&lt;b&gt;Ana&lt;/b&gt; &amp; Cia` e o `html` não contém `<b>Ana`.
  - `html` não tem `<img` nem `http://` externo além de `link`/`urlLogin`.
- [ ] **Step 2: testes que falham** (`enviar-convite.test.ts`), com `env` e transporte falsos:
  - `googleValePara("a@sou.inteli.edu.br", { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_DOMINIOS_PERMITIDOS: "sou.inteli.edu.br" })` → `true`; `"a@gmail.com"` → `false`; `"A@SOU.INTELI.EDU.BR"` → `true`; lista vazia → `true`; sem client id → `false`.
  - sem SMTP → `enviarConvite` devolve `null` e o transporte não é chamado.
  - SMTP ok → `true`; o corpo enviado contém `/convite/<token>`.
  - transporte que rejeita → `false`.
  - `NODE_ENV=production` sem `APP_URL` → `false`, sem lançar.
  - spy em `console.info`/`console.error`: nenhuma saída contém o token.
- [ ] **Step 3:** `pnpm test src/lib/email/convite.test.ts src/lib/auth/enviar-convite.test.ts` → FALHA.
- [ ] **Step 4:** implementar `link.ts` (movendo `linkConvite`), `convite.ts` (texto puro + HTML de tabela simples com estilo inline, função local de escape HTML) e `enviar-convite.ts`. Trocar o import em `gestao/usuarios/actions.ts`.
- [ ] **Step 5:** os dois testes → PASSA; `pnpm test src/app/\(app\)/gestao/usuarios` → continua passando.
- [ ] **Step 6: commit** `feat(usuarios): email de convite e auxiliar de envio`.

### Task 3: Coluna `perfil_confirmado_em`

**Files:**
- Modify: `prisma/schema.prisma` (model `Usuario`), `src/lib/auth/sessao.ts` (`UsuarioSessao` + `select` + retorno), `scripts/criar-admin.ts`
- Create: `prisma/migrations/20261203120000_perfil_confirmado/migration.sql`
- Test: `src/lib/auth/usuarios.int.test.ts` (acrescentar), fixtures/fábricas de usuário dos testes que constroem `UsuarioSessao` à mão

**Interfaces:**
- Produces: `Usuario.perfilConfirmadoEm: Date | null` (`@map("perfil_confirmado_em")`); `UsuarioSessao.perfilConfirmadoEm: Date | null`.

- [ ] **Step 1: teste que falha** em `usuarios.int.test.ts`: conta criada por `criarConvite` tem `perfilConfirmadoEm === null`; `obterUsuarioDaSessao` devolve o campo.
- [ ] **Step 2:** rodar → FALHA (campo não existe).
- [ ] **Step 3:** schema + migration:

```sql
ALTER TABLE "usuario" ADD COLUMN "perfil_confirmado_em" TIMESTAMP(3);
-- Quem já existia foi cadastrado no modelo antigo (dados informados por quem cadastrou): não passa pela tela.
UPDATE "usuario" SET "perfil_confirmado_em" = CURRENT_TIMESTAMP;
```

  Sem `@default` no schema: conta nova nasce nula. `pnpm prisma:generate`. Sessão: incluir o campo no `select` e no objeto devolvido. `scripts/criar-admin.ts`: `perfilConfirmadoEm: new Date()` no `create` e no `update`.
- [ ] **Step 4:** `pnpm prisma:deploy` no banco local e no de teste (ver `src/test/global-setup.ts`); `bash scripts/checar-migrations.sh` → ok; teste do Step 1 → PASSA; `pnpm exec tsc --noEmit` limpo (corrigir objetos `UsuarioSessao` montados em testes).
- [ ] **Step 5: commit** `feat(usuarios): coluna perfil_confirmado_em (contas atuais já confirmadas)`.

### Task 4: Tela de primeiro acesso

**Files:**
- Create: `src/lib/auth/primeiro-acesso.ts`, `src/lib/auth/primeiro-acesso.int.test.ts`, `src/app/bem-vindo/page.tsx`, `src/app/bem-vindo/actions.ts`, `src/app/bem-vindo/bem-vindo-form.tsx`, `src/app/bem-vindo/bem-vindo-form.test.tsx`
- Modify: `src/app/(app)/layout.tsx`

**Interfaces:**
- Consumes: `UsuarioSessao.perfilConfirmadoEm` (Task 3); `atualizarUsuario` (`src/lib/auth/usuarios.ts`); `exigirUsuario` (`src/lib/auth/atual.ts`); `logoutAction` (`src/lib/auth/actions.ts`); `descreverConta` (`src/lib/gg/modelo.ts`).
- Produces:
  - `type ErroPrimeiroAcesso = "NOME_CURTO" | "TELEFONE_OBRIGATORIO" | "TELEFONE_INVALIDO" | "TELEFONE_EM_USO"`
  - `confirmarPrimeiroAcesso(eu: UsuarioSessao, dados: { nome: string; telefone: string; semTelefone?: boolean }, agora?: Date): Promise<{ ok: true } | { ok: false; erro: ErroPrimeiroAcesso }>`
  - `confirmarPrimeiroAcessoAction(_prev: EstadoBemVindo, form: FormData): Promise<EstadoBemVindo>` com `type EstadoBemVindo = { erro?: string; telefoneEmUso?: true } | undefined`

**Regras de `confirmarPrimeiroAcesso`:**
- Já confirmado → `{ ok: true }` sem gravar nada.
- `nome.trim().length < 2` → `NOME_CURTO`.
- `semTelefone !== true` e telefone vazio → `TELEFONE_OBRIGATORIO`.
- `semTelefone === true` só vale se o telefone informado **de fato** está em uso por outra conta; senão trata como envio normal. (Um form forjado não pula o campo.)
- Nome e telefone por `atualizarUsuario(eu.id, { nome, telefone }, eu)` (com `semTelefone` válido: só `{ nome }`). Erros `TELEFONE_INVALIDO`/`TELEFONE_EM_USO` repassados.
- Depois, numa transação: `usuario.updateMany({ where: { id, perfilConfirmadoEm: null }, data: { perfilConfirmadoEm: agora } })` e, se há `Membro` com `usuarioId = eu.id`, `membro.update` do `nome`. Auditoria: `usuario.primeiro_acesso usuario=<id>` ou `usuario.primeiro_acesso_sem_telefone usuario=<id>`.

- [ ] **Step 1: testes que falham** (`primeiro-acesso.int.test.ts`):
  - caminho feliz: grava nome, telefone normalizado e a data; `Membro.nome` ligado acompanha.
  - conta sem `Membro` ligado: funciona.
  - telefone vazio → `TELEFONE_OBRIGATORIO`; nada gravado, data segue nula.
  - telefone de outra conta **desativada** → `TELEFONE_EM_USO`; data segue nula.
  - mesmo telefone com `semTelefone: true` → ok, `telefoneWhatsapp` nulo, data preenchida.
  - `semTelefone: true` com telefone livre → grava o telefone normalmente (não pula).
  - segunda chamada depois de confirmado → `{ ok: true }` e a data não muda (Review Focus 5).
  - papel, área e cargos iguais antes e depois.
- [ ] **Step 2:** rodar → FALHA.
- [ ] **Step 3:** implementar `primeiro-acesso.ts`.
- [ ] **Step 4:** rodar → PASSA.
- [ ] **Step 5: teste que falha** (`bem-vindo-form.test.tsx`): mostra nome preenchido e editável, campo WhatsApp `required`, email e "Conta no CRM: …" só leitura; "Continuar sem WhatsApp" **não** aparece no estado inicial e aparece quando o estado tem `telefoneEmUso`; existe botão "Sair".
- [ ] **Step 6:** implementar:
  - `actions.ts`: zod só com `nome`, `telefone`, `semTelefone` (qualquer outro campo do form é ignorado — Review Focus 4); `comTratamentoForm("bemVindo.confirmar", …)`; sucesso → `redirect("/")`. Mensagens: `TELEFONE_EM_USO` → "Esse número já está em outra conta. Avise a Gestão." com `telefoneEmUso: true`; `TELEFONE_INVALIDO` → "Telefone inválido. Use DDD + número."; `TELEFONE_OBRIGATORIO` → "Informe seu WhatsApp."
  - `page.tsx`: `exigirUsuario()`; se `perfilConfirmadoEm` não nulo → `redirect("/")`; usa o visual das telas de `(auth)` (mesmo cartão/fundo de `src/app/(auth)/layout.tsx`, sem `AppShell`). Título "Bem-vindo(a) à plataforma da Inteli Júnior"; subtítulo "Confira seus dados para entrar."
  - `bem-vindo-form.tsx`: `useActionState`; botão principal "Entrar na plataforma"; "Sair" chama `logoutAction`.
  - `(app)/layout.tsx`: logo depois de `exigirUsuario()`, `if (!usuario.perfilConfirmadoEm) redirect("/bem-vindo");`
- [ ] **Step 7:** `pnpm test src/app/bem-vindo src/lib/auth/primeiro-acesso.int.test.ts` → PASSA. Conferir à mão (`pnpm dev`): conta nova por link → senha → `/bem-vindo` → home; conta antiga entra direto; `/bem-vindo` sem sessão vai ao login.
- [ ] **Step 8: commit** `feat(usuarios): tela de primeiro acesso para completar o perfil`.

### Task 5: Cadastro manda o convite

**Files:**
- Modify: `src/app/(app)/gestao/usuarios/actions.ts`, `src/app/(app)/gestao/usuarios/convidar-dialog.tsx`, `src/app/(app)/gestao/usuarios/tabela-usuarios.tsx`, `src/app/(app)/gestao/usuarios/page.tsx`, `src/app/(app)/membros/page.tsx`, `src/app/(app)/membros/cadastrar-pessoa.tsx`, `src/app/(app)/gg/actions.ts`
- Test: `src/app/(app)/gestao/usuarios/convidar-dialog.test.tsx`, `src/app/(app)/gestao/usuarios/tabela-usuarios.test.tsx`

**Interfaces:**
- Consumes: `enviarConvite` (Task 2), `emailConfigurado` (Task 1), `linkConvite` (Task 2).
- Produces: `EstadoConvite` ganha `emailEnviado?: boolean` (ausente = email desligado). `ConvidarDialog`/`CorpoConvite` ganham prop `emailAtivo?: boolean` (padrão `false`), alimentada pelas páginas com `emailConfigurado()`.

- [ ] **Step 1: testes que falham** em `convidar-dialog.test.tsx`:
  - o formulário **não** tem campo WhatsApp/telefone; tem nome, email, posição.
  - com `emailAtivo`, a descrição do diálogo diz que a pessoa recebe o acesso por email, e o botão de envio é "Cadastrar e enviar convite".
  - estado `{ link, email, emailEnviado: true }` → mostra "Convite enviado para `<email>`." e o link só depois de clicar "Mostrar link".
  - estado `{ link, email, emailEnviado: false }` → mostra "Não deu para enviar o email. Mande o link você mesmo." com o link já visível.
  - sem `emailEnviado` (email desligado) → telas atuais, com e sem Google, inalteradas.
  Em `tabela-usuarios.test.tsx`: reemitir com `emailEnviado: true` mostra "Convite reenviado para `<email>`." e o link atrás de "Mostrar link"; com `false`, aviso + link.
- [ ] **Step 2:** rodar → FALHA.
- [ ] **Step 3:** implementar:
  - `conviteSchema`: remover `telefone`; `criarConviteAction` deixa de ler `telefone` do form. `cadastrarPessoa` não muda (o campo é opcional).
  - `criarConviteAction`: depois de `cadastrarPessoa` ok, `const enviado = await enviarConvite({ nome, email, token: r.token })`; incluir `emailEnviado: enviado` no estado quando `enviado !== null`.
  - `reemitirConviteAction`: buscar `nome` e `email` do usuário, mesmo tratamento, devolver também `email`.
  - `convidarParaCrmAction` (`gg/actions.ts`): chamar `enviarConvite` depois de gravar; usar `linkConvite` no lugar da montagem manual da URL; devolver `emailEnviado` no estado.
  - Componentes: prop `emailAtivo`, textos e os três estados do Step 1. Reaproveitar `LinkGerado`.
- [ ] **Step 4:** `pnpm test src/app/\(app\)/gestao src/app/\(app\)/membros src/app/\(app\)/gg` → PASSA; `pnpm test` inteiro → PASSA; `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` limpos.
- [ ] **Step 5: conferência de ponta a ponta local** com o `.env` (Brevo): cadastrar uma conta com email real de teste → email chega; abrir o link → senha → `/bem-vindo` → home. Repetir com SMTP vazio → fluxo antigo.
- [ ] **Step 6: commit** `feat(usuarios): cadastro por nome, email e posição com convite por email`.

---

## Depois do código (operação, com ok do Gabriel a cada passo)

1. Brevo: autorizar o IP do servidor (`187.41.102.65`) em "endereços IP autorizados"; domínio `intelijunior.com` autenticado (registros no Route 53); remetente criado.
2. PR para a `main`; checks `build` e `verificacoes` verdes; merge.
3. Coolify: variáveis `SMTP_*` e `EMAIL_REMETENTE` no app; backup do banco; Redeploy; conferir log do `migrate` (1 migration nova) e um convite real.
4. Gerar chave SMTP nova na Brevo e trocar (a atual passou pelo chat).
