# Move Up Academia Integrada · Jequié

Prévia local em Astro, TypeScript, Tailwind e GSAP. Testada com Node 24 e npm 11. Na pasta do projeto, execute `npm ci` e `npm run dev` e abra http://localhost:4348. Encerre o servidor de prévia antes de reutilizar a porta ou use `npm run dev -- --port 4349`. Para validar, use `npm run check`, `npm run build` e `npm run preview`. A saída padrão em dist contém noindex e robots com Disallow. Não publicar.

## Conferência de 22/12/2026

- [Perfil oficial da unidade Joaquim Romão](https://www.instagram.com/moveupacademiajequie/). Bio de musculação e inscrição pelo WhatsApp. O destino do link da bio contém o número 5573981572167, coincidente com a ficha e o telefone do Maps. Nenhuma mensagem enviada.
- [Google Maps](https://www.google.com/maps/search/?api=1&query=MOVE%20UP%20ACADEMIA%20INTEGRADA&query_place_id=ChIJDeBeSmyvQAcRcJuXq_wBylg). Nome, número 1064, bairro, CEP e telefone conferidos. Sem site informado. Não localizei domínio próprio verificável.
- [Horários fixados em 29/09/2025](https://www.instagram.com/moveupacademiajequie/p/DPNHI2FEeru/) e [Wellhub](https://wellhub.com/pt-br/search/partners/move-up-academia/) concordam em 05h–22h nos dias úteis, 06h–18h sábado e 08h–12h domingo. O Maps mostra 05h–13h e 15h–22h, sábado 06h–11h e domingo fechado. A prévia prioriza a publicação ainda fixada pela unidade. Revalidar a grade antes do lançamento, especialmente almoço, fins de semana e feriados. Sem indicador de funcionamento ao vivo.
- [Benefícios, 17/10/2025](https://www.instagram.com/moveupacademiajequie/p/DP6IJzjEYSE/). Wellhub e TotalPass anunciados pela unidade. Elegibilidade depende do plano. As áreas de treino e comodidades vêm do cadastro do Wellhub, vinculado ao mesmo endereço, perfil e telefone. Não foram inferidas aulas de funcional, preços próprios, taxas, horários especiais ou condições contratuais.
- [Arte recente de 16/12/2026](https://www.instagram.com/moveupacademiajequie/p/Dg_ay6HRLk5/). Aparece também a assinatura Move Up Fit. A foto do perfil e o Maps embasam a manutenção de Academia Integrada. Letras inclinadas com corte, contraste de laranja, branco e preto e ícones dos destaques WhatsApp, Planos e Estrutura orientaram a composição. A assinatura tipográfica em CSS é aproximada. Solicitar o arquivo oficial antes da publicação. Cena de musculação gerada para a prévia, ilustrativa, sem uso de imagens da conta ou alegação de retratar a unidade. Fontes locais Anton e Figtree.
- Referências internas Moreira Móveis e Prime Fit. Os três períodos cabem juntos. As perguntas expansíveis oferecem mensagens específicas e funcionam sem JavaScript.

## Validação local

Teste em Chrome de 320 a 1920 px, FAQ com toque e teclado, hover, foco, redução de movimento, HTML sem JavaScript, links, JSON-LD e noindex. Simulação separada no PowerShell, em sessão temporária, sem publicação:

```powershell
$env:PUBLIC_INDEXAR='sim'
$env:PUBLIC_DOMINIO='https://moveup.example'
npm run build -- --outDir .astro/simulado
```

A simulação usa domínio reservado. Conferir canonical, sitemap.xml, robots.txt e ausência de noindex. Dados de Search Console, Perfil da Empresa, contatos e vendas dos 28 dias anteriores indisponíveis. Sem rastreadores. Validação externa e medição ficam para uma publicação autorizada.

## Segunda rodada · roteiro antes da implementação

| Dúvida de quem visita | Evidência e função da seção |
| --- | --- |
| É a unidade do meu bairro? | Manter abertura, oferta e WhatsApp da bio. Apresentar a Move Up a partir da rotina no Joaquim Romão. |
| Posso treinar no almoço ou domingo? | Comparar três faixas na mesma escala de horas, destacar o dia local sem garantir abertura. O [TotalPass](https://totalpass.com/br/academias/move-up-academia-integrada-6b0843fc-76f9-4384-8687-915f74e70793/) também coincide com o post fixado e Wellhub. |
| O que vou encontrar? | Galeria ilustrativa de musculação, pesos livres, cardio e espaço de alongamento e funcional. O cadastro Wellhub comprova as áreas. Conectar a exemplos reais da série Descomplica Move Up com links externos para [leg press](https://www.instagram.com/moveupacademiajequie/reel/DeuGwNqBuqY/), [búlgaro](https://www.instagram.com/moveupacademiajequie/reel/Df4_VOSR5zY/) e [elevação pélvica](https://www.instagram.com/moveupacademiajequie/reel/DfAITvohwAT/). O feed também mostra halteres e bancos. Não especificar equipamentos aeróbicos nem grade de aulas. |
| Posso ir direto ao trabalho? | Mostrar como usar armários, vestiário e chuveiro, conforme Wellhub. Não assumir regras de cadeado. |
| Nunca treinei ou parei por um tempo. Como começar? | Inspirar a orientação de chegada no [vídeo sobre começar em qualquer idade](https://www.instagram.com/moveupacademiajequie/reel/Dgr9D7dhMiT/). Diferenciar perguntas de início e de retorno, sem prescrição. |
| Meu benefício vale aqui? | Seção com links para os dois cadastros da unidade e orientação para conferir cobertura individual. |
| Como entrar em contato e chegar? | Dúvidas de matrícula e mensagem que reflete o assunto escolhido. Endereço por extenso, copiar e abrir rota no Maps. |

Referências de composição consultadas em [Third Space Canary Wharf](https://www.thirdspace.london/clubs/canary-wharf/) para a sequência dos espaços e [Equinox London](https://www.equinox.com/london) para alternância entre cenas humanas e ambiente. Da Moreira, escolha visual que chega à conversa e detalhes de uso. Da Prime Fit, horários fáceis de comparar sem ocultar informação útil. As imagens de treino serão ilustrações originais, sem reproduzir instalações ou pessoas reais. Não há autorização para usar o feed. A relação comercial com a Crossmove não entrou na página.

### Revisão final da segunda rodada

Comparação integral com a Moreira em 1440 e 390 px. Após a revisão, a página ganhou apresentação institucional com exemplo de exercício, acesso ao material verdadeiro no Instagram, fotografia ilustrativa das comodidades e navegação compacta. O ajuste de largura da galeria foi conferido de 320 a 1920 px. Em Chrome local, os testes cobriram setas, miniaturas, gesto horizontal em tela tátil emulada, teclado, troca da pergunta conforme o assunto, FAQ, cópia do endereço, movimento reduzido e versão sem JS. As interações externas foram verificadas pelos destinos, sem envio.

A galeria mostra as quatro cenas em sequência se o JavaScript estiver desativado. O destaque de hoje usa America/Bahia e não representa o estado da recepção. As imagens geradas incluindo barra, pesos, cardio, leg press, alongamento, conversa e bolsa de treino são ilustrações, sem alegação de reproduzir os ambientes. A arte Open Graph em public/move-up.jpg tem 1200 × 630. No build local, aponta para a porta 4348. Na simulação isolada, usa o domínio de teste. Compartilhamento externo não validado por se tratar de prévia local.

A fonte dos horários de fim de semana foi conferida também no TotalPass. O Maps diverge. Continuam pendentes a identidade vetorial oficial, a autorização para fotos da unidade, a validação dos horários e eventuais condições comerciais pela recepção.
