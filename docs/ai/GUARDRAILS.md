# Limites e proteções dos agentes

`AGENTS.md` é a política canônica. Este resumo descreve limites conhecidos de execução local. Configuração do repositório é orientação comportamental e não substitui isolamento do sistema operacional.

- Leia somente arquivos necessários ao escopo. Nunca leia, imprima, copie ou resuma credenciais reais. Não contorne restrições por shell, histórico, builds ou subprocessos.
- Mantenha segredos fora do Git. `.gitignore` reduz inclusão acidental, mas não é controle de acesso.
- Não instale dependências, transmita dados, altere serviços externos ou incorra em custo sem autorização. AWS não pode ser provisionada no bootstrap.
- Exija autorização humana explícita para deploys, mutações em produção, integrações comerciais, push, operações destrutivas e mudanças nos guardrails.
- Preserve arquivos alheios e permaneça nos caminhos atribuídos. Se uma proteção necessária não puder ser imposta pelo CLI, documente a limitação sem afirmar que está configurada.
- Use dados sintéticos para verificar fronteiras. Nunca teste permissões lendo segredos reais.
- Revise o diff e relate verificações realmente feitas.

## Limites do runtime conhecidos

- No Codex, `glob_scan_max_depth = 16` limita descoberta por busca glob. Uma regra de caminho mais profundo pode não ser encontrada por uma varredura rasa.
- O sandbox do Codex usa um retrato dos arquivos existentes no início de cada processo. Arquivos criados depois podem não receber as mesmas regras baseadas no retrato até um novo processo.
- Regras de prefixo de comando são incompletas e não constituem uma fronteira de segurança. Não confie nelas para bloquear todas as formas de executar uma operação.
- Confiança no projeto afeta a aplicação de instruções e configurações locais. Só trabalhe com este repositório após verificar sua origem e instruções.
- Claude Code está pendente de instalação. Os formatos preparados ainda não foram validados contra um runtime instalado.
- A restrição do agente reviewer do Codex é comportamental. Não prova que o runtime remova ferramentas de escrita.
- Regras de execução do Codex podem exigir aprovação para `git push`, mas regras por prefixo não cobrem necessariamente `git -C . push` ou invocações por `pwsh`. Trate todas as formas de push como exigindo aprovação humana.
- No Windows nativo, o shell do Claude Code pode não oferecer o sandbox de shell usado em outros ambientes. Valide as proteções do Claude Code em ambiente isolado e sem credenciais antes de uso com acesso a dados reais.

Esses limites precisam ser considerados ao avaliar o risco e não devem ser apresentados como controles técnicos garantidos.
