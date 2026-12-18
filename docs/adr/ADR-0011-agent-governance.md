# ADR-0011 — Governança de desenvolvimento multiagente

- **Status:** Accepted
- **Data:** 2026-12-18

## Contexto
Codex, Claude Code e Orca/Antigravity podem apoiar o desenvolvimento, sob autoridade técnica humana e com limites reais e verificáveis.

## Decisão
Carlos é autoridade final. O orquestrador planeja, aguarda aprovação explícita antes de mutações, delega, inspeciona e relata, sem editar arquivos diretamente. Usar agentes nativos quando disponíveis, sem confundir provedores ou inventar IDs de modelo. Fluxo proporcional ao risco, caminhos de propriedade exclusivos e restrições explícitas para segredos e operações sensíveis.

## Alternativas
Execução sem aprovação humana, mistura de modelos entre provedores e contorno de controles. Descartadas.

## Consequências
Aumenta rastreabilidade e revisão. Disponibilidade real de CLIs, modelos e controles precisa ser verificada no ambiente. Governança de repositório não substitui isolamento de SO.

## Escopo e pendências
Protocolo aprovado. Roteamento de referência: Orca/Antigravity (`Gemini 4 Neon High` e `Gemini 4 Hydrogen Medium` nesta retomada), Codex (`GPT-6.2-Sol Medium` produto e papéis em `.codex/`) e Claude Code (`.claude/` com `opus`/`sonnet`, pendente de validação em runtime instalado).

## Custo
Preferir o menor modelo capaz, evitando execuções e revisões redundantes.

## Referências
[Fluxo de trabalho](../ai/WORKFLOW.md) · [Roteamento de modelos](../ai/MODEL-ROUTING.md) · [Segurança](../architecture/SECURITY.md).
