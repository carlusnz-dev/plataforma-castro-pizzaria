# ADR-0007 — Transactional Outbox e SQS

- **Status:** Proposed
- **Data:** 2026-12-18

## Contexto
Eventos assíncronos futuros (como notificações e integrações de WhatsApp/IA) podem precisar sobreviver a interrupções sem perda entre o commit no banco e a publicação em fila.

## Decisão proposta
Avaliar o padrão Transactional Outbox associado a filas SQS e DLQ quando houver requisitos assíncronos que justifiquem.

## Alternativas
Publicação direta durante a transação, polling simples ou processamento síncrono conforme requisitos reais.

## Consequências
Exige armazenamento de eventos, publicação idempotente, deduplicação, retenção e gestão de DLQ.

## Escopo e pendências
Nenhum schema, evento ou fila foi aprovado ou criado. Definir casos de uso, garantias de entrega, idempotência e custos antes da implementação.

## Custo
SQS e execução do distribuidor geram custos a dimensionar quando os fluxos existirem.

## Referências
[Backend](../architecture/BACKEND.md) · [ADR-0006](ADR-0006-scheduled-operation.md).
