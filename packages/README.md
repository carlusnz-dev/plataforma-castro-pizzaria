# Pacotes compartilhados

Área reservada para futuros pacotes compartilhados do workspace pnpm, quando houver necessidade real entre aplicações. Não há módulos vazios nem pacote `contracts/` criado nesta fase.

## Orientação de uso

- Crie novos pacotes somente quando contratos públicos ou utilitários precisarem ser compartilhados explicitamente entre `frontend/` e `backend/`.
- Contratos públicos devem usar validação explícita (ex.: Zod) e nunca expor modelos internos de persistência (como entidades Prisma).
- Siga [`docs/architecture/BACKEND.md`](../docs/architecture/BACKEND.md), [`docs/adr/ADR-0003-domain-boundaries.md`](../docs/adr/ADR-0003-domain-boundaries.md) e [`AGENTS.md`](../AGENTS.md).
