# ADR-0012 — Permissões de runtime e sandbox para agentes

- **Status:** Accepted (aprovado por Carlos em 2026-12-21)
- **Data:** 2026-12-21
- **Relação:** Complementa o [ADR-0011](ADR-0011-agent-governance.md) (sem alterá-lo).

## Contexto

Na operação multiagente em worktrees gerenciadas pelo Orca, foram observados bloqueios e restrições de runtime entre Codex, Antigravity (`agy`), Claude Code e o próprio Orca. Os pontos abaixo distinguem o que foi verificado (`V`) do que permanece como hipótese (`H`) até validação em runtime:

- **Codex em worktrees do Orca (`H`):** ao ser lançado pelo Orca em worktree sob o diretório de workspaces, o Codex executa sem confiança (*trust*) para a worktree específica e ignora o `.codex/config.toml` do projeto.
- **Metadados Git da worktree (`H`):** o `.git` da worktree aponta para `<repo-principal>/.git/worktrees/<nome>`, fora do workspace, permanecendo somente leitura no modo `:workspace`.
- **Engine store do pnpm (`V` / `H`):** `V` (reproduzido em `2026-12-21` com `codex sandbox -P project`): o pnpm global (`12.29.0`) tenta trocar para a versão fixada pelo projeto (`10.28.2`) e falha com `ERR_PNPM_STORE_DIR_OPEN_OPERATION_LOCK`/`Read-only file system` ao abrir o lock do engine store; `H`: o lock fica em `~/.local/share/pnpm/package-manager-store/` e liberar escrita só ali basta para `pnpm typecheck`/`pnpm lint` dentro do sandbox (falta validar).
- **Antigravity (`agy`):**
  - **`V` (sintaxe confirmada em `agy --help` / documentação oficial):** aceita `--sandbox`, `--add-dir` (descrito na documentação como concessão de escrita), `--mode accept-edits|auto|plan`, `--settings <json|arquivo>` válidos apenas para a sessão e regras `permissions.allow/ask/deny` no formato `command(git status)`.
  - **`H` (não validado em runtime):** a aplicação efetiva do JSON de settings e a contenção do `--sandbox` ainda não foram testadas em runtime.
- **Claude Code (versão `2.1.353`, observada em `2026-12-21`; sem validação formal no projeto):** `"agent": "orchestrator"` em `.claude/settings.json` orienta o `orca agent launch`; executores são iniciados via terminal Orca com `claude --agent sonnet --model sonnet --effort medium`; `.claude/settings.local.json` não é propagado para as worktrees (pendente de confirmação no fluxo completo do projeto).
- **Orca (versão `1.4.312`, pacote AUR `orca-ide-bin`; observação do operador em `2026-12-21`, sem saída arquivada):** o subcomando `status` encontra-se quebrado no pacote Linux por ausência de módulo macOS; o prompt TUI do Claude não aceita `1`+`Enter` colado.

## Decisão

1. **Codex:**
   - Liberar escrita apenas em `~/.local/share/pnpm/package-manager-store` (**não** o `PNPM_HOME`, **não** os stores de pacotes `store/v*` e **não** o cache) na configuração do projeto (`.codex/config.toml`).
   - Manter a confiança (*trust*) por worktree e a permissão de escrita restrita à worktree em uso no arquivo local `~/.codex/config.toml` de cada máquina (não versionado), usando a mesma tabela `[permissions.project.filesystem]` do perfil do projeto e placeholders sem nome de usuário real (**não** liberar a raiz `<repo-principal>/.git/worktrees` e **não** usar `sandbox_workspace_write`/`writable_roots`, pois mistura mecanismos e pode anular o perfil `project`; hipótese `H`, não validada em runtime):

```toml
[projects."<worktree>"]
trust_level = "trusted"

[permissions.project.filesystem]
"<repo-principal>/.git/worktrees/<nome-da-worktree>" = "write"
```

   - Operações de `git commit` e `git push` permanecem com `prompt` em `.codex/rules/default.rules`.

2. **Antigravity (`agy`):**
   - Lançar a sessão com (`--mode accept-edits` aprova edições automaticamente no workspace):

```bash
agy --sandbox --mode accept-edits --settings .agents/agy-settings.json
```

   - Apenas quando for necessário ler metadados do Git da worktree — e **somente após confirmar previamente que o acesso fica somente leitura** (já que a documentação do `agy` descreve `--add-dir` como concessão de escrita) — pode-se adicionar opcionalmente `--add-dir "$REPO_PRINCIPAL/.git"` (`H`, não validado em runtime), sem tornar esse uso padrão e sempre com aspas em `"$REPO_PRINCIPAL"`. **Nunca** passar a raiz do checkout principal em `--add-dir` (expõe arquivos `.env*` e segredos locais).
   - O arquivo `.agents/agy-settings.json` define `allow` **por prefixo** para 5 entradas (`git status`, `git diff`, `git log`, `pnpm typecheck` e `pnpm lint`) e `ask` para `git commit` e `git push`. A sintaxe das flags foi confirmada em documentação/`--help` (`V`), enquanto a aplicação efetiva do JSON de settings e a contenção do `--sandbox` permanecem como hipótese (`H`).

3. **Claude Code:**
   - Manter `"agent": "orchestrator"` em `.claude/settings.json`.
   - Executar agentes executores via terminal Orca com `claude --agent sonnet` (com `--model sonnet --effort medium`).
   - **Não** adicionar `Bash` ao perfil `sonnet` nem alterar perfis neste momento (alternativa avaliada e adiada).

4. **Orca:**
   - Confirmar prompts interativos diretamente com `Enter` (sem colar `1`+`Enter`).
   - Tratar a falha de `orca status` como bug conhecido do pacote Linux.

5. **Controles explicitamente proibidos:**
   - É proibido utilizar `danger-full-access`, `--dangerously-bypass-approvals-and-sandbox`, `--dangerously-skip-permissions` ou `toolPermission always-proceed`.

## Alternativas

- **Execução sem sandbox ou sem aprovações (`danger-full-access`, flags `--dangerously-*`, `always-proceed`):** descartada por violar o princípio de menor privilégio, a governança do [ADR-0011](ADR-0011-agent-governance.md) e os controles de segurança do repositório.
- **Adicionar `Bash` ao perfil `sonnet` ou alterar perfis do Claude Code agora:** avaliada e adiada para evitar ampliação prematura da superfície de execução antes de validar o fluxo atual.
- **Versionar caminhos absolutos locais no repositório:** descartada para não acoplar o versionamento a diretórios e nomes de usuário específicos de cada máquina.
- **Alinhar o pnpm global à versão fixada (`10.28.2`, por exemplo via `corepack`) ou rodar o pnpm fora do sandbox:** evita liberar escrita e é preferível quando possível.

## Consequências

- Separa claramente permissões versionadas do projeto (`.codex/config.toml`, `.codex/rules/default.rules`, `.agents/agy-settings.json`, `.claude/settings.json`) da configuração local por máquina (`~/.codex/config.toml`).
- Mantém `git commit` e `git push` sob confirmação explícita, preservando a autoridade humana definida no [ADR-0011](ADR-0011-agent-governance.md).
- Exige configuração local por worktree no `~/.codex/config.toml` e uso explícito das flags de sessão no lançamento do `agy` e do `claude`.

## Implicações de custo

Sem impacto direto de custo em infraestrutura. A manutenção de executores Claude em `sonnet` com esforço `medium` preserva o direcionamento de menor modelo capaz definido no [ADR-0011](ADR-0011-agent-governance.md).

## Escopo e pendências

Riscos residuais e pendências conhecidas:

- **Validação em runtime pendente:** a sintaxe exata das chaves de filesystem no Codex (incluindo `[permissions.project.filesystem]` local por worktree), o uso opcional e condicionado de `--add-dir "$REPO_PRINCIPAL/.git"` no `agy`, a aplicação efetiva do JSON de settings e a contenção do `--sandbox` no `agy` **não foram validados em runtime** (`H`; apenas a sintaxe das flags/regras do `agy` foi confirmada em documentação/`--help`, `V`).
- **Proteção de `.env*` e contenção do `--sandbox` no `agy`:** não há regra `deny` equivalente para arquivos `.env*` nas settings do `agy` (risco residual); a proteção continua dependente das regras de governança e da revisão humana, e a contenção efetiva do `--sandbox` deve ser validada com arquivos sintéticos antes de depender dela.
- **Liberação do pnpm no Codex:** a liberação de `~/.local/share/pnpm/package-manager-store` só foi validada quanto à sintaxe; confirmar `pnpm typecheck`/`pnpm lint` dentro de `codex sandbox -P project` após o merge.
- **Instalação de dependências em worktree:** `pnpm install` em worktree continua exigindo rede (bloqueada no sandbox), então o `pnpm install` segue com o coordenador (rede bloqueada).
- **Claude Code sem validação formal:** o uso do Claude Code (`2.1.353`, observado em `2026-12-21`) no projeto segue sem validação formal, e o prompt TUI requerer confirmação manual com `Enter` decorre de observação do operador em `2026-12-21`, sem saída arquivada.
- **Limitações do Orca:** `orca status` quebrado no pacote Linux `orca-ide-bin` (`1.4.312`) decorre de observação do operador em `2026-12-21`, sem saída arquivada.

## Referências

- [ADR-0011 — Governança de desenvolvimento multiagente](ADR-0011-agent-governance.md)
- [Fluxo de trabalho](../ai/WORKFLOW.md)
- [Segurança](../architecture/SECURITY.md)
