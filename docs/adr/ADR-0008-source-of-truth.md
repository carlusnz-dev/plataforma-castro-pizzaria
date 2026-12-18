# ADR-0008 — Fonte de verdade e integrações futuras

- **Status:** Proposed
- **Data:** 2026-12-18

## Contexto
A plataforma prevê integrações futuras com WhatsApp e IA, sem que canais externos assumam autoridade sobre dados operacionais internos (cardápio, mesas/comandas, pedidos e caixa).

## Decisão proposta
Manter o PostgreSQL (direção futura) como fonte única de verdade dos dados operacionais e tratar integrações externas (WhatsApp e IA) como adaptadores explícitos, sem alteração silenciosa de dados operacionais.

## Alternativas
Permitir mutações externas sem validação ou acoplar regras de domínio diretamente a provedores de mensageria/IA. Rejeitadas.

## Consequências
Cada integração futura precisa definir contrato, direção, idempotência, tratamento de erros e trilha de auditoria.

## Escopo e pendências
WhatsApp e IA são integrações futuras não habilitadas nesta fase. Google Sheets e MCP não fazem parte do escopo aceito.

## Custo
Não implica contratação ou ativação de serviços externos nesta fase.

## Referências
[Integrações](../integrations/README.md) · [ADR-0004](ADR-0004-prisma-postgresql.md).
