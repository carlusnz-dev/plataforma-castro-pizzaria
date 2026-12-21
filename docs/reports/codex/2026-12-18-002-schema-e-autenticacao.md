# Relatório de sessão — Schema inicial e autenticação

- **Identificador:** 2026-12-18-002
- **Data:** 2026-12-18
- **Orquestração:** `Orca CLI` + `Orchestrator (Neon)`
- **Provedor e modelos utilizados:**
  - Orquestração, governança GitHub, contratos e validações integradas: `Orchestrator (Neon)` / `Gemini 4 Neon`
  - Agente 1 (Schema e persistência): Codex `gpt-6.1-terra` (esforço `high`, dispatch `ctx_5b45bc748753`)
  - Agente 2 (Autenticação, segurança e correções da revisão): Codex `gpt-6.1-terra` (esforço `high`, dispatches `ctx_2693822ea7f9` -> `ctx_f4f7e54c0ae1` -> `ctx_60d8257ba7eb`)
  - Agente 3 (Frontend mobile-first e PWA): Antigravity `gemini-4-neon` (esforço `high`, dispatch `ctx_99afb188ab08`)
  - Agente 4 (Revisão independente, somente leitura): Antigravity `gemini-4-neon` (esforço `medium`, dispatch `ctx_9d5a4509acd5`)
  - Documentação e Relatório: Antigravity `gemini-4-hydrogen` (esforço `medium`, dispatch `ctx_1631143454c8`)

## Escopo aprovado

Implementação do schema inicial de banco de dados (PostgreSQL 17 + Prisma 7), camada de autenticação própria da API (`/api/auth/*`), contratos compartilhados (`@castro-pizzaria/contracts`), fluxo de autenticação mobile-first no frontend PWA e atualização da documentação de arquitetura.

### Governança GitHub e branch de trabalho

- Branches `main` e `develop` criadas no commit `1578a3d5a2bf8742d760f20c236e6dcbe8867e93` e sincronizadas localmente sem alterar o checkout principal (`chore/fundacao` mantido limpo).
- Configuração do repositório: `default_branch="main"`, `delete_branch_on_merge=true`.
- Rulesets ativos: `29918667` (`Proteger main`) e `29918668` (`Proteger develop`), sem bypass, com regras `deletion`, `non_fast_forward`, `pull_request` (`dismiss_stale_reviews_on_push: true`, `required_review_thread_resolution: true`) e `required_status_checks` exigindo `branch-guard` (GitHub Actions `integration_id: 15368`).
- Nota factual: o token OAuth atual do `gh` possui escopos `admin:public_key, gist, read:org, repo` (sem escopo `workflow`), razão pela qual `.github/workflows/branch-guard.yml` retornou 404 na Contents API e foi incluído na worktree `feat/autenticacao-e-schema` para entrar junto via PR.
- Trabalho executado em worktree isolada na branch `feat/autenticacao-e-schema` (base `develop`). Nenhum commit, push ou merge foi realizado na branch de trabalho.

### Referência consultada

- `carlusnz-dev/deza-plataform` (`feat/iam`, `ADR-0012`), consultada exclusivamente em modo somente leitura, sem nenhuma modificação no repositório de referência.

## Resumo das alterações

### Schema implementado

- Provisionamento local com PostgreSQL 17 via `docker-compose.yml` (`127.0.0.1:5432`) e Prisma ORM `7.10.1` com `@prisma/adapter-pg`.
- Migration `202612180001_init_auth_schema` no schema `public` com 6 entidades (`User`, `Establishment`, `Membership`, `Session`, `RefreshToken`, `AuthEvent`) e 2 enums:
  - `MembershipRole`: `OWNER`, `ADMIN`, `WAITER`, `CASHIER`, `KITCHEN`.
  - `AuthEventType`: `LOGIN_SUCCESS`, `LOGIN_FAILED`, `TOKEN_REFRESH`, `TOKEN_REUSE_DETECTED`, `LOGOUT`, `PASSWORD_CHANGED`, `SESSION_REVOKED`.
- Constraints e índices: UUIDs, `TIMESTAMPTZ(3)`, `ON DELETE RESTRICT`, `CHECK`s de normalização (`username`, `email`, `slug`), `expiresAt > createdAt`, FK composta `Session(userId, establishmentId)` -> `Membership(userId, establishmentId)` e índice único parcial `RefreshToken_one_active_per_session`.
- Seed de desenvolvimento idempotente (`backend/prisma/seed.ts`) restrito a host local via `assertLocalDatabaseUrl`, lendo variáveis do ambiente sem credenciais hardcoded.

### Dependências instaladas (versões exatas resolvidas)

| Escopo | Pacotes e versões |
| --- | --- |
| Backend | `@prisma/client` `7.10.1`, `@prisma/adapter-pg` `7.10.1`, `prisma` `7.10.1`, `argon2` `0.44.0`, `jose` `6.3.1`, `pg` `8.23.1`, `@types/pg` `8.23.1`, `zod` `4.6.7`, `express` `5.3.0`, `vitest` `4.1.12`, `supertest` `7.3.2`, `@types/supertest` `6.0.3` |
| Frontend | `react` `19.3.1`, `vite` `7.3.8`, `vite-plugin-pwa` `2.0.0`, `zod` `4.6.7`, `vitest` `4.1.12`, `@testing-library/react` `16.3.3`, `@testing-library/jest-dom` `6.10.0`, `@testing-library/user-event` `14.6.15`, `jsdom` `27.4.0` |
| Workspace | Novo pacote compartilhado `@castro-pizzaria/contracts` |

### Contratos da API e frontend

- Endpoints de autenticação implementados: `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `POST /api/auth/change-password`, `GET /api/auth/me`, além da preservação de `GET /health`.
- Envelopes padronizados `{ data }` e `{ error: { code, message } }`, com mapeamento HTTP explícito (`401`, `403`, `404`, `409 ESTABLISHMENT_REQUIRED`, `422`, `429`), cookies `HttpOnly` e proteção CSRF.
- Frontend mobile-first e PWA com páginas de login e troca de senha, contexto de autenticação com access token mantido apenas em memória, rótulos de papéis em português e Service Worker restrito ao shell estático (sem cache de `/api` ou `/health`).

## Arquivos alterados

- **Modificados:** `backend/.env.example`, `backend/package.json`, `backend/src/app.ts`, `backend/src/config/env.ts`, `backend/src/server.ts`, `backend/tsconfig.json`, `eslint.config.js`, `frontend/package.json`, `frontend/src/App.tsx`, `frontend/src/index.css`, `package.json`, `pnpm-lock.yaml`, `docs/architecture/DATABASE.md`, `docs/architecture/SECURITY.md`.
- **Criados:**
  - Governança/infraestrutura: `.github/workflows/branch-guard.yml`, `docker-compose.yml`.
  - Contratos: `packages/contracts/package.json`, `packages/contracts/tsconfig.json`, `packages/contracts/src/index.ts`.
  - Prisma/banco: `backend/prisma.config.ts`, `backend/prisma/schema.prisma`, `backend/prisma/seed.ts`, `backend/prisma/migrations/migration_lock.toml`, `backend/prisma/migrations/202612180001_init_auth_schema/migration.sql`.
  - Domínio/infraestrutura/módulo IAM: `backend/src/dominio/iam/errors.ts`, `backend/src/dominio/iam/policy.ts`, `backend/src/dominio/iam/ports.ts`, `backend/src/dominio/iam/types.ts`, `backend/src/infrastructure/database/prisma.ts`, `backend/src/infrastructure/iam/jwt.ts`, `backend/src/infrastructure/iam/password.ts`, `backend/src/infrastructure/iam/rate-limiter.ts`, `backend/src/infrastructure/iam/service.ts`, `backend/src/infrastructure/iam/synthetic-hash.ts`, `backend/src/infrastructure/iam/tokens.ts`, `backend/src/modules/iam/cookies.ts`, `backend/src/modules/iam/middleware.ts`, `backend/src/modules/iam/router.ts`.
  - Testes backend: `backend/tests/auth-http.test.ts`, `backend/tests/auth-integration.test.ts`, `backend/tests/boundaries.test.ts`, `backend/tests/env.test.ts`, `backend/tests/jwt.test.ts`, `backend/tests/policy.test.ts`, `backend/tests/rate-limiter.test.ts`, `backend/tests/tokens.test.ts`.
  - Frontend e testes frontend: `frontend/vitest.config.ts`, `frontend/src/test/setup.ts`, `frontend/src/services/authApi.ts`, `frontend/src/services/authApi.test.ts`, `frontend/src/contexts/AuthContext.tsx`, `frontend/src/contexts/useAuth.ts`, `frontend/src/router/useAppRoute.ts`, `frontend/src/features/auth/roleLabels.ts`, `frontend/src/features/auth/LoginPage.tsx`, `frontend/src/features/auth/ChangePasswordPage.tsx`, `frontend/src/features/auth/AuthFlow.test.tsx`.
  - Relatório: `docs/reports/codex/2026-12-18-002-schema-e-autenticacao.md`.

## Testes executados e resultados

- **Fase 1 (PostgreSQL 17 Docker ativo):**
  - `prisma validate`: válido.
  - `prisma:generate`: gerou Prisma Client `7.10.1`.
  - `prisma:migrate:deploy`: aplicou `202612180001_init_auth_schema` em `castro_dev` e `castro_test`.
  - `db:seed`: executado 2 vezes consecutivas com sucesso (idempotente).
- **Fase 3 (pré-correção da revisão, com Docker ativo):**
  - `eslint .`, `pnpm typecheck` e `pnpm build`: aprovados.
  - Backend Vitest em `castro_test`: **8 arquivos, 24/24 testes aprovados** (11 unitários + 13 integração PostgreSQL, 0 pulados).
  - Frontend Vitest: **2 arquivos, 15/15 testes aprovados**.
  - Inspeção de `frontend/dist/sw.js` e `manifest.webmanifest`: confirmou precache de 12 entradas estáticas e `denylist: [/^\/(?:api|health)(?:\/|\?|$)/]`, sem cache de `/api`.
- **Pós-correção da revisão (Agente 2 -> Orquestrador, com Docker Desktop inativo após reinício da máquina):**
  - `eslint .`, `pnpm typecheck` e `pnpm build`: aprovados (código de saída 0).
  - Backend Vitest sem `DATABASE_URL`: **7 arquivos aprovados, 1 pulado (`auth-integration.test.ts`), 14/14 testes unitários/HTTP aprovados e 14 testes PostgreSQL pulados**.
  - Frontend Vitest: **2 arquivos, 15/15 testes aprovados**.
  - Checkout principal confirmado limpo em `chore/fundacao`.
- **Pendente / não reexecutado após o reinício:**
  - Reexecução dos **14 testes de integração PostgreSQL (`auth-integration.test.ts`)** após a refatoração de locks em `service.ts` e novo `rate-limiter.ts`.
  - **Smoke test HTTP do binário compilado `backend/dist/server.js`** contra `castro_dev`.
  - Ambos ficaram bloqueados apenas porque o daemon Docker Desktop desligou após o reinício do host.

## Decisões e ADRs

### Segurança e política futura de retenção

- Argon2id (`memoryCost: 19 * 1024`, `timeCost: 2`, `parallelism: 1`) + fila limitada de concorrência + hash sintético anti-enumeração.
- Access token JWT HS256 com validade de 15 minutos mantido em memória no frontend; refresh token opaco de 256 bits armazenado como hash SHA-256 em cookie `HttpOnly`, `SameSite=Strict`, `Secure` em produção (`__Secure-CastroRefresh` / `castro_refresh`).
- Sessão com validade absoluta de 30 dias; rotação atômica com advisory locks por sessão/usuário; postura estrita contra reutilização de refresh token (revogação imediata da sessão/tokens); troca de senha revogando todas as sessões.
- Rate limiting duplo em memória (`pair` 5 falhas/15 min limpo no sucesso + `ip` 20 falhas/15 min não limpo no sucesso); `Cache-Control: no-store` em todas as respostas; Service Worker sem cache autenticado.
- Política futura de retenção de `AuthEvent`: minimização de PII (`ipAddress` máx. 64 chars, `userAgent` máx. 255 chars, proibição de gravar senhas/hashes/tokens), janela de retenção de 180 dias e futuro expurgo operacional por papel dedicado de banco com privilégio mínimo.
- Não foi criado ADR novo nesta sessão; avaliar se convém registrar um ADR sucessor ao [ADR-0009](../../adr/ADR-0009-iam-organization-isolation.md) formalizando a escolha de JWT de 15 minutos + sessão absoluta de 30 dias.

### Parecer da revisão independente (Agente 4) e correções aplicadas

Parecer emitido pelo Agente 4 (somente leitura): **`Ajustes necessários`** (2 achados médios e 2 baixos), todos corrigidos pelo Agente 2:

1. **Médio — `rate-limiter.ts`:** `reset` zerava o contador global do IP (permitindo bypass em *password spraying*) e a chave global por `identifier` permitia *lockout* DoS remoto. **Correção:** substituído por balde par `(ip, identifier)` (5 falhas/15 min, limpo no sucesso) + balde `ip` (20 falhas/15 min, não limpo no sucesso).
2. **Médio — `service.ts`:** `pg_advisory_xact_lock` global serializava todos os tenants e `changePassword` executava Argon2id dentro da transação. **Correção:** alterado para locks com escopo por sessão/usuário (`session:<id>`, `user:<id>`) e execução de `verifyPassword`/`hashPassword` fora da transação.
3. **Baixo — `middleware.ts`:** cookies órfãos não eram limpos quando `sessionIdForRefresh` retornava `null`. **Correção:** adicionado `clearAuthCookies` + resposta `401 UNAUTHENTICATED` (coberto em `auth-http.test.ts`).
4. **Baixo — `app.ts`:** mensagem genérica única para todos os erros 4xx. **Correção:** adicionado mapa explícito de mensagens em português por código de erro, preservando proteção anti-enumeração.

## Limitações conhecidas

- Avisos de build do Rollup sobre comentários `/*@__PURE__*/` em `zod` (não bloqueante) e avisos de depreciação envolvendo `@testing-library/jest-dom@6.10.0` / `glob@11.1.0`.
- Build scripts ignorados pelo pnpm (`@prisma/engines`, `argon2`, `esbuild`, `prisma`): o fluxo funcionou com binários pré-compilados no Windows, mas requer revisão em CI Linux antes de produção.
- `InMemoryLoginRateLimiter` atende apenas instância única de processo; exige substituição por store compartilhado antes de escalar horizontalmente.

## Pendências

- Reexecutar os 14 testes de integração PostgreSQL (`auth-integration.test.ts` em `castro_test`) e o smoke test compilado (`backend/dist/server.js` em `castro_dev`) assim que o Docker Desktop for religado.
- Alinhar versão local do Node.js (`v26.15.0` observada vs. engine desejada `>=24 <25` em `package.json`).
- Instalar `pnpm` globalmente no `PATH` ou manter uso via Corepack/`npx pnpm@10.28.2`.
- Publicar `.github/workflows/branch-guard.yml` via PR (ou atualizar o escopo `workflow` do token do `gh`) para ativar o status check já exigido pelos rulesets `29918667` e `29918668`.
- Avaliar substituição futura do `InMemoryLoginRateLimiter` por store compartilhado (ex.: Redis/PostgreSQL) antes de escalar horizontalmente.
- Validar em dispositivos reais sob HTTPS (`__Secure-`/`__Host-`, `SameSite=Strict`, PWA standalone) e implementar o job operacional de retenção/expurgo de 180 dias para `AuthEvent`.
- Avaliar registro de ADR sucessor ao ADR-0009 para JWT de 15 min + sessão absoluta de 30 dias.

## Próxima ação recomendada

Religar o Docker Desktop, reexecutar a suíte completa de integração PostgreSQL (`auth-integration.test.ts`) e o smoke test do binário compilado (`backend/dist/server.js`) e, após aprovação humana, abrir Pull Request da branch `feat/autenticacao-e-schema` para `develop` (incluindo `.github/workflows/branch-guard.yml` para ativar o status check dos rulesets).
