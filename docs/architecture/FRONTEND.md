# Frontend

## Stack e organização

- **Stack atual:** React, Vite, TypeScript, PWA (offline shell para arquivos estáticos e suporte à adição à tela inicial no iOS) e ESLint.
- **Propostas futuras (não instaladas nesta fase):** React Router, TanStack Query, React Hook Form, Zod no cliente, Vitest e React Testing Library. Next.js não faz parte da stack. Dependências extras exigem justificativa técnica.

Separar `app`, `pages`, `components`, `forms`, `router`, `features`, `services` (clientes de API), `hooks`, `contexts`, `lib`, `styles` e `test` conforme a necessidade. Manter formulários e componentes específicos próximos da funcionalidade. Diretórios globais contêm apenas itens realmente compartilhados. Colocar testes junto aos arquivos quando prático.

## Responsabilidades

Páginas compõem navegação e funcionalidades (cardápio público, mesas/comandas, pedidos, garçom, caixa operacional e admin). Formulários validam entradas para orientar o usuário; o servidor é responsável pela validação definitiva. Os clientes de API traduzem os contratos para uso na interface.

Não colocar cálculo financeiro autoritativo (pedidos e caixa), modelos de banco ou regras privadas do servidor na interface. Ver [ADR-0002](../adr/ADR-0002-stack.md) e [ADR-0003](../adr/ADR-0003-domain-boundaries.md).
