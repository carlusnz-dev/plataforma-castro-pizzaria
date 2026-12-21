# Regras de negócio propostas para o piloto

## Escopo e papéis

O estabelecimento é a unidade de isolamento (tenant). O piloto opera em uma unidade, durante o atendimento presencial. Cada mesa pode ter uma comanda aberta por vez. A comanda reúne os pedidos da mesa daquela abertura.

| Papel | Operações propostas |
| --- | --- |
| Visitante | Consultar o cardápio publicado pelo link público. |
| Garçom | Consultar mesas e comandas do estabelecimento, abrir mesa, registrar pedidos e consultar seus estados. |
| Caixa | Consultar mesas e comandas, cancelar pedidos inteiros com motivo e fechar comandas após conferência. |
| Admin | Configurar mesas, editar e publicar o cardápio, alterar disponibilidade de itens e atribuir papéis a membros do estabelecimento. |
| Owner | As mesmas operações administrativas do admin. |

Decidido por Carlos em 2026-12-21:

- Uma pessoa pode acumular papéis no mesmo estabelecimento. As permissões são a união deles ([ADR-0014](../adr/ADR-0014-accumulated-membership-roles.md)).
- Owner tem as operações administrativas do admin. Sozinho, não abre mesa nem fecha comanda.
- O cardápio do piloto não tem categorias.

O papel de admin, sozinho, permite apenas as operações administrativas da tabela. O piloto prevê mesas previamente cadastradas e pode ensaiar o fluxo com itens de preço unitário fixo em reais, sem modificadores. O responsável precisa confirmar se esse recorte permite operar o salão e avaliar a necessidade de meia pizza, combos e adicionais. O caixa operacional confere a comanda e registra o encerramento do atendimento. Pagamento, troco, emissão fiscal, conciliação, abertura e fechamento de turno de caixa ficam fora do piloto.

## Estados e transições

| Registro | Estado e transição | Condição e efeito |
| --- | --- | --- |
| Mesa | Livre → ocupada | O garçom abre a mesa. A abertura cria uma comanda aberta na mesma operação. |
| Mesa | Ocupada → livre | O caixa fecha a comanda vigente. O fechamento libera a mesa na mesma operação. |
| Comanda | Aberta → fechada | O caixa confirma o fechamento da versão conferida, inclusive se o total for zero. A comanda passa a ser somente leitura. |
| Pedido | Criação → registrado | O garçom envia itens válidos em quantidades inteiras positivas para a comanda aberta. As linhas ficam imutáveis após o registro. |
| Pedido | Registrado → cancelado | O caixa informa um motivo enquanto a comanda está aberta. O pedido permanece no histórico e sai do total. Para corrigir itens, o garçom registra outro pedido. |
| Cardápio | Fora do ar ↔ no ar | O admin controla a publicação do cardápio no endereço público. |
| Item | Não publicado ↔ publicado | O admin controla a exposição no cardápio público. |
| Item | Disponível ↔ indisponível | O admin controla se o item pode ser pedido. Um item publicado e indisponível continua visível com indicação de indisponibilidade. |

Para aceitar um pedido, todos os itens devem estar publicados e disponíveis no mesmo estabelecimento no momento do registro. O estado no ar ou fora do ar controla a consulta pública do cardápio. Se um item perder disponibilidade ou se o preço exibido ao garçom mudar antes do registro, o servidor recusa o pedido inteiro e o garçom revê a seleção. Uma mudança posterior vale para novos pedidos.

## Isolamento e acesso

- O slug identifica o cardápio de um estabelecimento no endereço público. Seu escopo de unicidade é a plataforma inteira, inclusive para slugs reservados a cardápios fora do ar. A proposta usa letras ASCII minúsculas, dígitos e hífens, com unicidade após normalização de caixa. Base de comparação, reserva e resolução usam a mesma forma canônica. O slug é fixo no piloto.
- O endereço público resolve somente o cardápio daquele estabelecimento e expõe apenas itens publicados e informações públicas, incluindo preço e disponibilidade. Slug desconhecido ou cardápio fora do ar retorna como indisponível. O slug funciona como endereço público.
- Em cada leitura ou comando interno, o servidor valida sessão, vínculo ativo e papel exigido no estabelecimento da operação. IDs, slug e estabelecimento informados pelo cliente precisam corresponder ao escopo autorizado. O servidor aplica esse escopo a listagens, buscas, gravações e relações entre mesa, comanda, pedido e item, inclusive com IDs válidos de outro estabelecimento.

## Concorrência, preços e auditoria

- A abertura e o fechamento são atômicos com a mudança da mesa. Se duas aberturas concorrerem, apenas uma cria comanda. Dois fechamentos da mesma comanda geram um único encerramento. Um fechamento atrasado aponta para a comanda original e deixa qualquer nova comanda da mesa intacta.
- Registrar ou cancelar um pedido muda a versão da comanda. O fechamento só confirma a versão que o caixa conferiu. Se um registro ou cancelamento vencer a disputa, o caixa precisa revisar novamente. Se o fechamento vencer, a alteração pendente é recusada. A validação de preço e disponibilidade e o registro do pedido também têm um único resultado consistente diante de uma edição do cardápio.
- Cada envio tem um identificador de tentativa gerado pelo cliente. O servidor vincula a tentativa ao estabelecimento, ao garçom e à comanda e grava o resultado junto com o pedido aceito. Depois de validar o acesso, o servidor consulta a tentativa já aceita antes de verificar o estado atual da comanda e do cardápio. Repetir a tentativa com o mesmo conteúdo recupera o pedido já registrado, mesmo após o fechamento e alterações no cardápio. Reutilizar uma tentativa aceita com outro conteúdo é conflito. Um novo pedido intencional usa outra tentativa, mesmo com os mesmos itens.
- Cada linha guarda referência do item, nome, quantidade e preço unitário aceito em centavos. O servidor determina o preço pelo cardápio vigente e calcula o total usando os valores gravados nos pedidos registrados. O fechamento guarda o total final com a comanda encerrada. Alterações no cardápio e novas aberturas da mesa preservam o histórico dos pedidos e o total final, com os pedidos cancelados identificados.
- Cada abertura, fechamento, registro de pedido, cancelamento e alteração administrativa de mesa, cardápio, item, vínculo ou papel gera um registro de auditoria junto com a alteração. O registro guarda estabelecimento, ator, horário do servidor, ação, alvo, mudança pertinente e motivo quando exigido. A operação interna preserva esse histórico e reenvios do mesmo pedido preservam um único registro de criação.

## Conectividade e recorte futuro

Sem conexão, o aplicativo pode exibir apenas o shell, com aviso de indisponibilidade. O cardápio público, as consultas operacionais e os comandos dependem do servidor. O piloto não mantém dados operacionais para uso offline, fila local, gravação offline ou sincronização posterior. Após perda de resposta em um envio, o garçom consulta o servidor ao reconectar e pode reenviar a tentativa original manualmente se ainda estiver disponível na sessão.

Cozinha e acompanhamento de preparo, WhatsApp, IA, financeiro e assinatura ficam para etapas futuras. O cardápio público é de consulta. O pedido é registrado pelo garçom.
