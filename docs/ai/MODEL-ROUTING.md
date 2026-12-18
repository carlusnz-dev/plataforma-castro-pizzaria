# Roteamento de modelos

Os nomes abaixo são preferências de papel aprovadas para este bootstrap. Confirme os identificadores efetivamente disponíveis no provedor antes de configurar a execução. Não substitua silenciosamente um modelo indisponível.

| Papel | Modelo pretendido | Uso |
|---|---|---|
| Orca / Antigravity (retomada) | `Gemini 4 Neon (High)` / `Gemini 4 Hydrogen (Medium)` | Retomada de governança, documentação e coordenação no ambiente Orca. |
| Codex — Produto / Reviewer | `gpt-6.2-sol` (`GPT-6.2-Sol Medium`) | Modelo de produto Codex e revisão independente de alterações, sem edição. |
| Codex — Orquestração | `gpt-6.3-astra` | Planejamento e coordenação em `.codex/config.toml`. Não edita diretamente. |
| Codex — Terra | `gpt-6.1-terra` | Implementações complexas, domínio, banco e infraestrutura aprovada. |
| Codex — Luna / documentação | `gpt-6-luna` | Tarefas pequenas e isoladas, testes e documentação atribuída. |
| Claude Code (`.claude/`) | `opus` / `sonnet` (pendente de instalação) | `orchestrator` (`opus`) e execução/revisão/documentação (`sonnet`). Não confundir com Codex nem declarar disponibilidade sem validação. |

## Seleção e delegação

Use o menor modelo compatível com risco e complexidade. Orquestradores planejam, delegam, inspecionam e relatam. Executores recebem objetivo, arquivos atribuídos, restrições e critérios no [modelo de tarefa](../templates/AGENT-TASK.md). Evite delegação aninhada ou paralela quando não reduzir risco ou tempo. Não atribua o mesmo arquivo a executores concorrentes. Se o modelo indicado estiver indisponível, registre o bloqueio e peça aprovação caso a substituição mude materialmente a capacidade ou o risco.
