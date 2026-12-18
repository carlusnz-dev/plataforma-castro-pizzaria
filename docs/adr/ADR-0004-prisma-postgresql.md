# ADR-0004 — Prisma e PostgreSQL (direção futura)

- **Status:** Accepted
- **Data:** 2026-12-18

## Contexto
A operação multi-tenant de pedidos, comandas e caixa operacional exigirá integridade relacional, migrações versionadas e regras financeiras seguras na evolução para produção.

## Decisão
PostgreSQL é a fonte de verdade futura e Prisma é a direção prevista como adaptador de persistência. Usar migrações versionadas, fronteiras transacionais explícitas, centavos/inteiros ou tipos numéricos exatos para dinheiro (nunca ponto flutuante) e preservar histórico de pedidos e movimentações de caixa.

## Alternativas
Outros bancos relacionais ou uso de ponto flutuante para valores financeiros foram descartados.

## Consequências
Nem PostgreSQL nem Prisma estão instalados nesta fase. Contratos públicos devem ocultar tipos gerados pelo ORM quando adotado.

## Escopo e pendências
Direção futura aceita. Versões exatas, adaptador de driver, schemas, migrações e modelos lógicos permanecem pendentes de validação antes da instalação.

## Custo
Provisionamento gerenciado (como RDS Single-AZ) depende de decisão e aprovação futuras.

## Referências
[Banco](../architecture/DATABASE.md) · [Backend](../architecture/BACKEND.md).
