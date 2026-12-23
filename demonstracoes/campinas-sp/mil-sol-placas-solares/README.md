# Mil Sol Placas Solares · Campinas

Abra Mil-Sol.html com dois cliques no Chrome ou Edge. A página funciona offline. Links externos dependem de internet. Nenhuma mensagem é enviada pela página.

## Desenvolvimento local

Na pasta demonstracoes/campinas-sp/mil-sol-placas-solares, com Node 24 e npm, execute `npm ci` e `npm run dev`. Acesse http://127.0.0.1:4376. Para escolher outra porta, use `npx astro dev --host 127.0.0.1 --port 4377`. Encerre com Ctrl+C.

- `npm run check` analisa Astro e TypeScript.
- `npm run build` gera dist com noindex e bloqueio em robots.txt.
- `npm run preview` serve dist no endereço local, após encerrar o servidor de desenvolvimento.
- `npm run offline` incorpora os arquivos de dist em Mil-Sol.html. Usa a maior versão de cada foto. O build normal inclui srcset.
- `npm run simulate` gera uma cópia separada apenas para inspeção. Nunca hospede essa pasta.

## Pesquisa em 22/12/2026

O [Google Maps](https://www.google.com/maps/search/?api=1&query=Mil%20Sol%20Placas%20Solares&query_place_id=ChIJjXqILQ_fEKwR_cpnV5aOgYo) mostra o endereço público da ficha, o telefone e o [Instagram](https://www.instagram.com/milsolplacasolares/) no campo site. O [Guia de Energia Solar](https://www.guiadeenergiasolar.com.br/campinas/) confirma os três canais. Sem divergência de unidade. O [WhatsApp](https://wa.me/5519992064114) coincide com a bio e respondeu HTTP 200 no destino com o mesmo número. Isso não comprova disponibilidade de atendimento.

A consulta visual no Chrome mostrou o símbolo com sol em degradê e grade de células, letras espaçadas, azul-marinho, amarelo e branco. Três fixados ([sol](https://www.instagram.com/milsolplacasolares/reel/DN9S4A8gEXY/), [conta](https://www.instagram.com/milsolplacasolares/p/DOGcyYhgPfT/), [placas](https://www.instagram.com/milsolplacasolares/p/DOL4dLOgJVL/)). Sem faixa de destaques visível. A identidade foi adaptada com Manrope e um redesenho vetorial provisório do símbolo. Validar a arte oficial. As duas imagens geradas para a demonstração são ilustrativas. Nenhum trabalho de cliente foi reproduzido.

A bio confirma os serviços e Campinas. O texto pré-preenchido do perfil tinha codificação duplicada. A página usa o mesmo número com textos próprios. Horário semanal incompleto na consulta. Sem confirmação de atendimento presencial, raio regional, garantias ou condições comerciais. Foram omitidos horários, percentual de economia, preços e prazos. A ficha pública serve para localização.

## Perguntas, evidências e ações

| Decisão | Base consultada | Ação na página |
|---|---|---|
| Como começar e quantas placas comprar? | Bio e [consumo residencial com carro elétrico](https://www.instagram.com/milsolplacasolares/reel/DhGn8Mop5wU/) | Separar histórico em kWh e solicitar orçamento |
| É possível gerar em dia nublado? | [Explicação da Mil Sol](https://www.instagram.com/milsolplacasolares/reel/DZcwZMNgo5I/) | Comparar períodos parecidos |
| Queda de geração ou sujeira? | Bio e [manutenção](https://www.instagram.com/milsolplacasolares/reel/DUq3B3LAaUc/) | Relatar alertas ou pedir limpeza |
| Preço, escopo e frequência? | Sem tabela confirmada | Perguntar pelo WhatsApp com o tema selecionado |
| Onde encontrar a equipe? | Perfil da Empresa e bio | Abrir a ficha ou iniciar conversa |

A referência Move Up orientou hierarquia, navegação, ritmo, contexto das perguntas e acesso sem scripts. As setas seguem a transição da Moreira Móveis. [GSAP Core](https://github.com/greensock/gsap-skills/tree/main/skills/gsap-core), [Timeline](https://github.com/greensock/gsap-skills/tree/main/skills/gsap-timeline) e [ScrollTrigger](https://github.com/greensock/gsap-skills/tree/main/skills/gsap-scrolltrigger) orientaram as entradas e a preferência de movimento.

## Revisão inicial de 22/12/2026

Chrome emulado em 320, 390, 1440 e 1920 px. Revisão das capturas integrais, 8 seções diretas, H1 único, imagens com alt, largura sem transbordamento, menu, foco por Tab, abertura de pergunta por Enter e movimento reduzido. Em 391 e 1441 px, repetição sem JS. A navegação nos três links do rodapé foi interceptada localmente e comparada com as URLs confirmadas, por toque emulado e clique. Nenhum envio ou abertura forçada de app. Sem teste em aparelho físico. Conferir antes de publicar a arte, o domínio e os dados comerciais vigentes.
## Atualização de 23/12/2026

O Instagram e o Maps no Chrome confirmaram novamente a bio, serviços, WhatsApp e endereço. A captura visual atual do feed falhou. Fixados, publicações e elementos visuais acima vêm da pesquisa anterior. Não foi possível revalidar destaques ou posts novos. As fotos ilustrativas locais foram reaproveitadas com variantes WebP. O símbolo depende de validação. Moreira Móveis ausente nesta cópia, com referência de interação descrita no AGENTS.md.

A abertura usa o recorte diagonal do telhado, a paleta solar e Manrope em contraste com a grade técnica de células na explicação do inversor. Ícones lineares e movimento breve orientam a transição entre serviços, consumo e cuidados. A média de três meses não estima produção, economia ou retorno. O roteiro de manutenção organiza informações para a conversa, sem diagnosticar defeitos.

Após o build, use `npx astro preview --host 127.0.0.1 --port 4321` e em outro terminal `node validar.mjs`. Para testar apenas o HTML local, use `node validar.mjs --offline`. Requer Chrome local. As capturas ficam em .qa.

Painel com TypeScript sem emissão e Astro check passaram. Build, offline e simulação isolada concluídos. Chrome emulado em 320, 375, 390, 430, 768, 1024, 1440 e 1920 px. Oito seções, um H1, alt, ausência de overflow lateral e de erros de página. Capturas integrais revisadas em 320, 390, 1440 e 1920. Testes de menu móvel, Escape, Tab, FAQ por Enter, média decimal e rejeição de valores negativos, roteiro de manutenção e movimento reduzido em 390 e 1024. Links do rodapé testados por clique ou toque com cancelamento local e comparação dos destinos. Offline sem scripts em 391 e 1441 com conferência de foco e href, com scripts em 375. Sem aparelho físico e sem mensagens enviadas.

Lighthouse 13 móvel local, em ordem de desempenho, acessibilidade, boas práticas e SEO. Primeira execução 82/100/96/66. Após corrigir favicon e imagens, 82/100/100/66 com testes concorrentes. Execução isolada final 98/100/100/66, LCP de 1,5 s e TBT de 170 ms. A prévia mantém noindex intencionalmente, com reprovação de is-crawlable. Resultados de laboratório, sem nota editorial agregada. Reproduzir com `npx lighthouse http://127.0.0.1:4321 --chrome-flags="--headless" --only-categories=performance,accessibility,best-practices,seo`.

## Cloudflare Pages · 23/12/2026

Prévia protegida aprovada em https://garimpo-mil-sol-campinas.pages.dev/ e vinculada à ficha em Prévia pronta. Sem envio comercial. Revisão ec15ac4b-9332-4ccb-b2bd-4dea26532f02 e main 9b120f2f-67dc-47b8-88f9-97de074292a3. SHA-256 do HTML e manifesto de ativos concatenados 105e716bb89a5987c322062fa24f3a8ef3bb44816406a2a22e2a963d93c7e8d8.

Access inativo na conta. Worker do Pages com HTTP Basic, verificação do resumo SHA-256 da autorização, HTML incorporado e dez ativos em ASSETS. Credencial guardada separadamente. Não substituir por envio direto de dist sem o Worker de proteção. Sem expiração automática. Revisão e domínio principal com HTTP 401 anônimo, 200 autenticado, noindex e igualdade binária dos 11 arquivos. Chrome em 390 e 1440 px no domínio principal com imagem, largura, oito seções e abertura do roteiro de manutenção verificadas.

## Publicação pública autorizada em 23/12/2026

A pedido do responsável, a demonstração no domínio principal passou a abrir sem senha para compartilhamento com clientes. Esta decisão substitui a orientação anterior de preservar o Worker de autenticação nesta demonstração. Publicação estática de dist com X-Robots-Tag noindex, nofollow, noarchive. Revisão 21756622 e produção 558bd6e4 verificadas sem credenciais, com HTTP 200 e igualdade binária dos 11 arquivos em ambas. Nenhuma mensagem enviada.
