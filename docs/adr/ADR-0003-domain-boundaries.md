# ADR-0003 — Limites de domínio, contratos e adaptadores

- **Status:** Accepted
- **Data:** 2026-12-18

## Contexto
Regras de negócio do piloto (cardápio público, mesas/comandas, pedidos, garçom, caixa operacional e admin) precisam permanecer testáveis e independentes de transporte, persistência e fornecedor.

## Decisão
Toda regra de negócio reside em `backend/src/dominio/`, organizada por contexto delimitado. O domínio não depende de Express, Prisma, AWS SDK ou HTTP. Módulos expõem contratos públicos explícitos e adaptadores locais, com composição concreta no ponto de composição. Contratos públicos não expõem modelos de persistência (como tipos Prisma).

## Alternativas
Foram descartados o acesso direto entre módulos, a lógica de negócio em controladores ou serviços de infraestrutura e chamadas HTTP internas ao próprio serviço.

## Consequências
As fronteiras ficam mais fáceis de testar e evoluir. É preciso manter contratos e adaptadores e respeitar os limites de importação.

## Escopo e pendências
Diretriz arquitetural aprovada. Estrutura concreta por contexto e ferramenta de verificação de fronteiras evoluem com a implementação.

## Custo
Evita acoplamento e chamadas de rede internas desnecessárias.

## Referências
[Backend](../architecture/BACKEND.md) · [Domínio](../domain/README.md).
