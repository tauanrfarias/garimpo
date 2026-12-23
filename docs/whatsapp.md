# WhatsApp Business

O caminho oficial é /api/whatsapp/meta. Em Conexões, informe o Phone Number ID, o token do WhatsApp Business, o Verify Token e o App Secret da aplicação. Na Meta, cadastre a URL HTTPS desse caminho com o mesmo Verify Token e assine messages. O POST exige assinatura sobre o corpo original e considera somente o número configurado.

O histórico usa Evento ou MensagemAvulsa e o identificador externo. Config guarda em wa:event:<id> o estado e as datas de cada confirmação recebida, sem texto nem número de telefone. Um evento atrasado de envio não substitui leitura ou entrega. A falta de confirmação de leitura não comprova ausência de leitura.

Para respeitar a [política do WhatsApp Business](https://business.whatsapp.com/policy), registre a autorização aplicável e honre recusas. Exija modelos aprovados para iniciar a conversa ou retomar após 24 horas da última mensagem do interessado. Solicite aprovação de apresentação, retorno sobre demonstração e acompanhamento comercial em pt_BR. Mantenha transferência humana acessível.

Texto e áudio pelos clientes legados permanecem bloqueados, inclusive manuais. A chave comercial:stop com valor true sinaliza emergência. Desativá-la não libera o transporte. Antes de operar, integre a política de envio à saída oficial, valide a versão Graph e os modelos, teste a configuração de recebimento num ambiente isolado e confira os efeitos do processamento legado de áudio e IA. Não conecte uma conta real à simulação.
