# Testes

Ferramentas propostas para testes (ainda não instaladas nesta fase): Vitest para testes unitários e de componentes, Supertest para HTTP e React Testing Library para interações observáveis. Acrescentar testes de integração e contrato conforme as fronteiras forem implementadas, colocando testes junto ao código quando prático.

Testar regras determinísticas no domínio, validação com Zod nas fronteiras, transações, isolamento por organização, integridade de pedidos/comandas/caixa operacional e adaptadores conforme implementados. Usar fixtures sintéticas, nunca dados de produção ou segredos. Testes de contrato devem evitar chamadas reais a terceiros.

Adicionar verificações arquiteturais dos limites de importação quando existir aplicação estruturada, protegendo contratos públicos e independência do domínio. Registrar somente comandos executados e resultados reais. O presente guia não afirma execução ou instalação de suíte de testes.
