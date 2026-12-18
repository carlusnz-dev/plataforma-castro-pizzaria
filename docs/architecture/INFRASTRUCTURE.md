# Infraestrutura

## Direção futura

A AWS é a direção futura de infraestrutura (sujeita a decisões, análise de custo e autorização). Supabase fica fora da arquitetura. Propostas herdadas para avaliação incluem S3 e CloudFront para interface estática, ECS Fargate ou Lambda para API/tarefas, RDS PostgreSQL, SQS/DLQs, EventBridge Scheduler, CloudWatch, ECR, IAM AWS para infraestrutura e AWS CDK com TypeScript. Identidade e autorização da aplicação SaaS serão próprias, não via Cognito.

## Custo e segurança

A diretriz AWS Cost First (proposta herdada) prioriza o controle de custos e preserva a segurança essencial. NAT Gateway, balanceadores dedicados, réplicas, RDS Proxy, endpoints VPC desnecessários, Multi-AZ e múltiplas tarefas contínuas dependem de análise custo-benefício aprovada. Isolamento de rede, privilégio mínimo, TLS e banco não público são requisitos.

Nenhum recurso AWS deve ser criado, alterado ou removido nesta fase. Ver [ADR-0005](../adr/ADR-0005-aws-cost-first.md) e [ADR-0009](../adr/ADR-0009-iam-organization-isolation.md).

## Operação programada

Como proposta pendente, avaliar inicialização e encerramento programados de banco e computação conforme janelas operacionais da pizzaria/tenants, considerando fuso explícito, manutenção, proteção de operações em andamento e custos persistentes de armazenamento e backups. Ver [ADR-0006](../adr/ADR-0006-scheduled-operation.md).
