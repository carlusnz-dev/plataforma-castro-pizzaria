# ADR-0010 — Integração MCP (possibilidade futura)

- **Status:** Proposed
- **Data:** 2026-12-18

## Contexto
Como possibilidade futura herdada, clientes de modelos de linguagem (LLMs) podem eventualmente consultar ou operar capacidades da aplicação via MCP.

## Decisão proposta
Caso venha a ser adotado no futuro, expor capacidades autorizadas via adaptadores da aplicação, nunca acesso direto ao banco, priorizando leitura/consulta e exigindo autorização explícita para qualquer mutação operacional.

## Alternativas
Acesso SQL direto ou ferramentas sem autorização por organização. Rejeitadas.

## Consequências
Qualquer adoção futura exige definição de transporte, autenticação, autorização SaaS por tenant, inventário de ferramentas e auditoria.

## Escopo e pendências
Apenas possibilidade futura, sem aceite presumido nesta fase. Nenhuma ferramenta ou servidor MCP foi aprovado ou habilitado.

## Custo
A estimativa depende de eventual desenho futuro, se aprovado.

## Referências
[Integrações](../integrations/README.md) · [Segurança](../architecture/SECURITY.md).
