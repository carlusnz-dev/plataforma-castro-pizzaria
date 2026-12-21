# Decisões de arquitetura

ADRs registram decisões e limites. `Accepted` significa direção explicitamente solicitada para a Plataforma Castro Pizzaria (não implica implementação concluída). `Proposed` identifica recomendação herdada, possibilidade futura ou decisão pendente de ratificação. Mudança material de decisão aceita requer um novo ADR sucessor, preservando o registro histórico.

| ID | Decisão | Status |
|---|---|---|
| [0001](ADR-0001-modular-monolith.md) | Monólito modular | Accepted |
| [0002](ADR-0002-stack.md) | Stack tecnológica inicial | Accepted |
| [0003](ADR-0003-domain-boundaries.md) | Limites de domínio, contratos e adaptadores | Accepted |
| [0004](ADR-0004-prisma-postgresql.md) | Prisma e PostgreSQL (direção futura) | Accepted |
| [0005](ADR-0005-aws-cost-first.md) | AWS Cost First | Proposed |
| [0006](ADR-0006-scheduled-operation.md) | Operação programada da infraestrutura | Proposed |
| [0007](ADR-0007-outbox-sqs.md) | Transactional Outbox e SQS | Proposed |
| [0008](ADR-0008-source-of-truth.md) | Fonte de verdade e integrações futuras | Proposed |
| [0009](ADR-0009-iam-organization-isolation.md) | IAM AWS, identidade SaaS própria e isolamento por organização | Accepted |
| [0010](ADR-0010-mcp.md) | Integração MCP (possibilidade futura) | Proposed |
| [0011](ADR-0011-agent-governance.md) | Governança de agentes | Accepted |
| [0012](ADR-0012-agent-runtime-permissions.md) | Permissões de runtime e sandbox para agentes | Accepted |
| [0013](ADR-0013-operational-audit.md) | Auditoria operacional em tabela própria e na mesma transação | Accepted |
| [0014](ADR-0014-accumulated-membership-roles.md) | Papéis acumulados por vínculo | Accepted |

Registro de 2026-12-18. A aprovação das direções principais não transforma escolhas herdadas ou pendências em decisões fechadas.
