# Convite por email e perfil no primeiro acesso

Data: 2026-12-03. Base: `main` em `2fdc20e`.

## Intenção

Hoje quem cadastra uma pessoa preenche nome, email, WhatsApp e posição, recebe um link na tela e
manda à mão (ou avisa a pessoa para entrar com Google). Queremos:

1. Quem cadastra informa só **nome, email e posição**. O sistema **manda sozinho um email** para a
   pessoa com o acesso.
2. A própria pessoa **completa o perfil** (confere o nome, informa o WhatsApp) no primeiro acesso.

Por quê: tirar de quem cadastra o trabalho de copiar link e de preencher dado pessoal dos outros.

## Decisões do Gabriel (não reabrir)

- Provedor de email: **Brevo**, usado por **SMTP**.
- Quem cadastra escolhe a **posição** (dela saem papel, área e cargos). A pessoa convidada nunca
  escolhe a própria posição.
- Quem cadastra não informa mais o WhatsApp. No máximo nome, além de email e posição.
- O perfil é completado numa **tela obrigatória no primeiro acesso**, que vale tanto para quem
  entra com Google quanto para quem entra pelo link (abordagem A, abaixo).
- Login com Google está **ligado em produção**.

## Objetivos

- Ao cadastrar, a pessoa recebe um email com o caminho para entrar.
- Reemitir convite também manda email.
- Primeiro acesso de conta nova passa pela tela de perfil antes de qualquer página da plataforma.
- Sem SMTP configurado, o cadastro funciona como hoje (link na tela).

## Fora do escopo

- "Esqueci minha senha" por email. Segue manual (GAB-43). Entra numa etapa seguinte.
- Fila, reenvio automático, rastreio de abertura, outros tipos de notificação por email.
- Editor de modelos de email. O texto do convite fica no código.
- Foto de perfil na tela de primeiro acesso (continua em Meu perfil).

## O que não pode acontecer

- Cadastro falhar ou ser desfeito porque o email não saiu.
- Token ou link de convite aparecer em log.
- Quem já tem conta hoje ser barrado pela tela de primeiro acesso.
- Pessoa convidada conseguir mudar papel, área, cargos ou posição pela tela de perfil.

## Abordagens consideradas

Onde a pessoa completa o perfil, já que com Google ela pode nunca abrir o link:

- **A. Tela obrigatória no primeiro acesso (escolhida).** Um lugar só para os dois caminhos de
  entrada. Custa uma coluna nova e uma trava depois do login.
- **B. Só na página do link.** Mais barato, mas quem entra com Google (a maioria) pula tudo.
- **C. Aviso sem travar.** Leve, mas é ignorado, e sem WhatsApp o bot do grupo não reconhece a pessoa.

Envio: na hora, dentro da action, depois do commit. Fila com reenvio foi descartada por ser
exagero para o volume (poucos convites).

SMTP genérico em vez da API HTTP da Brevo (decisão do Claude, alinhada ao "SMTP" do Gabriel):
trocar de provedor vira trocar variável de ambiente.

## Desenho

### 1. Envio de email

Módulo novo `src/lib/email/`. Usa `nodemailer` (dependência nova) com SMTP por variável de ambiente:

| Variável | Exemplo | Nota |
|---|---|---|
| `SMTP_HOST` | `smtp-relay.brevo.com` | vazio = email desligado |
| `SMTP_PORT` | `587` | STARTTLS |
| `SMTP_USUARIO` | login SMTP da Brevo | |
| `SMTP_SENHA` | chave SMTP da Brevo | segredo |
| `EMAIL_REMETENTE` | `Inteli Júnior <plataforma@dominio>` | remetente verificado na Brevo |

- `emailConfigurado()`: verdadeiro só com host, usuário, senha e remetente preenchidos.
- `enviarEmail({ para, assunto, texto, html })` devolve `{ ok: true } | { ok: false }`. Nunca lança
  para quem chama. Tempo limite de ~10 s. No log, só o destinatário mascarado (`mascararEmail`) e o
  código do erro; nunca o corpo.
- As variáveis entram em `.env.example`, `.env.prod.example`, `compose.coolify.yml` (repasse ao
  serviço do app, todas opcionais), README e `docs/coolify.md`.

### 2. Email de convite

Assunto: "Seu acesso à plataforma da Inteli Júnior". Texto puro + HTML simples (sem imagem externa),
em português, com:

- saudação com o nome informado por quem cadastrou;
- com Google ligado: botão principal **Entrar com Google** apontando para `<APP_URL>/login`, dizendo
  qual email usar; abaixo, link alternativo "prefiro criar uma senha" para `<APP_URL>/convite/<token>`;
- com Google desligado: só o link de criar senha;
- validade do link (7 dias) e a regra existente: o link deixa de valer depois do primeiro login com Google.

"Google ligado" = `googleConfigurado()` (`src/lib/auth/google.ts`) **e** o domínio do email convidado
aceito por `GOOGLE_DOMINIOS_PERMITIDOS` (decisão do Claude). Email de fora dos domínios permitidos
(ex.: Gmail pessoal) recebe só o link de criar senha, porque o botão Google falharia sempre.

`linkConvite` lança em produção sem `APP_URL`: o envio precisa do próprio cuidado para isso não
derrubar o cadastro já gravado.

### 3. Cadastro (Gestão → Usuários e Membros, mesmo `ConvidarDialog`)

- Formulário: **nome, email, posição** e, para admin, "Administrador". Sai o campo WhatsApp.
  A confirmação de homônimo do G&G e a de conta (GAB-105, GAB-107) ficam como estão.
- `criarConviteAction`: depois de `cadastrarPessoa` dar certo, se `emailConfigurado()`, envia o
  convite. O estado devolvido ganha `emailEnviado: boolean` (ausente quando o email está desligado).
- Tela depois de salvar:
  - enviado: "Convite enviado para `<email>`." + botão secundário "Mostrar link" (plano B, mesmo
    componente `LinkGerado`);
  - falhou: aviso "Não deu para enviar o email. Mande o link você mesmo." + link já aberto;
  - email desligado: comportamento atual.
- `reemitirConviteAction`: mesmo tratamento (envia, e mostra o link como plano B).
- O envio fica num auxiliar único, usado também por `convidarParaCrmAction`
  (`src/app/(app)/gg/actions.ts`), terceiro caminho que cria conta e hoje não tem tela
  (decisão do Claude: todo caminho que cria conta manda o convite).
- `scripts/criar-admin.ts` cria o admin já com `perfilConfirmadoEm` preenchido (decisão do Claude:
  o primeiro admin não passa pela tela).
- Textos do diálogo que hoje dizem "Você recebe um link para mandar" mudam para refletir o envio
  quando o email está ligado.

### 4. Tela de primeiro acesso

- Coluna nova em `Usuario`: `perfilConfirmadoEm DateTime?` (`perfil_confirmado_em`). Migration só
  aditiva, com preenchimento: todo usuário **já existente** recebe a data da migration, inclusive
  convites pendentes (para eles quem cadastrou já informou os dados no modelo antigo).
- Conta criada daqui em diante nasce com `perfilConfirmadoEm = null`.
- Trava: no `layout.tsx` de `(app)`, logo depois de `exigirUsuario()`, usuário com
  `perfilConfirmadoEm` nulo é redirecionado para `/bem-vindo`.
- `/bem-vindo`: rota fora do grupo `(app)`, exige sessão (sem sessão vai para o login; com perfil já
  confirmado vai para a home). Formulário:
  - **Nome**, preenchido com o que quem cadastrou digitou, editável;
  - **WhatsApp (DDD + número)**, obrigatório (decisão do Claude: o bot do grupo identifica a pessoa
    pelo telefone; a validação e o erro de telefone em uso são os mesmos de hoje);
  - mostra, só para leitura, email e conta ("Conta no CRM: …");
  - botão "Entrar na plataforma" grava nome, telefone e `perfilConfirmadoEm = agora`, depois manda
    para a home.
- Gravação por `atualizarUsuario(eu.id, { nome, telefone }, eu)`, o mesmo serviço de "Meu perfil":
  só nome e telefone passam, então papel, área, cargos e posição ficam fora do alcance.
- **Nome na ficha do G&G** (decisão do Claude): se a conta tem `Membro` ligado, o nome confirmado
  aqui também é gravado em `Membro.nome`, na mesma transação. Motivo: a ficha acabou de nascer (ou
  de ser ligada) com o nome digitado por outra pessoa; a correção do dono deve valer nos dois
  lugares. "Meu perfil" não muda de comportamento.
- **WhatsApp já usado por outra conta** (decisão do Claude): o número é único, inclusive entre
  contas desativadas, então quem volta com email novo ficaria preso. Nesse caso a tela mostra
  "Esse número já está em outra conta. Avise a Gestão." e libera o botão "Continuar sem WhatsApp",
  que confirma o perfil sem telefone e registra em auditoria
  (`usuario.primeiro_acesso_sem_telefone`). Só aparece depois desse erro; fora dele o campo é obrigatório.
- A tela tem "Sair".
- `UsuarioSessao` e o `select` da sessão (`src/lib/auth/sessao.ts`) ganham a coluna nova para a trava.
- Caminho pelo link: `/convite/[token]` continua pedindo só a senha; ao aceitar, a sessão é criada
  como hoje e a trava leva para `/bem-vindo`. Caminho Google: login → trava → `/bem-vindo`.
- API e MCP não passam pela trava (decisão do Claude: a trava é de navegação, não de permissão).

## Fica com quem constrói

- Forma exata do HTML do email e dos textos, seguindo o tom dos textos atuais da plataforma.
- Como estruturar o transporte para teste (transporte falso injetável).
- Testes no padrão do repositório (vitest; `*.int.test.ts` para o que toca o banco), cobrindo:
  email desligado, envio ok, envio falho sem desfazer o cadastro, trava do primeiro acesso,
  usuários antigos não travados.
- Atualizar os testes existentes de `convidar-dialog` e `tabela-usuarios`.

## Fora do código (Gabriel)

- Conta na Brevo, chave SMTP, remetente verificado e domínio autenticado no DNS (DKIM/DMARC).
- Variáveis no Coolify e Redeploy (há migration nova: fazer backup antes).
