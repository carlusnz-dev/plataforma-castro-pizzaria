# ADR-0002 — Stack tecnológica inicial

- **Status:** Accepted
- **Data:** 2026-12-18

## Contexto
É necessária uma referência técnica comum para backend e frontend da Plataforma Castro Pizzaria.

## Decisão
Adotar Node.js 24, pnpm 10.28.2, TypeScript estrito, Express, Zod, React, Vite, PWA e ESLint como stack inicial. PostgreSQL, Prisma e AWS compõem a direção futura. Bibliotecas complementares (como Vitest, Supertest, Pino, React Router, TanStack Query, React Hook Form e Docker Compose) permanecem como propostas pendentes e não estão instaladas nesta fase.

## Alternativas
Foram descartados Next.js e outras opções de frameworks para a stack inicial. Novas dependências exigem justificativa técnica.

## Consequências
Compatibilidade de versões deve ser verificada oficialmente antes de fixar ou instalar pacotes complementares.

## Escopo e pendências
Stack inicial aprovada; suíte de testes, logger estruturado, banco de dados e ORM permanecem pendentes de instalação e configuração.

## Custo
Preferir dependências e serviços que atendam aos requisitos sem custo desnecessário.

## Referências
[Backend](../architecture/BACKEND.md) · [Frontend](../architecture/FRONTEND.md) · [Banco](../architecture/DATABASE.md).
