# Infraestrutura

Área reservada para definições futuras de infraestrutura como código (AWS CDK com TypeScript, quando aprovado). Nenhum recurso AWS foi criado ou provisionado, e não há módulos vazios nesta fase.

## Orientação de uso

- Siga [`docs/architecture/INFRASTRUCTURE.md`](../docs/architecture/INFRASTRUCTURE.md), [`docs/adr/README.md`](../docs/adr/README.md) e [`AGENTS.md`](../AGENTS.md).
- Crie subdiretórios (como `stacks/` ou `constructs/`) apenas quando houver código IaC aprovado.
- Não inclua estado Terraform, credenciais, chaves ou configuração específica de conta.
- Autorização humana explícita é obrigatória antes de qualquer provisionamento ou execução em nuvem.
