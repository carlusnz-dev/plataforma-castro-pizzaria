# Plano incremental proposto para o MVP

Sequência de sessões futuras sujeita à aprovação humana. Os IDs de saída correspondem aos [critérios propostos do piloto](criterios-de-aceite-piloto.md).

## Fatias e dependências

| Fatia | Entrega | Dependência e critério de saída |
| --- | --- | --- |
| 0. Validação do piloto | Validar fluxo e papéis com garçom, caixa, admin e responsável pelo negócio. Selecionar unidade, mesas, cardápio e equipe piloto. | Resolver as decisões abaixo e acordar o roteiro de aceite. |
| 1. Cardápio público | Entregar consulta por slug com publicação e disponibilidade, usando cardápios de teste previamente preparados. | Fixa o contrato público do cardápio. Demonstrar A01 e A02 com dois estabelecimentos. |
| 2. Base persistente | Integrar PostgreSQL e Prisma em ambiente de teste, com migrações versionadas para estabelecimentos e cardápio. Aplicar o escopo por estabelecimento nas consultas e garantir a reserva única do slug canônico. | Preservar o contrato público e repetir A01 e A02 com os dois estabelecimentos persistidos. |
| 3. IAM próprio e administração | Entregar sessão, vínculo ativo e papéis por estabelecimento. Acrescentar a persistência necessária para identidade e administração de mesas e cardápio, com auditoria atômica das mudanças. | Depende da base persistente. IAM próprio antecede a disponibilização dos fluxos internos. Verificar A03, A11 e A13 para os recursos administrativos e repetir com o atendimento disponível. |
| 4. Atendimento e caixa operacional | Persistir comandas e pedidos e entregar abertura, registro, cancelamento motivado e fechamento com conferência. Garantir no banco a integridade das operações concorrentes e o histórico, incluindo tentativa de envio e auditoria gravadas com a operação. | Depende do IAM, do cardápio persistido e da configuração de mesas. Executar A04 a A12 com operações concorrentes no PostgreSQL e completar A03 e A13 para o fluxo interno. |
| 5. Ensaio do piloto | Repetir o ciclo completo com garçom, caixa e admin usando PostgreSQL e Prisma. Conferir a durabilidade de pedidos, fechamento e auditoria após reiniciar a aplicação. | Consolidar os resultados de A01 a A13 e obter o aceite humano de entrada em piloto real. |

Os fluxos podem ser demonstrados com dados de teste. As regras de aceitação, transição e autorização continuam verificáveis independentemente da interface e da persistência. A fundação atual se limita ao endpoint `/health` e ao shell da interface. O IAM próprio e o isolamento por estabelecimento serão verificados nas operações internas quando forem implementados.

## Critérios de saída

- **Entrada em piloto real.** A01 a A13 passam em ambiente de teste com PostgreSQL e Prisma, dois estabelecimentos e usuários de papéis distintos. A unidade piloto tem mesas, cardápio e acessos configurados. Garçom, caixa e admin ensaiam o ciclo completo, incluindo cancelamento, disputa de atualização e perda de conexão, e o responsável pelo negócio confirma o recorte do cardápio e autoriza o início.
- **Conclusão do piloto.** Na janela e na amostra acordadas, a equipe conclui atendimentos de abertura a fechamento e confere totais com os pedidos registrados e cancelados. Registra incidentes e divergências. Exposição entre estabelecimentos, perda de pedido confirmado, duplicação e divergência de total precisam estar resolvidas para encerrar com aceite. O responsável revisa os resultados e decide continuar, ajustar ou repetir o piloto.

## Decisões para confirmação humana

- Confirmar unidade, mesas, equipe, janela do piloto, quantidade mínima de atendimentos e responsável pelo aceite. Combinar o procedimento manual quando a conexão cair e como identificar um envio cujo resultado ficou incerto.
- Validar uma comanda por mesa, encerramento com total zero, ausência de reabertura e cancelamento de pedido inteiro pelo caixa mediante motivo. Confirmar quem recebe o primeiro acesso administrativo, quem acumula papéis e se a atribuição de acessos pelo admin atende à operação piloto.
- Aprovar o slug inicial, a reserva em toda a plataforma e a permanência do endereço durante o piloto. Validar a exibição de itens indisponíveis, o efeito de tirar o cardápio do ar apenas na consulta pública e a revisão do pedido quando preço ou disponibilidade mudarem.
- Confirmar com o responsável se itens de preço fixo sem modificadores cobrem o atendimento real. Validar com ele a necessidade de meia pizza, combos e adicionais. Se algum deles for indispensável, reavaliar o recorte antes de aprovar a entrada em piloto.
- Confirmar quem pode consultar o histórico de auditoria e por quanto tempo ele será mantido. Validar quais informações o caixa precisa para concluir o atendimento e o limite entre conferência da comanda e cobrança.
