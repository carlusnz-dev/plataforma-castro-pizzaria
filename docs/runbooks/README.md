# Runbooks

Índice de procedimentos operacionais a escrever quando os componentes futuros (PostgreSQL, infraestrutura AWS e integrações WhatsApp/IA) forem implementados. Esta página não representa procedimentos testados.

## Planejados

- Inicialização e encerramento programados de infraestrutura (RDS/ECS), incluindo prontidão, ordem, janela, extensão manual e operações críticas.
- Resposta a incidentes, com classificação, comunicação, contenção, diagnóstico, recuperação e registro.
- Backup e restauração, com validação do backup, ponto de recuperação, procedimento e teste periódico.
- Operação de filas futuras, incluindo inspeção de DLQs, redrive idempotente e proteção contra repetição indevida.
- Pausa de integrações futuras (WhatsApp/IA), reconciliação e recuperação após falhas.

Cada runbook futuro deve incluir pré-requisitos, permissões, passos verificáveis, plano de reversão ou recuperação, contatos e escalonamento e evidência de teste. Nunca incluir credenciais. Confirmar autorização antes de qualquer ação em produção ou destrutiva.

[Infraestrutura](../architecture/INFRASTRUCTURE.md) · [ADR-0005](../adr/ADR-0005-aws-cost-first.md), [ADR-0006](../adr/ADR-0006-scheduled-operation.md) e [ADR-0007](../adr/ADR-0007-outbox-sqs.md).
