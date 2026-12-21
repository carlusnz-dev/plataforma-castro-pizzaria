# ADR-0013 — Auditoria operacional em tabela própria e na mesma transação

- **Status:** Accepted
- **Data:** 2026-12-21

## Contexto

As [regras propostas do piloto](../domain/regras-de-negocio-propostas-piloto.md) pedem um registro de auditoria gravado junto com cada alteração operacional ou administrativa. O `AuthEvent` existente registra apenas eventos de autenticação. Ele não tem estabelecimento, alvo nem a mudança feita.

## Decisão

- Criar a tabela `OperationalAuditEvent`, separada de `AuthEvent`.
- Cada registro guarda estabelecimento, ator, ação, tipo e ID do alvo, mudança (`changes`, JSON), motivo opcional (`reason`) e horário.
- A auditoria é gravada na mesma transação da mudança. Se uma falhar, a outra é desfeita. O gravador (`writeOperationalAudit`) recebe o cliente da transação de quem executa a mudança.
- O horário vem do banco, pelo default `transaction_timestamp()`. Ele marca o início da transação, não o commit. A entrada do gravador não tem campo de horário.
- A chave estrangeira composta (`actorUserId`, `establishmentId`) -> `Membership(userId, establishmentId)` garante que o ator tenha vínculo com o mesmo estabelecimento.
- A aplicação só insere registros.
- Não há endpoint de consulta.

As ações previstas são `MENU_PUBLISHED`, `MENU_UNPUBLISHED`, `MENU_ITEM_CREATED`, `MENU_ITEM_UPDATED`, `TABLE_CREATED`, `TABLE_UPDATED`, `TAB_OPENED` e `TAB_CLOSED`. Os alvos são `MENU`, `MENU_ITEM`, `TABLE` e `TAB`.

## Alternativas

- **Reutilizar `AuthEvent`:** descartada. Misturaria autenticação com operação, com campos, retenção e acesso diferentes.
- **Log em arquivo:** descartada. Não participa da transação do banco e não garante o vínculo entre ator e estabelecimento.
- **Gravação assíncrona:** descartada. A mudança poderia ser confirmada sem o registro correspondente.

## Consequências

- Uma falha na auditoria impede a operação.
- Cada caso de uso precisa chamar o gravador dentro da sua transação. O banco não obriga isso. O tipo do parâmetro recusa o `PrismaClient` raiz. A proteção é só de tipagem: um cliente antes convertido para `Prisma.TransactionClient` ainda passa.
- **Limitação:** não há trigger nem revogação de privilégio nas migrations que impeça `UPDATE` ou `DELETE`. "Somente inserção" é uma regra da aplicação. Quem tiver acesso de escrita ao banco pode alterar ou apagar registros.
- A chave estrangeira confirma que o vínculo existe. Ela não verifica se o vínculo está ativo nem se o ator tem o papel exigido. Essa autorização é responsabilidade do caso de uso.
- O banco não valida o conteúdo de `changes`. Quem grava deve evitar segredos e dados pessoais desnecessários.

## Implicações de custo

Usa o PostgreSQL já adotado, sem serviço novo. A tabela cresce enquanto não houver política de retenção.

## Escopo e pendências

- Hoje nenhum módulo grava auditoria. Os routers de cardápio e mesas estão vazios. O gravador é exercitado apenas pelo [teste de integração](../../backend/tests/operational-audit-integration.test.ts).
- Retenção e expurgo seguem pendentes.
- Quem pode consultar o histórico segue pendente.
- As regras propostas também pedem auditoria de vínculo, papel, pedido e cancelamento. Essas ações e alvos ainda não existem nos enums.

## Referências

[Banco](../architecture/DATABASE.md) · [Segurança](../architecture/SECURITY.md) · [Schema](../../backend/prisma/schema/audit.prisma) · [Migration](../../backend/prisma/migrations/202612210002_operational_audit/migration.sql) · [ADR-0009](ADR-0009-iam-organization-isolation.md).
