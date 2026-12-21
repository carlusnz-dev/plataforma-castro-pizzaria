# Segurança

Privilégio mínimo, validação de entradas, TLS, logs sem segredos e autorização no servidor. Banco não deve ser público. Schemas não substituem isolamento por organização. Segurança proporcional ao risco, sem alegar controles ainda não implementados.

PostgreSQL é a fonte de verdade. Identidade e autorização da aplicação SaaS são próprias no servidor, preservando isolamento por organização em toda leitura e escrita. Preservar histórico e integridade de pedidos e movimentações do caixa operacional. Integrações futuras (WhatsApp e IA) operam via adaptadores autorizados e não alteram dados operacionais silenciosamente.

Não ler, imprimir, copiar, transmitir ou incluir segredos reais em código, documentação, fixtures ou relatórios. Exemplos devem conter apenas placeholders (como `<DB_USER>`, `<DB_PASSWORD>`, `<JWT_SECRET>`). Não acessar segredos indiretamente por shell, variáveis, histórico, subprocessos, ferramentas ou outros agentes.

AWS, produção, migrações de produção, APIs comerciais externas, push, operações destrutivas e alterações nos guardrails requerem autorização humana explícita. Guardrails de agentes não substituem isolamento do SO. Consultar [ADR-0009](../adr/ADR-0009-iam-organization-isolation.md), [ADR-0011](../adr/ADR-0011-agent-governance.md) e as [instruções do repositório](../../AGENTS.md).

## Autenticação própria e gestão de sessão (`/api/auth/*`)

A autenticação é gerenciada exclusivamente pela API (`/api/auth/*`), sem delegação a provedor externo de identidade:

- **Hashing de senhas:** Argon2id (`memoryCost: 19 * 1024`, `timeCost: 2`, `parallelism: 1`). Para mitigar enumeração de usuários por tempo de resposta, o login executa hash sintético anti-enumeração com fila limitada de concorrência quando o identificador não corresponde a um usuário ativo.
- **Access token:** JWT assinado com `HS256`, validade de 15 minutos (limitada à expiração absoluta da sessão), mantido exclusivamente em memória no frontend (nunca em `localStorage` ou `sessionStorage`).
- **Refresh token:** Token opaco de 256 bits, armazenado no banco apenas como hash SHA-256 e entregue ao cliente em cookie `HttpOnly`, `SameSite=Strict` e `Secure` em produção (`__Secure-CastroRefresh` em produção; `castro_refresh` em desenvolvimento HTTP local).
- **Ciclo de vida da sessão:**
  - Validade absoluta de **30 dias**, exigindo novo login após esse período.
  - Rotação atômica de refresh token com advisory locks por sessão/usuário (`session:<id>`, `user:<id>`), garantindo que verificações e hashing Argon2id ocorram fora da transação de banco.
  - Postura estrita contra reutilização: caso um refresh token já revogado/rotacionado seja reapresentado, a sessão e seus tokens são revogados imediatamente e o evento `TOKEN_REUSE_DETECTED` é registrado.
  - A troca de senha (`POST /api/auth/change-password`) revoga todas as sessões ativas do usuário.
  - Usuários, estabelecimentos ou vínculos (`Membership`) inativos são bloqueados na autenticação, na renovação e nas rotas autenticadas.

## CSRF, rate limiting e cabeçalhos HTTP

- **Proteção CSRF:** Combinação de validação de `Origin` contra allowlist configurada e double-submit cookie assinado com HMAC-SHA256 (`__Host-CastroCsrf` em produção / `castro_csrf` em dev HTTP) comparado com o header `X-CSRF-Token`.
- **Rate limiting no login:** Implementação em memória (`InMemoryLoginRateLimiter`) com dois baldes independentes em janela de 15 minutos:
  - Balde por par `(ip, identifier)`: limite de 5 falhas em 15 minutos, limpo após login bem-sucedido.
  - Balde por `ip`: limite de 20 falhas em 15 minutos, **não** limpo após login bem-sucedido (mitigação contra *password spraying*).
  - *Nota de escala:* antes de escalar horizontalmente múltiplas instâncias da API, o rate limiter em memória deve ser substituído por store compartilhado (ex.: Redis ou PostgreSQL).
- **Cache HTTP:** Todas as respostas da API incluem `Cache-Control: no-store`.

## Isolamento por estabelecimento no servidor

O isolamento multi-tenant é imposto no servidor pelos middlewares `requireAuth`, `requireRoles`, `requireEstablishmentAccess` e pela operação `revokeSession`. O servidor deriva o estabelecimento e os papéis diretamente da sessão autenticada e do vínculo persistido no banco, sem confiar em identificador de tenant enviado arbitrariamente pelo cliente.

## Papéis por vínculo

Um vínculo pode ter vários papéis ([ADR-0014](../adr/ADR-0014-accumulated-membership-roles.md)).

- As permissões são a união dos papéis. `requireRoles` aceita o acesso se ao menos um papel do vínculo estiver na lista exigida.
- Os papéis são lidos do banco a cada requisição autenticada.
- Vínculo sem papel não acessa nada: o login é recusado e a sessão existente deixa de valer.
- `OWNER` e `ADMIN` podem revogar sessões de outros usuários no mesmo estabelecimento, pela operação `revokeSession` (ainda sem endpoint).
- A matriz operacional está em `backend/src/dominio/operational/policy.ts`. `OWNER`, sozinho, não abre mesa nem fecha comanda. `KITCHEN` não acessa cardápio nem mesas.
- Ainda não há tela ou API para atribuir papéis.

A navegação da interface também filtra por papéis. Ela não substitui a autorização no servidor.

## Auditoria operacional

`OperationalAuditEvent` é separada de `AuthEvent` e gravada na mesma transação da mudança ([ADR-0013](../adr/ADR-0013-operational-audit.md)). A aplicação só insere, mas o banco não impede `UPDATE` ou `DELETE`. Não há endpoint de consulta. Nenhum módulo grava eventos ainda. Retenção e quem pode consultar seguem pendentes.

## Segurança no PWA

O Service Worker (`vite-plugin-pwa`) realiza precache exclusivamente do shell estático da aplicação. A configuração `navigateFallbackDenylist` exclui `/api` e `/health`, e nenhuma resposta autenticada é armazenada em cache pelo Service Worker.

## Política futura de retenção e minimização de `AuthEvent`

A tabela `AuthEvent` registra a trilha de auditoria de autenticação seguindo princípios de minimização de dados pessoais (PII):

- **Minimização:** `ipAddress` é limitado a no máximo 64 caracteres e `userAgent` a no máximo 255 caracteres. É estritamente proibido gravar senhas, hashes de senha, JWTs ou refresh tokens em eventos de auditoria.
- **Retenção proposta:** Janela de retenção de **180 dias** (alinhada à referência DEZA).
- **Expurgo operacional futuro:** Deverá ser implementado job/script dedicado de expurgo executado por papel de banco com privilégio mínimo (permissão restrita à remoção de registros expirados), sem alterar ou apagar eventos dentro da janela de retenção de 180 dias.
