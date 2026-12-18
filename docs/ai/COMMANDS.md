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

Claude Code não está instalado. As skills seguem o formato previsto para o projeto. Não há cópias dos comandos em `.claude/commands/`.
