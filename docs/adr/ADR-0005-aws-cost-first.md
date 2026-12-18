# ADR-0005 — AWS Cost First

- **Status:** Proposed
- **Data:** 2026-12-18

## Contexto
A plataforma prevê AWS como direção futura de infraestrutura, sujeita a decisões técnicas, análise de custo e autorização explícita.

## Decisão proposta
Avaliar topologia AWS Cost First: S3/CloudFront para interface estática, ECS ou Lambda para API/tarefas, RDS PostgreSQL, SQS/DLQs, EventBridge Scheduler, CloudWatch, ECR, IAM AWS para infraestrutura e CDK TypeScript. Manter banco privado, TLS e isolamento básico de rede. Supabase fica fora da arquitetura.

## Alternativas
Arquitetura sempre ativa com diversos serviços pagos ou provisão de recursos sem análise prévia.

## Consequências
NAT Gateway, balanceador dedicado, Multi-AZ, réplicas, RDS Proxy e múltiplas tarefas contínuas exigem análise custo-benefício aprovada antes de adoção.

## Escopo e pendências
Proposta herdada sujeita a validação. Definições de região, rede, serviço de computação da API e orçamento estão pendentes. Nenhum recurso AWS pode ser provisionado nesta fase.

## Custo
Custo é critério explícito, sem reduzir segurança essencial.

## Referências
[Infraestrutura](../architecture/INFRASTRUCTURE.md) · [ADR-0006](ADR-0006-scheduled-operation.md).
