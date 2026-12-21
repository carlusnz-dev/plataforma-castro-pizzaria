# Comandos reutilizáveis

Use `$nome` no Codex e `/nome` no Claude Code. As skills em `.agents/skills/` e `.claude/skills/` apontam para estes fluxos. Elas não concedem autorização. Tarefas que alteram arquivos continuam sujeitas ao fluxo de aprovação de `AGENTS.md`.

| Nome | Codex | Claude Code | Resultado esperado | Referência |
|---|---|---|---|---|
| `session-plan` | `$session-plan` | `/session-plan` | Plano com escopo, atribuições, riscos e aceite. Aguarda aprovação. | [Fluxo](WORKFLOW.md#planejar-sessão-session-plan) · [modelo](../templates/SESSION-PLAN.md) |
| `implement-task` | `$implement-task` | `/implement-task` | Implementação aprovada nos caminhos atribuídos. | [Fluxo](WORKFLOW.md#implementar-tarefa-implement-task) · [tarefa](../templates/AGENT-TASK.md) |
| `review-change` | `$review-change` | `/review-change` | Achados priorizados sobre as alterações. | [Fluxo](WORKFLOW.md#revisar-mudança-review-change) · [modelo](../templates/CODE-REVIEW.md) |
| `validate-change` | `$validate-change` | `/validate-change` | Verificações executadas e limitações registradas. | [Fluxo](WORKFLOW.md#validar-mudança-validate-change) |
| `create-adr` | `$create-adr` | `/create-adr` | ADR numerado, com situação fiel à aprovação. | [Fluxo](WORKFLOW.md#criar-adr-create-adr) · [modelo](../templates/ADR.md) |
| `session-report` | `$session-report` | `/session-report` | Relato conciso da sessão concluída. | [Fluxo](WORKFLOW.md#relatar-sessão-session-report) · [modelo](../templates/SESSION-REPORT.md) |
| `handoff` | `$handoff` | `/handoff` | Contexto transferível e próxima ação clara. | [Fluxo](WORKFLOW.md#entregar-handoff-handoff) · [modelo](../templates/HANDOFF.md) |

Claude Code (versão `2.1.353`, observada em `2026-12-21`) segue sem validação formal no projeto. As skills seguem o formato previsto para o projeto. Não há cópias dos comandos em `.claude/commands/`.

## Lançamento e confiança em worktrees (runtime)

Consulte o [ADR-0012](../adr/ADR-0012-agent-runtime-permissions.md) para os detalhes e limites completos.

- **Antigravity (`agy`):** iniciar a sessão com sandbox e políticas de sessão em `.agents/agy-settings.json` (`--mode accept-edits` aprova edições automaticamente no workspace, e as 5 entradas `allow` autorizam por prefixo):

```bash
agy --sandbox --mode accept-edits --settings .agents/agy-settings.json
```

  - Ressalva: apenas a sintaxe das flags foi confirmada em documentação/`--help` (`V`); a aplicação efetiva do JSON de settings e a contenção do `--sandbox` permanecem como hipótese (`H`, não validadas em runtime).
  - Apenas quando for necessário ler metadados do Git — e **somente após confirmar previamente que o acesso fica somente leitura** (a documentação do `agy` descreve `--add-dir` como concessão de escrita) — adicionar opcionalmente `--add-dir "$REPO_PRINCIPAL/.git"` (`H`, não validado em runtime), sem tornar esse uso padrão e sempre com aspas em `"$REPO_PRINCIPAL"`. **Nunca** usar `--add-dir` com a raiz do checkout principal (expõe `.env*`). Risco residual: não há regra `deny` equivalente para `.env*` nas settings do `agy`, e a contenção do `--sandbox` deve ser validada com arquivos sintéticos antes de depender dela.

- **Codex em worktree:** configurar manualmente no `~/.codex/config.toml` local da máquina (não versionado) a confiança (*trust*) da `<worktree>` (`[projects."<worktree>"]` com `trust_level = "trusted"`) e a escrita restrita à worktree em uso na mesma tabela do perfil do projeto (`[permissions.project.filesystem]` com `"<repo-principal>/.git/worktrees/<nome-da-worktree>" = "write"`), **sem** liberar a raiz `.git/worktrees` e **sem** usar `sandbox_workspace_write`/`writable_roots` (`H`, não validado em runtime).
