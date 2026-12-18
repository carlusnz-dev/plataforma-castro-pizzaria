# Plataforma Castro Pizzaria

Plataforma SaaS multi-tenant para gastronomia. O piloto prevê **cardápio público, mesas/comandas, pedidos, garçom, caixa operacional e admin**, ficando fora de escopo módulo de custos, precificação, aprovação comercial e catálogo externo.

## Escopo entregue nesta fase

- `/health` mínimo na API, página inicial PWA e governança documental.
- Propostas de regras de negócio documentadas apenas em [docs/domain/](docs/domain/README.md).
- Backend atual restrito à API Express/Zod mínima.

## Stack e escopo técnico

- **Stack atual:** Node.js 24, pnpm 10.28.2, TypeScript, Express, Zod, React, Vite, PWA e ESLint.
- **Direção futura (não instalada/provisionada nesta fase):** PostgreSQL, Prisma, identidade e autorização SaaS próprias, e infraestrutura AWS (com IAM AWS para infraestrutura).

## Desenvolvimento

```sh
pnpm install
pnpm dev
```

- **Configuração opcional:** `.env.example` define `HOST` e `PORT` padrão.
- **API local:** `http://127.0.0.1:3000` (`/health`).
- **Interface web (dev):** `http://127.0.0.1:5173` (proxy encaminha `/health` e `/api`).
- **API compilada:** `pnpm start`.
- **Preview da interface (porta `4173`, requer `pnpm build`):** `pnpm --filter @castro-pizzaria/frontend preview`.

Scripts raiz: `pnpm install`, `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck` e `pnpm start`. A interface compilada fica em `frontend/dist`.

Em produção, interface e API compartilham a mesma origem sob HTTPS. A PWA suporta instalação no Chrome (Android) e **Adicionar à Tela de Início** no Safari (iOS), com offline shell apenas para arquivos estáticos, sem cache de dados.

## Organização e arquitetura

- `frontend/`: interface web React/Vite/PWA.
- `backend/`: API Express/Zod mínima.
- `packages/`: orientação de uso para futuros pacotes compartilhados, sem módulos vazios nesta fase.
- `infrastructure/`: orientação de uso para futura infraestrutura como código, sem módulos vazios ou recursos provisionados.
- `docs/`: arquitetura, ADRs, domínio, integrações futuras, runbooks, templates e governança de IA.

Adotamos monólito modular, DDD pragmático e portas/adaptadores. Consulte [documentação](docs/README.md) e [instruções dos agentes](AGENTS.md).

O remoto `origin` usa GitHub via SSH (`git@github.com:carlusnz-dev/plataforma-castro-pizzaria.git`); conectividade autenticada não foi testada.
