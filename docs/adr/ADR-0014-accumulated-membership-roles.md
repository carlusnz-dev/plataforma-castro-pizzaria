# ADR-0014 — Papéis acumulados por vínculo

- **Status:** Accepted
- **Data:** 2026-12-21

## Contexto

Uma pessoa pode acumular funções no mesmo estabelecimento, como garçom e caixa. O modelo anterior guardava um único papel na coluna `Membership.role`. O [ADR-0009](ADR-0009-iam-organization-isolation.md) deixou o modelo concreto de papéis pendente. Este ADR o complementa.

## Decisão

- `MembershipRoleAssignment` guarda vários papéis por vínculo. O par (`membershipId`, `role`) é único.
- As permissões de um vínculo são a união dos seus papéis.
- Um vínculo sem papel não acessa nada. O login o desconsidera e as sessões existentes são recusadas.
- Os papéis são lidos do banco a cada requisição autenticada. O access token não os carrega.
- A migration `202612210001_membership_roles` copia o papel de cada vínculo para a nova tabela e remove `Membership.role`.
- O contrato público muda de `role` para `roles`, uma lista com ao menos um item e sem repetição.
- `OWNER` tem as operações administrativas de `ADMIN`. Sozinho, não abre mesa nem fecha comanda.
- `KITCHEN` não tem acesso a cardápio nem a mesas.

Matriz em [`backend/src/dominio/operational/policy.ts`](../../backend/src/dominio/operational/policy.ts):

| Operação | Papéis |
|---|---|
| Gerir cardápio | `OWNER`, `ADMIN` |
| Configurar mesas | `OWNER`, `ADMIN` |
| Ver o mapa de mesas | `WAITER`, `CASHIER` |
| Abrir mesa | `WAITER` |
| Fechar comanda | `CASHIER` |

## Alternativas

- **Papel único por vínculo:** descartada. Não representa quem acumula funções.
- **Lista na própria coluna de `Membership`:** descartada em favor de uma tabela de atribuições, com unicidade por par e data de criação.
- **Contas duplicadas por função:** descartada. Divide a identidade e a autoria das ações.

## Consequências

- Retirar ou conceder um papel vale na requisição seguinte, sem novo login.
- API e interface precisam usar `roles`. É uma mudança incompatível de contrato.
- A remoção da coluna não tem migration de reversão.
- A data de criação dos papéis copiados é a da migration, não a do vínculo.
- O banco não exige que um vínculo tenha ao menos um papel. A aplicação trata a ausência como falta de acesso.

## Implicações de custo

Sem serviço novo. A leitura dos papéis acompanha a consulta da sessão.

## Escopo e pendências

- Tela e API para atribuir papéis ficam pendentes. Hoje o repositório atribui papéis pela migration e pelo seed local.
- A matriz operacional ainda não é usada por nenhum endpoint, pois cardápio e mesas não têm rotas.
- A auditoria de mudanças de papel segue pendente ([ADR-0013](ADR-0013-operational-audit.md)).

## Referências

[Segurança](../architecture/SECURITY.md) · [Banco](../architecture/DATABASE.md) · [Migration](../../backend/prisma/migrations/202612210001_membership_roles/migration.sql) · [Contrato de IAM](../../packages/contracts/src/iam.ts) · [Regras propostas](../domain/regras-de-negocio-propostas-piloto.md).
