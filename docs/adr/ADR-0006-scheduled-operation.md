# ADR-0006 — Operação programada da infraestrutura

- **Status:** Proposed
- **Data:** 2026-12-18

## Contexto
Ambientes de desenvolvimento e tenants em operação comercial podem operar em janelas programadas, desde que os desligamentos preservem a integridade de pedidos e comandas em andamento.

## Decisão proposta
Avaliar a inicialização do RDS antes do expediente, a inicialização da computação após a confirmação de prontidão do banco e o encerramento da computação antes do RDS, com janela e tolerância configuráveis, extensão manual e proteção de operações críticas.

## Alternativas
Disponibilidade contínua. Operação exclusivamente manual. Avaliação pendente.

## Consequências
A operação programada pode reduzir custos de computação, exigindo automação confiável, observabilidade e tratamento de indisponibilidade. Considerar o reinício automático do RDS após sete dias de parada e custos persistentes de armazenamento e backups.

## Escopo e pendências
Proposta apenas. Definir horário de funcionamento da pizzaria/tenants, fuso, região, disponibilidade esperada e exceções antes de qualquer automação.

## Custo
Benefício líquido depende de tarifas e uso observados.

## Referências
[Infraestrutura](../architecture/INFRASTRUCTURE.md) · [ADR-0005](ADR-0005-aws-cost-first.md).
