# Banco de dados

## Estado atual implementado

PostgreSQL 17 (container local via `docker-compose.yml` em `127.0.0.1:5432`) atua como fonte de verdade de persistência, com Prisma ORM `7.10.1` e o adaptador `@prisma/adapter-pg` (`backend/src/infrastructure/database/prisma.ts` e `backend/prisma.config.ts`).

### Schema inicial de autenticação (`public`)

A migration `202612180001_init_auth_schema` (`backend/prisma/migrations/202612180001_init_auth_schema/migration.sql`) cria a base inicial no schema `public` com seis entidades e dois enums:

- **Entidades:** `User`, `Establishment`, `Membership`, `Session`, `RefreshToken` e `AuthEvent`.
- **Enums:**
  - `MembershipRole`: `OWNER`, `ADMIN`, `WAITER`, `CASHIER`, `KITCHEN`.
  - `AuthEventType`: `LOGIN_SUCCESS`, `LOGIN_FAILED`, `TOKEN_REFRESH`, `TOKEN_REUSE_DETECTED`, `LOGOUT`, `PASSWORD_CHANGED`, `SESSION_REVOKED`.

### Migrations seguintes

- `202612210001_membership_roles`: cria `MembershipRoleAssignment`, copia o papel de cada vínculo e remove `Membership.role`. Ver [ADR-0014](../adr/ADR-0014-accumulated-membership-roles.md).
- `202612210002_operational_audit`: cria `OperationalAuditEvent` e os enums `OperationalAuditAction` e `OperationalAuditTarget`. Ver [ADR-0013](../adr/ADR-0013-operational-audit.md).

#### Aplicação de `202612210001_membership_roles`

A migration roda em transação explícita, com lock em `Membership`.

- Faça backup antes. A coluna `Membership.role` é removida.
- Pare a API antiga durante a aplicação. Ela lê a coluna `role`.
- Se o deploy falhar, corrija a causa. Depois, a partir de `backend/`, marque a migration como revertida e repita o deploy:

```sh
pnpm exec prisma migrate resolve --rolled-back 202612210001_membership_roles
pnpm prisma:migrate:deploy
```

Entidades atuais: as seis iniciais, `MembershipRoleAssignment` e `OperationalAuditEvent`. Não há tabelas de cardápio, mesas, comandas ou pedidos.

### Schema em vários arquivos

O `backend/prisma.config.ts` aponta para o diretório `backend/prisma/schema/`:

- `iam.prisma`: generator, datasource, identidade, sessões, papéis e `AuthEvent`.
- `audit.prisma`: auditoria operacional.
- `menu.prisma` e `tables.prisma`: reservados aos módulos, ainda sem modelos.

### Constraints, chaves e índices

- Chaves primárias baseadas em UUID e timestamps com precisão `TIMESTAMPTZ(3)`.
- Integridade referencial estrita com `ON DELETE RESTRICT` nas relações principais, preservando histórico e impedindo remoção em cascata silenciosa.
- `CHECK`s de normalização para `username`, `email` e `slug` (formato canônico/minúsculo) e validação temporal `expiresAt > createdAt` em sessões e tokens.
- Chave estrangeira composta `Session(userId, establishmentId)` -> `Membership(userId, establishmentId)`, garantindo no nível relacional que toda sessão pertença a um vínculo válido entre usuário e estabelecimento.
- Índice único parcial `RefreshToken_one_active_per_session`, assegurando no máximo um refresh token ativo por sessão durante a rotação atômica.
- Unicidade em `MembershipRoleAssignment(membershipId, role)`.
- Chave estrangeira composta `OperationalAuditEvent(actorUserId, establishmentId)` -> `Membership(userId, establishmentId)`.
- Índices de auditoria por (`establishmentId`, `createdAt`) e (`establishmentId`, `targetType`, `targetId`).

### Seed de desenvolvimento

O script `backend/prisma/seed.ts` implementa carga inicial idempotente para desenvolvimento local. A execução é protegida por `assertLocalDatabaseUrl`, restringindo o seed a hosts locais (`127.0.0.1` / `localhost`) e lendo todas as variáveis e credenciais do ambiente (ex.: `DATABASE_URL` no formato `postgresql://<DB_USER>:<DB_PASSWORD>@127.0.0.1:5432/<DB_NAME>`), sem credenciais hardcoded.

O seed roda em uma única transação e chama um arquivo por módulo em `backend/prisma/seeds/`:

- `iam.ts`: cria o estabelecimento configurado e um segundo estabelecimento sintético, cada um com seu administrador. O papel do primeiro vem de `SEED_ADMIN_ROLE` (padrão `ADMIN`). Cria também um garçom e um caixa sintéticos em cada estabelecimento e, no primeiro, um usuário com os dois papéis. Os usuários do seed recebem a senha definida no ambiente.
- `menu.ts` e `tables.ts`: pontos de extensão, ainda sem dados.

Ao repetir o seed, os papéis desses vínculos voltam ao que ele declara. Essas mudanças não geram auditoria.

O seed recusa contas com vínculo em outro estabelecimento, inclusive as dos administradores. Por isso, trocar `SEED_ESTABLISHMENT_SLUG` em banco já semeado faz o seed falhar.

## Integridade e isolamento multi-tenant

- Migrações versionadas e fronteiras transacionais explícitas (incluindo advisory locks por sessão/usuário nas operações críticas de autenticação).
- Toda entidade com escopo organizacional deve suportar isolamento por tenant (`establishmentId`). Um schema, por si só, não oferece isolamento de segurança; a autorização e o escopo são impostos no servidor.
- Valores financeiros autoritativos (pedidos e caixa operacional futuros) usam centavos/inteiros ou tipos numéricos exatos, nunca ponto flutuante.
- Preservar histórico e trilha de auditoria de pedidos, movimentações de caixa e eventos de autenticação.
- Os contratos públicos (`@castro-pizzaria/contracts`) devem ocultar os tipos gerados pelo ORM.
- Não criar modelos de negócio sem aprovação no escopo correspondente.

## Estratégia e pendências futuras

- **Separação lógica por schemas:** A organização futura por schemas dedicados (por exemplo, `identity`, `organizations`, `catalog`, `tables`, `orders`, `cashier`, `integrations`, `audit`) para os próximos módulos de negócio depende de validação antes da criação de novas estruturas.
- **Retenção de auditoria:** Definir e automatizar a política/expurgo operacional de `AuthEvent` (janela prevista de 180 dias, conforme `docs/architecture/SECURITY.md`).
- **Auditoria operacional:** Definir retenção e quem pode consultar `OperationalAuditEvent`. Não há trigger que impeça `UPDATE` ou `DELETE`.
- **Operação e produção:** Definir estratégia de backups, RPO/RTO e validar concorrência e carga em ambiente de homologação/produção.

Ver [ADR-0004](../adr/ADR-0004-prisma-postgresql.md) e [ADR-0009](../adr/ADR-0009-iam-organization-isolation.md).
