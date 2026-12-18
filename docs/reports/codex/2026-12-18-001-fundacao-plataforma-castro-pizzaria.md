# Relatório de sessão — Fundação da Plataforma Castro Pizzaria

- **Identificador:** 2026-12-18-001
- **Data:** 2026-12-18
- **Orquestração:** Codex GPT-6 e Orca CLI.
- **Retomada:** Gemini 4 Neon High para fundação técnica, Gemini 4 Hydrogen Medium para governança e documentação, GPT-6.2-Sol Medium para propostas e critérios do MVP.
- **Revisão independente:** GPT-6 Luna Medium, somente leitura.
- **Primeira passagem, interrompida a pedido do engenheiro:** GPT-6 Luna Medium na documentação, GPT-6.1 Terra High na base técnica e GPT-6.2-Sol Medium no domínio proposto. Os arquivos gravados foram reaproveitados na retomada.

## Escopo aprovado

Registrar a fundação, os materiais de governança e as propostas de cardápio público, controle de mesas e comandas e registro de pedidos do piloto. No encerramento, o engenheiro pediu preservar o código existente, registrar as alterações em commits locais pequenos e emitir este relatório depois dos commits. A implementação entregue cobre a inicialização da API, o health check e a página inicial da PWA. Regras de negócio, IAM da aplicação, persistência, migrações, sincronização offline e integrações ficam em etapas futuras.

A referência primária foi o checkout local da Plataforma DEZA em `feat/laboratorio-precificacao`, HEAD `3047d18`, com um relatório não rastreado já existente. A leitura complementar do GitHub confirmou a ref `main` em `55afaa2`. O projeto de referência foi consultado em modo somente leitura. [Repositório de referência](https://github.com/carlusnz-dev/deza-plataform)

## Resumo das alterações

- API Express com TypeScript estrito, configuração de host e porta validada por Zod e `GET /health`.
- Frontend React/TypeScript gerado com o scaffold oficial do Vite 7 e adaptado para mobile-first, com proxy local e PWA em modo standalone. O cache cobre o shell estático.
- Workspace pnpm, ESLint compartilhado e configurações de editor e formatação a partir das convenções da referência.
- Governança de agentes, ADRs, manuais, templates e propostas do piloto em português. As propostas têm 13 critérios de aceite e pedem validação explícita do recorte de cardápio com o estabelecimento.

## Arquivos alterados e cortes locais

| Commit | Arquivos criados, copiados ou adaptados |
| --- | --- |
| `801d4b0` | `backend/`, `frontend/`, `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.base.json`, `eslint.config.js`, `.editorconfig`, `.gitignore` e `.prettierrc.json`. |
| `efc434c` | `AGENTS.md`, `CLAUDE.md`, `.agents/`, `.codex/`, `.claude/`, `docs/ai/`, `docs/templates/` e índices de relatórios. Foram conferidos 33 caminhos correspondentes aos arquivos de governança e templates da referência. |
| `80feaf7` | `docs/adr/`, `docs/architecture/`, `docs/integrations/`, `docs/runbooks/`, `infrastructure/README.md` e `packages/README.md`. |
| `421c99e` | `README.md`, `docs/README.md` e os quatro documentos em `docs/domain/`. |

Os quatro commits estão na branch local `chore/fundacao`. Como o repositório estava sem histórico e sem identidade Git configurada, os commits usaram `Codex <codex@localhost>` apenas para esta operação. O `origin` permanece `git@github.com:carlusnz-dev/plataforma-castro-pizzaria.git`. O relatório foi gerado após os quatro commits da fundação. Em solicitação posterior, o engenheiro autorizou um commit separado para o relatório e a publicação da branch por SSH.

## Dependências instaladas

| Escopo | Versões resolvidas |
| --- | --- |
| Base | Node.js 24.24.0, pnpm 10.28.2, TypeScript 5.9.3, ESLint 10.17.0, `@eslint/js` 10.0.1, `typescript-eslint` 8.76.0, `@types/node` 24.19.5, `globals` 16.5.0, Prettier 3.10.3. |
| Lint React | `eslint-plugin-react-hooks` 7.1.1 e `eslint-plugin-react-refresh` 0.5.8. |
| Backend | Express 5.3.0, Zod 4.6.7, tsx 4.23.16 e `@types/express` 5.0.6. |
| Frontend | React e React DOM 19.3.1, Vite 7.3.8, `@vitejs/plugin-react` 5.2.0, `vite-plugin-pwa` 2.0.0, `@types/react` 19.3.4 e `@types/react-dom` 19.3.0. |

## Testes executados e resultados

| Verificação | Resultado |
| --- | --- |
| Instalação e lockfile | `pnpm install` e `pnpm install --frozen-lockfile` passaram no checkout original pelo terminal Orca. A tentativa pelo shell Antigravity recebeu `ENOENT` ao criar `node_modules`. A nova execução usou o mesmo Node 24 e dispensou a cópia isolada. |
| Lint e tipos | `pnpm lint`, `pnpm --filter @castro-pizzaria/backend lint` e `pnpm typecheck` passaram. |
| Backend | `pnpm dev` e `pnpm start` funcionaram. Health check direto e pelos proxies de dev e preview retornou HTTP 200, `{"data":{"status":"ok"}}` e `Cache-Control: no-store`. Rota inexistente retornou HTTP 404. `PORT=0` foi recusada com código de saída 1. |
| Build | `pnpm build` passou nos dois pacotes. A primeira tentativa do frontend falhou na resolução do import virtual de `workbox-window`. O registro gerado em `registerSW.js` resolveu o erro sem nova dependência direta. [Registro via vite-plugin-pwa](https://vite-pwa-org.netlify.app/guide/register-service-worker) |
| PWA | Conferidos manifest standalone, ícones PNG de 192 e 512 px, ícone de toque do iOS, `registerSW.js` e `sw.js`. No Orca, o preview a 390 px renderizou sem rolagem horizontal. Após ativar o Service Worker, o recarregamento offline exibiu a página e o aviso de conexão. A consulta a `/health` falhou offline e a inspeção do cache encontrou oito URLs estáticas e nenhuma resposta da API. |
| Dependências | `pnpm audit --prod` encontrou zero alertas. A auditoria completa encontrou quatro alertas moderados em `glob` e `minimatch`, na cadeia de build `vite-plugin-pwa → workbox-build`, sem alertas altos ou críticos. O pnpm ignorou o script de instalação do esbuild e os builds passaram. |
| Governança e Git | Conferidos 33 caminhos herdados, 167 links relativos na validação final antes deste relatório, frontmatter das skills e 27/7 linhas em `AGENTS.md` e `CLAUDE.md`. Cada corte passou em `git diff --cached --check`. A árvore ficou limpa após os quatro commits, antes da redação deste arquivo. |

## Decisões e ADRs

- Monólito modular, DDD pragmático, contratos públicos e adaptadores sob demanda. O escopo multi-tenant é uma diretriz para as futuras operações internas. [Índice de ADRs](../../adr/README.md)
- PostgreSQL e Prisma são a direção de persistência. AWS é a direção de infraestrutura. Sessões, vínculos e autorização por estabelecimento são responsabilidades futuras do IAM próprio da aplicação. [IAM e isolamento](../../adr/ADR-0009-iam-organization-isolation.md)
- A interface usa mesma origem. Produção requer HTTPS e o Service Worker exclui navegações para `/api` e `/health` do fallback. A instalação em Android e a adição à tela inicial no Safari ficam descritas no README. [Guia de instalação de PWAs](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)

## Revisão independente

| Item solicitado | Classificação do revisor | Tratamento do coordenador |
| --- | --- | --- |
| Conformidade com o escopo | Ressalva | Escopo técnico conferido e propostas do piloto registradas em Markdown. |
| Aderência à DEZA | Ressalva | O Git do sandbox do revisor recusou a leitura por `dubious ownership`. O coordenador comparou a referência local em leitura, incluindo app/server, proxy, workspace e convenções. |
| Organização dos diretórios | Ressalva | Fronteiras de domínio descritas e módulos de negócio reservados para casos de uso concretos. |
| Backend | Ressalva | Validação em execução concluída após a inspeção estática. |
| Frontend | Aprovado | Preview conferido no Chromium do Orca com viewport móvel. |
| Ferramentas | Ressalva | Instalação congelada, lint, typecheck e build confirmados. |
| Governança | Ressalva | `CLAUDE.md` simplificado e roteamento de modelos centralizado em `docs/ai/MODEL-ROUTING.md`. |
| PWA | Aprovado | Registro, build, precache e recarregamento offline verificados. |
| Segurança básica | Ressalva | Limites de produção registrados. O isolamento e o IAM próprios dependem da próxima etapa de implementação. |
| Complexidade e dependências | Ressalva | A base permaneceu concentrada no health check e no shell. Alertas transitivos de build registrados para acompanhamento. |
| Pendências e divergências | Ressalva | Runtime, artefatos de produção e Git verificados pelo coordenador. Validações em dispositivos e revisão humana continuam pendentes. |

O revisor não registrou reprovação. As classificações preservam o alcance da inspeção independente e as verificações posteriores estão registradas na terceira coluna.

## Limitações e pontos para revisão humana

- Revalidar os alertas moderados de build quando houver correção compatível na cadeia do Workbox. A auditoria de produção passou.
- Validar instalação do app em Android e iOS reais sob HTTPS. O teste atual confirmou shell offline em Chromium local.
- Confirmar fluxo e limites do piloto com garçom, caixa e admin, incluindo meia pizza, combos e adicionais, política de cancelamento, papéis, auditoria e operação manual durante queda de rede.
- Definir a identidade Git padrão e o fluxo de integração entre branches. Claude Code permanece pendente de validação em runtime.

## Próxima ação recomendada

Validar as [propostas do piloto](../../domain/README.md) com o estabelecimento. Com o recorte aceito, negociar os contratos e o isolamento do cardápio público como primeira fatia, conforme o [plano incremental](../../domain/plano-incremental-mvp.md). O IAM próprio e as permissões por estabelecimento antecedem a disponibilização dos fluxos internos.
