# Testes

## Ordem obrigatória de execução

```sh
pnpm install
pnpm --filter @castro-pizzaria/backend prisma:generate
pnpm build
pnpm test
```

- `contracts` é consumido a partir de `dist`, então `pnpm build` precisa rodar antes de `pnpm test`.
- **Testes de integração (em `backend/tests/`):** `auth-integration.test.ts`, `operational-audit-integration.test.ts`, `membership-migration-integration.test.ts` e `seed-iam-integration.test.ts`. Só são pulados quando `DATABASE_URL` está ausente ou vazia. URL inválida (não local ou banco que não termina em `test`) dá erro.
- **Migrations nos testes:** `auth-integration`, `operational-audit-integration` e `seed-iam-integration` precisam das migrations aplicadas no banco informado.
- **Permissão `CREATEDB`:** `membership-migration-integration` cria e remove um banco temporário próprio. O usuário de `DATABASE_URL` precisa dessa permissão.
- **Auditoria operacional:** o teste cobre gravação na mesma transação, desfazimento nos dois sentidos, recusa de ator sem vínculo no estabelecimento e horário do banco. Ele não cobre `UPDATE` ou `DELETE`, que o banco não impede.
- **Exigência no CI:** o workflow [`branch-guard.yml`](../../.github/workflows/branch-guard.yml) aplica as migrations e deve exigir ao menos um teste aprovado em cada um dos quatro arquivos. Qualquer teste pulado ou falho reprova.
- **Porta e conexão:** mantenha `CASTRO_DB_PORT` (padrão `5432`) e `DATABASE_URL` coerentes.
- **Comandos Prisma e seed:** `db:seed` e comandos Prisma não carregam `backend/.env`; exporte as variáveis no shell quando necessário.

## Diretrizes

Ferramentas em uso (já instaladas): Vitest, Supertest e React Testing Library.

Testar regras determinísticas no domínio, validação com Zod nas fronteiras, transações, isolamento por organização, integridade de pedidos/comandas/caixa operacional e adaptadores conforme implementados. Acrescentar testes de integração e contrato conforme as fronteiras forem implementadas, colocando testes junto ao código quando prático. Usar fixtures sintéticas, nunca dados de produção ou segredos. Testes de contrato devem evitar chamadas reais a terceiros.

Adicionar verificações arquiteturais dos limites de importação para proteger contratos públicos e independência do domínio. Registrar somente comandos executados e resultados reais.
