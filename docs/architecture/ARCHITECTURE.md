# Arquitetura

## Objetivo e limites

A Plataforma Castro Pizzaria é um SaaS multi-tenant para gastronomia. O piloto cobre **cardápio público, mesas/comandas, pedidos, garçom, caixa operacional e admin**. Ficam fora de escopo módulo de custos, precificação, aprovação comercial, catálogo externo e ERP completo.

## Visão

Monólito modular com domínio isolado da infraestrutura. Os módulos se comunicam por contratos públicos e adaptadores locais. Integrações externas futuras (WhatsApp e IA) ficam atrás de portas. PostgreSQL é a fonte de verdade futura. Identidade e autorização SaaS serão próprias na aplicação, e a interface React não contém regras autoritativas de cálculo ou autorização.

## Princípios

- DDD pragmático, limites explícitos e dependências apontando para o domínio.
- Regras determinísticas, integridade forte, transações explícitas e isolamento por organização.
- Evolução incremental, atenção aos custos e segurança proporcional à exposição.
- Preferir composição e evitar herança desnecessária. Aplicar YAGNI, KISS, DRY e SOLID com pragmatismo.
- Sem microserviços ou abstrações genéricas sem requisito demonstrado.

## Guias

[Backend](BACKEND.md) · [Frontend](FRONTEND.md) · [Banco](DATABASE.md) · [Infraestrutura](INFRASTRUCTURE.md) · [Segurança](SECURITY.md) · [Testes](TESTING.md) · [Padrões de código](CODING-STANDARDS.md) · [ADRs](../adr/README.md).

Este é um guia documental inicial. Não afirma que banco, autenticação ou infraestrutura já foram implementados.
