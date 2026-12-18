# ADR-0001 — Monólito modular

- **Status:** Accepted
- **Data:** 2026-12-18

## Contexto
O piloto da Plataforma Castro Pizzaria começa com cardápio público, mesas/comandas, pedidos, garçom, caixa operacional e admin. Antecipar serviços distribuídos aumentaria a complexidade operacional e o custo sem requisito demonstrado.

## Decisão
Adotar monólito modular, DDD pragmático, contratos públicos explícitos, inversão de dependência e composição. Não criar microserviços só para antecipar crescimento. Ficam fora do escopo inicial módulo de custos, precificação, aprovação comercial e catálogo externo.

## Alternativas
Microserviços desde o início. Monólito sem fronteiras. Ambas rejeitadas para o estágio inicial.

## Consequências
Implantação e depuração inicialmente simples. Limites e dependências internos precisam de disciplina e validação arquitetural. Extrações futuras podem ocorrer se requisitos reais justificarem.

## Escopo e pendências
Define a forma de decomposição inicial. A definição detalhada de módulos e entidades de negócio evolui com `docs/domain/`.

## Custo
Evita custo operacional distribuído prematuro.

## Referências
[Visão arquitetural](../architecture/ARCHITECTURE.md) · [ADR-0003](ADR-0003-domain-boundaries.md).
