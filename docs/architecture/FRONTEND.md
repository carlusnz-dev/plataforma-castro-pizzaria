# Frontend

## Stack e organização

- **Stack atual:** React, Vite, TypeScript, PWA (offline shell para arquivos estáticos e suporte à adição à tela inicial no iOS), Zod, ESLint, Vitest e React Testing Library.
- **Propostas futuras (não instaladas):** React Router, TanStack Query e React Hook Form. Next.js não faz parte da stack. Dependências extras exigem justificativa técnica.

Separar `app`, `pages`, `components`, `forms`, `router`, `features`, `services` (clientes de API), `hooks`, `contexts`, `lib`, `styles` e `test` conforme a necessidade. Manter formulários e componentes específicos próximos da funcionalidade. Diretórios globais contêm apenas itens realmente compartilhados. Colocar testes junto aos arquivos quando prático.

## Organização por módulo

Cada módulo declara suas rotas em `features/<módulo>/routes.tsx`, com caminho, rótulo, papéis, indicador `ready` e componente. `router/useAppRoute.ts` reúne essas listas. A navegação mostra só rotas prontas e permitidas pelos papéis.

| Rota | Papéis |
|---|---|
| `/cardapio` | `OWNER`, `ADMIN` |
| `/mesas` | `WAITER`, `CASHIER` |
| `/mesas/configuracao` | `OWNER`, `ADMIN` |

**Estado:** as três rotas estão reservadas (`ready: false`, sem tela). Elas não aparecem na navegação. Quem tem o papel é levado ao início. Quem não tem vê "Acesso negado.".

A rota pública `/c/:slug` é resolvida em `App.tsx` antes do `AuthProvider`, sem consultar sessão. A página ainda não busca dados e sempre mostra "Cardápio indisponível.".

`services/httpClient.ts` contém a fábrica da requisição autenticada, com renovação do token. `services/authApi.ts` a instancia como `authorizedFetch`. Os contratos ficam separados por módulo em `packages/contracts/src/`.

## Responsabilidades

Páginas compõem navegação e funcionalidades (cardápio público, mesas/comandas, pedidos, garçom, caixa operacional e admin). Formulários validam entradas para orientar o usuário; o servidor é responsável pela validação definitiva. Os clientes de API traduzem os contratos para uso na interface.

Não colocar cálculo financeiro autoritativo (pedidos e caixa), modelos de banco ou regras privadas do servidor na interface. Ver [ADR-0002](../adr/ADR-0002-stack.md) e [ADR-0003](../adr/ADR-0003-domain-boundaries.md).
