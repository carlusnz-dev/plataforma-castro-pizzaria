# Instruções para agentes — Plataforma Castro Pizzaria

## Escopo e colaboração
- Este repositório atende à Plataforma Castro Pizzaria (SaaS multi-tenant para gastronomia). Responda e documente em português brasileiro; use identificadores em inglês, preservando `dominio`.
- Escopo do piloto: cardápio público, mesas/comandas, pedidos, garçom, caixa operacional e admin. Fora do escopo: módulo de custos, precificação, aprovação comercial e catálogo externo.
- Inspecione estado, arquivos e instruções antes de editar. Trabalhe somente nos caminhos autorizados e não sobrescreva trabalho preexistente sem entender seu propósito.
- O orquestrador planeja, atribui caminhos exclusivos, revisa resultados e relata. Executores alteram somente os caminhos atribuídos. Não delegue novamente sem necessidade.
- Valide de forma proporcional e relate com precisão o que foi executado. Não invente resultados.

## Arquitetura e produto
- Prefira monólito modular, DDD pragmático e portas/adaptadores. Evite abstrações especulativas e mantenha regras de negócio independentes de Express, Prisma, AWS e transporte.
- Respeite contratos públicos explícitos entre API, interface e pacotes compartilhados. Não exponha modelos de persistência como contratos públicos.
- Preserve isolamento por tenant/organização em toda leitura e escrita. Não há contexto autenticado ou isolamento de produção implementados nesta fase.
- Valores financeiros autoritativos (pedidos e caixa operacional) usam centavos e frações exatas; não use ponto flutuante para dinheiro. A interface não é autoridade para cálculos.
- PostgreSQL é a fonte de verdade futura, com Prisma como adaptador de persistência (não instalado nesta fase). AWS IAM atende infraestrutura futura; identidade e autorização SaaS serão próprias na aplicação.
- Integrações externas (como WhatsApp e IA futuras) operam via adaptadores explícitos, sem alterar dados operacionais silenciosamente.

## Ferramentas e execução
- Requisitos locais: Node.js 24 e pnpm 10.28.2. Scripts raiz: `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck` e `pnpm start` (API compilada). Preview da interface: `pnpm --filter @castro-pizzaria/frontend preview` (porta `4173`).
- Desenvolvimento: API em `127.0.0.1:3000`, health check `/health`; frontend em `127.0.0.1:5173`. O proxy do frontend encaminha `/health` e `/api`.
- Produção usa mesma origem e HTTPS. A interface compilada fica em `frontend/dist`. PWA offline cobre somente o shell de arquivos estáticos.
- O remoto `origin` existente usa `git@github.com:carlusnz-dev/plataforma-castro-pizzaria.git`. SSH é a convenção do projeto; conectividade autenticada não foi testada. Não altere remoto nem acesse chaves sem instrução específica.

## Documentação e segurança
- Consulte `docs/architecture/`, `docs/adr/README.md` e `docs/ai/WORKFLOW.md`. Preserve templates em `docs/templates/` e decisões aceitas; mudanças arquiteturais materiais pedem ADR sucessor.
- Não crie relatórios de sessão salvo solicitação explícita. Nunca inclua segredos, credenciais ou dados pessoais em documentação.
- Não faça commits, push, deploy, alterações de dados ou criação de recursos sem autorização explícita. Não acesse segredos ou chaves.
