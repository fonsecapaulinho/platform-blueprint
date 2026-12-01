# BLUEPRINT · autenticação e telas de acesso

Base Next.js para revisar o layout de acesso da plataforma BLUEPRINT. A interface segue uma composição compacta e centralizada para autenticação, com inspiração geral em produtos de aprendizagem de idiomas. Não usa imagens, marca ou código do Twee.

## Executar

Node.js 24 LTS recomendado (mínimo declarado no projeto: 22). npm acompanha o Node.

```sh
npm ci
npm run dev
```

Abra http://localhost:3000. A raiz redireciona para `/sign-in`.

O acesso por http://127.0.0.1:3000 também é permitido para os recursos de desenvolvimento e o HMR. A lista `allowedDevOrigins` em `next.config.ts` libera somente esse endereço de loopback adicional; não use curingas. Depois de alterar essa configuração, reinicie o servidor e recarregue a página para descartar bundles antigos.

As telas de autenticação, as áreas de aluno/professor e os diálogos compartilham cores, bordas, tipografia de sistema e sombras de `src/shared/styles/tokens.css`. A rolagem permanece natural em telas com conteúdo extenso, com barras de ação fixadas próximas à base e espaço reservado para a barra de rolagem, sem ocultar conteúdo.

```sh
npm run typecheck
npm run build
npm start
```

Para login Google, configure as variáveis descritas em “Configurar Google OAuth”. Sem OAuth configurado, as telas de e-mail/senha continuam disponíveis no modo mock. O ZIP contém código e lockfile; `node_modules` e `.next` são gerados localmente e não acompanham a entrega.

## O que está pronto

- `/sign-in`: acesso separado para aluno ou professor, com campos de e-mail e senha, validação e feedback.
- `/sign-up`: coleta nome/e-mail e permite escolher aluno/professor; inclui alternativa Google. O fluxo por e-mail é uma prévia navegável: não consulta contas, envia/valida códigos nem cria usuários.
- `/complete-sign-up`: etapa de código e formulário final com nome/e-mail preenchidos, data de nascimento, país de origem, senha e confirmação. A prévia só carrega os dados da sessão iniciada em `/sign-up`; não existe link de e-mail ativo até integrar o backend.
- `/forgot-password`: solicitação do código de recuperação por e-mail.
- `/verify-code`: tela separada para informar o código de recuperação.
- `/reset-password`: tela para criar e confirmar uma nova senha, após a etapa de código.
- O login de demonstração por e-mail em `/sign-in` leva diretamente ao `/dashboard` do perfil selecionado. `/demo-access` continua disponível como atalho opcional para explorar os perfis sem credenciais.
- `/dashboard`: visão por perfil com sessão simulada. Aluno: tarefas pendentes e entregues, nível e acesso a `/assignments`. Professor: fila de revisão, aulas recentes, biblioteca (`/library`) e alunos (`/students`). Detalhes de atividade, edição e correção ainda são telas reservadas. A sessão de demonstração não autoriza acesso a dados reais.
- English (US) interface, 404 page, reusable components, and design-system tokens.

O login/cadastro Google usa Auth.js e sessão JWT assinada em cookie. O acesso Google precisa de um projeto OAuth do Google configurado no ambiente da aplicação; consulte “Configurar Google OAuth” abaixo. Cadastro por e-mail, banco de dados e persistência de perfis ainda não estão conectados. O rascunho de nome/e-mail/perfil da prévia é mantido apenas em `sessionStorage` da aba para preencher a etapa final; não armazena senha ou código. O perfil escolhido na tela de cadastro ainda não representa autorização nem é salvo em banco. O mock de e-mail/senha é interno e não exibe credenciais de acesso na interface.

O OAuth envia o usuário ao Google e cria uma sessão de aplicação após o callback. Os formulários de e-mail/senha e cadastro não estão conectados a um backend. A recuperação e a verificação do código são apenas prévias: não há envio de e-mail nem validação real do código. A redefinição também não altera a senha.

### Configurar Google OAuth

1. Crie um OAuth Client ID do tipo **Web application** no Google Cloud Console.
2. Cadastre `http://localhost:3000/api/auth/callback/google` como **Authorized redirect URI**. Em produção, cadastre também `https://SEU-DOMINIO/api/auth/callback/google`.
3. Copie `.env.example` para `.env.local`, preencha `AUTH_GOOGLE_ID` e `AUTH_GOOGLE_SECRET` com as credenciais desse cliente e defina `AUTH_SECRET` com um valor aleatório seguro (`npx auth secret`).
4. Reinicie o servidor Next.js. Em produção, defina as mesmas variáveis no gerenciador de secrets do provedor de hospedagem; nunca as publique no repositório.

Sem essas credenciais, o botão Google informa que a integração precisa de configuração. O cadastro por Google cria uma sessão autenticada, mas contas, perfis e permissões ainda não são persistidos em banco de dados.

## Deploy (staging)

Ambiente de demonstração no ar: **https://staging.blueprint-fonseca.workers.dev**

Roda em Cloudflare Workers através do adaptador OpenNext, que executa o Next inteiro. Export estático não é possível aqui: `/dashboard`, `/sign-in`, `/sign-up` e a rota do NextAuth são renderizadas sob demanda.

### Publicar manualmente

```sh
npm run cf:build     # next build + bundle do worker
npm run cf:preview   # build + worker local, para conferir antes de publicar
npm run cf:deploy    # build + publicação
```

O `cf:preview` lê variáveis de `.dev.vars` (copie de `.dev.vars.example`). Esse arquivo é ignorado pelo git.

### Publicar pela CI

`.github/workflows/ci-deploy.yml` roda typecheck, testes, `npm audit --audit-level=critical` e o build do worker a cada push e PR na `develop`. O deploy acontece só em push na `develop`, só depois de tudo passar, e publica o mesmo artefato que foi testado.

Para ligar, o repositório precisa de dois secrets em Settings → Secrets → Actions: `CLOUDFLARE_API_TOKEN` (permissão Workers Scripts: Edit) e `CLOUDFLARE_ACCOUNT_ID`.

Não conecte o repositório pela integração de Git da Cloudflare: ela publica a cada push sem esperar a CI, e o deploy sem verificação ganharia a corrida.

### Segredos do Worker

Nunca em arquivo versionado:

```sh
npx auth secret                        # gera o valor
npx wrangler secret put AUTH_SECRET
npx wrangler secret put AUTH_GOOGLE_ID
npx wrangler secret put AUTH_GOOGLE_SECRET
```

`AUTH_SECRET` é obrigatório: sem ele o Auth.js não sobe e as rotas autenticadas respondem 500. As credenciais do Google são opcionais — sem elas o resto do site funciona e só o botão "Continue with Google" falha. A callback a registrar no Google Cloud Console é `https://staging.blueprint-fonseca.workers.dev/api/auth/callback/google`.

`AUTH_TRUST_HOST` fica em `wrangler.jsonc` como var, não como secret: o Auth.js recusa hosts que não reconhece fora da Vercel.

### Observações

- O staging é link público, sem autenticação de rede. Por isso responde `X-Robots-Tag: noindex` e serve um `robots.txt` que bloqueia tudo. Se o cliente pedir acesso restrito, o caminho é Cloudflare Access, que tem faixa gratuita até 50 usuários.
- Toda tela de acesso exibe o aviso de ambiente de demonstração, vindo do `AuthShell`. Remover quando os serviços reais entrarem.
- Windows: o OpenNext avisa que não é totalmente compatível. Se o build local falhar de forma estranha, use WSL — a CI roda em Ubuntu e não tem esse problema.
- Hospedagem é despesa separada, conforme o documento de escopo. Hoje: zero.

## Estrutura

```text
src/
  app/                      Next.js App Router: routes, layouts, metadata, API
  features/
    auth/                   Sign-in/up, recovery, dashboard, validation, actions
    demo-access/            Demo sign-in feature
    not-found/              Not-found feature
  shared/
    brand/                  BLUEPRINT and Google brand marks
    layout/                 Auth shell, locale provider, skip link
    styles/                 Design tokens
    ui/                     Reusable form and feedback controls
.vscode/
  settings.json             Hide generated output and local-only files
docs/                       Design, delivery, and security documentation
```

The project uses a feature-based architecture adapted to Next.js App Router: `app` owns routing, `features` own user-facing flows and their behavior, and `shared` contains reusable presentation modules. NextAuth configuration stays in the repository-root `auth.ts`, following the framework's conventional entry point. `.vscode/settings.json` hides generated/dependency output and local environment files in Explorer and search; it does not hide source files.

## Dependencies

Runtime: **Next.js 16.4.0, React 19.3.0, React DOM 19.3.0 e Auth.js 5.0.0-beta.32**. Desenvolvimento: TypeScript 5.9.3 e tipos de Node/React. As versões estão fixadas no manifesto e no lockfile.

Sem Tailwind, biblioteca de componentes, ícones externos, biblioteca de formulários, gerenciador global de estado, analytics ou cliente HTTP adicional. Auth.js atende ao OAuth Google com uma dependência. CSS Modules e HTML nativo atendem a interface. Cada componente mantém seus textos em inglês (EUA) em um arquivo `.translations.ts` co-localizado para facilitar manutenção.

## Next steps

1. Revisar identidade, conteúdo e layout com o cliente.
2. Refinar componentes com base na revisão.
3. Persistir usuários, perfis e papéis (aluno/professor) em um banco de dados.
4. Integrar cadastro por e-mail e envio/validação do código de recuperação com expiração e uso único.

Pages remain prerendered by Next.js where possible. Forms and password controls use client interactivity without turning the entire page into a Client Component.
