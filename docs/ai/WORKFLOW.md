# Workflows de desenvolvimento com agentes

Este documento orienta os sete fluxos reutilizáveis. `AGENTS.md` é a regra canônica. Os modelos em `../templates/` definem registros a preencher. Skills e comandos de cada provedor são wrappers curtos para estes fluxos.

## Regras comuns

- Antes de mutações, leia `AGENTS.md`, confira `git status` e confirme o escopo aprovado.
- O orquestrador prepara e apresenta o plano no chat. Não edita arquivos. Após aprovação humana explícita, delega toda escrita a um executor com tarefa e caminhos próprios, inclusive ADRs e relatórios.
- Respeite os caminhos atribuídos. Não amplie escopo, exponha segredos ou execute operações externas sem autorização.
- Ao concluir, confira o diff, faça validações pertinentes e relate somente o que foi realmente executado. Não faça commit ou push sem autorização explícita.
- Trabalhe em branch criada de `develop`. Envie cada branch de trabalho a `develop` por PR, depois promova `develop` a `main` por outro PR. Não faça push direto para `develop` ou `main`, nem merge sem aval humano específico.
- Antes de abrir cada PR, o orquestrador revisa diff, staging e validações. PR de trabalho não deve ter `main` como destino.

## Tamanho e risco da execução

- **Pequena**: texto, formatação ou correção isolada. Plano breve, aprovação, um executor e validação direcionada. Revisão independente só quando houver risco concreto.
- **Padrão**: endpoint, formulário ou adaptador. Plano, aprovação, implementação, revisão e testes direcionados.
- **Crítica**: IAM, isolamento de organização, cálculo financeiro, migração, infraestrutura ou operação destrutiva. Plano, aprovação, implementação, revisão independente, testes relevantes e validação final.

Paralelize apenas tarefas independentes. Evite atribuir o mesmo arquivo a mais de um executor. Se surgir mudança material de escopo, pare o trabalho dependente e peça nova decisão.

## Fluxos

### Planejar sessão (`session-plan`)
Entenda o objetivo, inspecione instruções e estado do Git, delimite inclusões e exclusões, dependências, critérios de aceite e riscos. Atribua executores e caminhos exclusivos. Apresente o plano no chat para aprovação antes de qualquer alteração. Após aprovação, o executor registra o plano no modelo [SESSION-PLAN](../templates/SESSION-PLAN.md), se o registro for necessário.

### Implementar tarefa (`implement-task`)
Após aprovação, o executor lê o contexto relevante e segue o plano. Faz a menor mudança completa dentro dos caminhos atribuídos e preserva alterações alheias. Não instala dependências, acessa serviços, usa credenciais nem altera infraestrutura sem autorização. Se surgir mudança material de escopo, interrompe a parte dependente e informa o orquestrador.

### Revisar mudança (`review-change`)
O revisor compara o diff com os critérios de aceite e os limites de arquitetura. Prioriza defeitos reproduzíveis, riscos de segurança, integridade de dados e comportamento incorreto. Informa achados com arquivo, linha, impacto e correção sugerida. Se não houver achados, declara o escopo revisado e as limitações. Não refatora durante a revisão.

### Validar mudança (`validate-change`)
O executor escolhe verificações proporcionais e relacionadas à alteração. Consulta scripts existentes antes de inventar comandos e não instala ferramentas apenas para validar documentação. Executa e relata comando e resultado, separando validação feita de pendente. Não declara teste planejado como executado.

### Criar ADR (`create-adr`)
O orquestrador identifica a decisão e delega a escrita a um executor. O executor consulta o índice e decisões existentes, usa o próximo número livre e registra contexto, decisão, alternativas, consequências, custos quando relevantes e referências no modelo [ADR](../templates/ADR.md). Decisões não aprovadas permanecem Proposed. Não altere silenciosamente ADR aceito. Atualize o índice relacionado.

### Relatar sessão (`session-report`)
O orquestrador delega a escrita do relatório a um executor de documentação. Para sessão significativa concluída, o executor usa [SESSION-REPORT](../templates/SESSION-REPORT.md) e a pasta do provedor definida no plano. Informa escopo aprovado, mudanças, validações reais, limitações e próximos passos. Não inclui transcrições, raciocínio privado, segredos ou logs desnecessários.

### Entregar handoff (`handoff`)
O executor usa [HANDOFF](../templates/HANDOFF.md) para transferir estado entre agentes ou provedores. Inclui objetivo, aprovação, arquivos tocados, estado do Git, decisões, validações, pendências e próxima ação concreta. Deixa a árvore consistente e não declara trabalho não verificado como concluído.
