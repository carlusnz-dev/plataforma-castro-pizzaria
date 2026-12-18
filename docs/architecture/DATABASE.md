# Banco de dados

## Estratégia futura

PostgreSQL é a fonte de verdade futura prevista (com Prisma ORM como adaptador de persistência). Nem PostgreSQL nem Prisma estão instalados ou provisionados nesta fase. A proposta de separação lógica por schemas (por exemplo, `identity`, `organizations`, `catalog`, `tables`, `orders`, `cashier`, `integrations`, `audit`) depende de validação antes de criar estruturas.

## Integridade

- Migrações versionadas e fronteiras transacionais explícitas.
- Toda entidade com escopo organizacional deve suportar isolamento por tenant. Um schema, por si só, não oferece isolamento de segurança.
- Valores financeiros autoritativos (pedidos e caixa operacional) usam centavos/inteiros ou tipos numéricos exatos, nunca ponto flutuante.
- Preservar histórico e trilha de auditoria de pedidos e movimentações de caixa.
- Não criar modelos de negócio sem aprovação no escopo correspondente.

## ORM e pendências

Prisma ORM é a referência futura prevista, com adaptador de driver compatível com PostgreSQL. Validar arquitetura de schemas, adaptador, migrações e compatibilidade de versões antes de instalar dependências. Os contratos públicos devem ocultar os tipos gerados pelo ORM. Modelo lógico, chaves, retenção, implementação de isolamento, backups e RPO/RTO seguem pendentes. Ver [ADR-0004](../adr/ADR-0004-prisma-postgresql.md) e [ADR-0009](../adr/ADR-0009-iam-organization-isolation.md).
