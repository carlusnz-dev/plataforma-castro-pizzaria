# Backend

## Stack atual e direção futura

- **Stack atual:** Node.js 24 LTS, TypeScript estrito, Express, Zod, ESLint, PostgreSQL, Prisma ORM, Vitest e Supertest.
- **Proposta futura (não instalada):** Pino. Antes de instalar ou fixar novas versões, conferir compatibilidade na documentação oficial e nos metadados dos pacotes.

## Organização por módulo

| Parte | Cardápio (`menu`) | Mesas (`tables`) |
|---|---|---|
| Router | `backend/src/modules/menu/router.ts` | `backend/src/modules/tables/router.ts` |
| Rotas reservadas | `/api/menu`, `/api/public/menus` | `/api/tables`, `/api/table-map`, `/api/tabs` |
| Contrato | `packages/contracts/src/menu.ts` | `packages/contracts/src/tables.ts` |
| Schema | `backend/prisma/schema/menu.prisma` | `backend/prisma/schema/tables.prisma` |
| Seed | `backend/prisma/seeds/menu.ts` | `backend/prisma/seeds/tables.ts` |

**Estado:** há contratos, routers vazios e rotas reservadas. As regras de cardápio e mesas ainda não existem. Schema e seed dos dois módulos estão vazios. As rotas reservadas respondem com o 404 padrão.

`server.ts` compõe as dependências e `app.ts` monta os routers. Os contratos ficam separados por módulo (`common`, `iam`, `menu`, `tables`) e são exportados por `packages/contracts/src/index.ts`.

Os erros de domínio usam `DomainError` (`backend/src/dominio/errors.ts`). `app.ts` traduz o código em status HTTP e mensagem. `dominio/operational/` reúne a matriz de papéis e o tipo da entrada de auditoria. O gravador fica em `backend/src/infrastructure/audit/`.

## Fronteiras

- `bootstrap/` reúne composição e inicialização. `config/` reúne a configuração validada.
- `dominio/` concentra a lógica de negócio por contexto. `shared/` contém apenas conceitos compartilhados.
- `modules/` contém adaptadores de aplicação e de transporte com contratos explícitos.
- `infrastructure/` reúne persistência, mensageria e integrações técnicas futuras.
- `middlewares/` e `handlers/` têm responsabilidades explícitas nas fronteiras do sistema.

Controladores tratam transporte. Serviços orquestram casos de uso. Repositórios persistem dados. Contratos definem interfaces públicas. Adaptadores traduzem contratos e implementações. O arquivo de entrada de cada módulo expõe somente sua interface pública. A composição concreta ocorre no ponto de composição. Um módulo não importa controladores, serviços ou repositórios privados de outro. Contratos não expõem entidades Prisma.

Zod valida entradas não confiáveis e respostas externas. Dentro do mesmo processo, os módulos se comunicam por contratos públicos e adaptadores locais. APIs independentes se comunicam via HTTP. Eventos assíncronos e filas são opções futuras quando houver requisito demonstrado. O domínio não depende de Express, Prisma, AWS SDK ou transporte HTTP.

Adicionar testes e verificações das fronteiras de importação conforme a implementação evoluir. Ver [Banco](DATABASE.md), [ADR-0003](../adr/ADR-0003-domain-boundaries.md) e [ADR-0004](../adr/ADR-0004-prisma-postgresql.md).
