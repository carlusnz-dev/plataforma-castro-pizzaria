# Padrões de código

TypeScript estrito. Usar ESLint e Prettier quando configurados. Aplicar YAGNI, KISS, DRY e SOLID com pragmatismo. Evitar abstração especulativa.

- Separar domínio de framework e infraestrutura.
- Validar entradas externas com Zod.
- Evitar `any` e preservar tipos explícitos.
- Nunca usar ponto flutuante em cálculo financeiro autoritativo.
- Não atravessar fronteiras privadas de módulo nem expor entidades Prisma.
- Segredos não entram em código, logs, documentação ou fixtures.
- Colocar testes junto à implementação quando prático.

Usar Conventional Commits em mensagens de commit. Documentar o projeto em português brasileiro e manter os nomes no código consistentes com o ecossistema técnico. Ver [Backend](BACKEND.md), [Frontend](FRONTEND.md) e [ADRs](../adr/README.md).
