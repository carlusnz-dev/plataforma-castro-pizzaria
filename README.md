# Plataforma Castro Pizzaria

Plataforma SaaS multi-tenant para gastronomia. O piloto prevê **cardápio público, mesas/comandas, pedidos, garçom, caixa operacional e admin**, ficando fora de escopo módulo de custos, precificação, aprovação comercial e catálogo externo.

## Escopo entregue nesta fase

- Backend Express/Zod com PostgreSQL, Prisma e autenticação própria (identidade e autorização SaaS na aplicação). Isolamento de produção ainda não validado.
- Interface web React/Vite/PWA e governança documental.
- Regras de negócio documentadas em [docs/domain/](docs/domain/README.md).

## Stack e escopo técnico

- **Stack atual:** Node.js 24, pnpm 10.28.2, TypeScript, Express, Zod, PostgreSQL, Prisma, autenticação própria, React, Vite, PWA e ESLint.
- **Direção futura (não provisionada nesta fase):** infraestrutura AWS (com IAM AWS para infraestrutura).

## Desenvolvimento

Ordem obrigatória de preparação e execução:

```sh
pnpm install
pnpm --filter @castro-pizzaria/backend prisma:generate
pnpm build
pnpm test
```

> `contracts` é consumido a partir de `dist`, portanto `pnpm build` precisa rodar antes de `pnpm test`.

- **Configuração de ambiente:** o arquivo de exemplo existente fica em `backend/` (não na raiz).
  - `.env` da raiz: `CASTRO_DB_USER`, `CASTRO_DB_PASSWORD`, `CASTRO_DB_NAME`, `CASTRO_DB_PORT` (padrão `5432`).
  - `backend/.env`: `DATABASE_URL` (coerente com `CASTRO_DB_PORT`), `JWT_ACCESS_SECRET`, `CSRF_SECRET` (32+ bytes) e `APP_ORIGIN` em produção.
- **Comandos Prisma e seed:** `db:seed` e comandos Prisma **não** carregam `backend/.env`; exporte as variáveis no shell antes de executá-los. O seed cria dois estabelecimentos (o segundo fictício: `estabelecimento-demo-2` / `admin.demo2`, com a mesma senha do seed).
- **Testes de integração (`backend/tests/auth-integration.test.ts`):** só são pulados quando `DATABASE_URL` está ausente ou vazia; com URL inválida (não local ou banco que não termina em `test`) a suíte dá erro, e sem migrations aplicadas ela falha.
- **Desenvolvimento local:** `pnpm dev` sobe a API em `http://127.0.0.1:3000` (`/health`) e a interface web em `http://127.0.0.1:5173` (proxy encaminha `/health` e `/api`).
- **API compilada:** `pnpm start`.
- **Preview da interface (porta `4173`, requer `pnpm build`):** `pnpm --filter @castro-pizzaria/frontend preview`.

Scripts raiz: `pnpm install`, `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck` e `pnpm start`. A interface compilada fica em `frontend/dist`.

Em produção, interface e API compartilham a mesma origem sob HTTPS. A PWA suporta instalação no Chrome (Android) e **Adicionar à Tela de Início** no Safari (iOS), com offline shell apenas para arquivos estáticos, sem cache de dados.

## Organização e arquitetura

- `frontend/`: interface web React/Vite/PWA.
- `backend/`: API Express/Zod com Prisma/PostgreSQL e autenticação.
- `packages/contracts`: pacote compartilhado (`@castro-pizzaria/contracts`).
- `infrastructure/`: orientação de uso para futura infraestrutura como código, sem módulos vazios ou recursos provisionados.
- `docs/`: arquitetura, ADRs, domínio, integrações futuras, runbooks, templates e governança de IA.

Adotamos monólito modular, DDD pragmático e portas/adaptadores. Consulte [documentação](docs/README.md) e [instruções dos agentes](AGENTS.md).

O remoto `origin` usa GitHub via SSH (`git@github.com:carlusnz-dev/plataforma-castro-pizzaria.git`); conectividade autenticada não foi testada.
