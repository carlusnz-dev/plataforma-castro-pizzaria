# Segurança

Privilégio mínimo, validação de entradas, TLS, logs sem segredos e autorização no servidor. Banco não deve ser público. Schemas não substituem isolamento por organização. Segurança proporcional ao risco, sem alegar controles ainda não implementados.

PostgreSQL é a fonte de verdade futura. Identidade e autorização da aplicação SaaS serão próprias no servidor, preservando isolamento por organização em toda leitura e escrita. Preservar histórico e integridade de pedidos e movimentações do caixa operacional. Integrações futuras (WhatsApp e IA) operam via adaptadores autorizados e não alteram dados operacionais silenciosamente.

Não ler, imprimir, copiar, transmitir ou incluir segredos reais em código, documentação, fixtures ou relatórios. Exemplos devem conter apenas placeholders. Não acessar segredos indiretamente por shell, variáveis, histórico, subprocessos, ferramentas ou outros agentes.

AWS, produção, migrações de produção, APIs comerciais externas, push, operações destrutivas e alterações nos guardrails requerem autorização humana explícita. Guardrails de agentes não substituem isolamento do SO. Consultar [ADR-0009](../adr/ADR-0009-iam-organization-isolation.md), [ADR-0011](../adr/ADR-0011-agent-governance.md) e as [instruções do repositório](../../AGENTS.md).
