# ADR-0009 — IAM AWS, identidade SaaS própria e isolamento por organização

- **Status:** Accepted
- **Data:** 2026-12-18

## Contexto
A plataforma atenderá múltiplas organizações (SaaS multi-tenant) e operará recursos futuros em nuvem e dados operacionais sensíveis.

## Decisão
Aplicar privilégio mínimo, isolamento básico de rede, TLS e banco de produção não público. Toda leitura e escrita com escopo organizacional deve preservar isolamento por tenant; um schema PostgreSQL, por si só, não oferece isolamento de segurança. IAM AWS atende exclusivamente a infraestrutura futura; identidade e autorização da aplicação SaaS (papéis como garçom, caixa operacional e admin) serão próprias, validadas no servidor. Cognito não faz parte da arquitetura.

## Alternativas
Banco público, privilégio amplo, isolamento apenas por nomes de schemas ou terceirização da identidade da aplicação no Cognito. Rejeitadas.

## Consequências
Cada consulta ou mutação com escopo organizacional deve exigir e validar o contexto da organização no servidor. Falhas de autorização têm impacto crítico e pedem revisão e testes proporcionais.

## Escopo e pendências
Diretrizes aceitas. Não há contexto autenticado ou isolamento de produção implementados nesta fase. Modelo concreto de autenticação, sessão, papéis e mecanismo de isolamento em banco seguem pendentes.

## Custo
Identidade própria na aplicação evita dependência e custo por usuário de provedor externo de autenticação.

## Referências
[Segurança](../architecture/SECURITY.md) · [Banco](../architecture/DATABASE.md).
