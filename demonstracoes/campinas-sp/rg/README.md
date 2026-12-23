# RG • Campinas

Na raiz garimpo-main, use PowerShell com Node 24 e Chrome instalado para os testes.

```powershell
Set-Location demonstracoes/campinas-sp/rg
$env:ASTRO_TELEMETRY_DISABLED="1"
npm.cmd ci
npm.cmd run check
npm.cmd test
npm.cmd run preview
```

Abra http://127.0.0.1:4377/ e pare com Ctrl+C. Com dependências e dist presentes basta o último comando. Para editar use npm.cmd run dev com a porta livre. npm.cmd run build gera somente dist. O teste compila dist e .simulacao, inspeciona o HTML e roda o Chrome local sem seguir links externos. Não sirva a raiz nem .simulacao. Para o painel execute node_modules/.bin/tsc.cmd --noEmit --incremental false na raiz do repositório.

## Pesquisa em 22/12/2026

- [Maps](https://www.google.com/maps/search/?api=1&query=RG%20ar%20condicionado%20e%20eletricidade%20em%20geral&query_place_id=ChIJrXCBHAzJyJQRNj8KganeV-s) coincide em nome, categoria, endereço do Jardim Miranda e telefone final 7906. O site cadastrado leva diretamente ao perfil abaixo. Sem confirmação de recepção presencial, omitimos a rua. Horário habitual de segunda a sexta das 8 às 17 e sábado das 8 às 14. Domingo fechado. O Google sinaliza possível alteração no Natal.
- [Instagram verificado](https://www.instagram.com/rg_eletricidadeearcondicionado/) identifica o WhatsApp final 6813 na bio expandida e no link wa.me. Usamos o 7906 apenas para ligações. A bio menciona todo o estado de SP e cartões. Sem dados sobre parcelamento, taxas ou agenda.
- Avatar azul com técnico ilustrado, equipamento branco e quadro. Capas de destaques com condensadoras, quadro e uniforme azul. Grade superior com split, técnico em unidade externa e estrada. Conferidos visualmente os primeiros itens e as miniaturas recentes e suas descrições, inclusive de 14 e 17/12. Sem confirmação de quais estavam fixados, conteúdo integral dos stories ou destino do segundo link. Nenhum arquivo do perfil foi copiado.
- [Consertin](https://www.consertin.com/profissional/rg-ar-condicionado-e-eletricidade-em-geral) corrobora segmento e unidade. Escopo dos serviços segue também o modelo local demos/rg. Reconfirmar escopo e condições antes de publicar. Nenhum preço, avaliação ou obra atribuída.
- Referências consultadas em src/lib/modelos.ts, demos/rg e previas/rg-campinas. Moreira Móveis ausente. Imagens de IA ar.webp e azul.webp da prévia local da própria RG, reutilizadas somente na demonstração. Confirmar direitos para uso público. Monograma e paleta propostos, sem manual oficial. Fontes locais via Fontsource, licenças OFL nos pacotes.
- [GSAP Core](https://github.com/greensock/gsap-skills/blob/main/skills/gsap-core/SKILL.md) e [ScrollTrigger](https://github.com/greensock/gsap-skills/blob/main/skills/gsap-scrolltrigger/SKILL.md). Entradas breves e únicas, desativadas com redução de movimento. Sem galeria porque as imagens não documentam serviços reais.


## Revisão de 23/12/2026

Para esta sessão use http://127.0.0.1:4378/ com a porta 4377 ocupada. Para reproduzir a porta alternativa use npx.cmd astro preview --host 127.0.0.1 --port 4378 depois do build.

[Santo Guia](https://www.santoguia.com.br/empresa/campinas-sp/rg-ar-condicionado-e-eletricidade-em-geral-ar-condicionado) e Consertin corroboram nome, segmento e unidade. Os agregadores divergem na contagem de avaliações, omitidas. Consulta direta ao Maps e Instagram indisponível nesta rodada, com interrupção do navegador durante atualização. Mantida a pesquisa visual anterior, inclusive a distinção entre ligação e WhatsApp. Reconfirmar canais, condições e eventual recepção de visitantes antes de aprovar. O link de Jardim Miranda inclui o identificador da ficha. A direção visual é provisória.

Mantidos azul-petróleo, menta, Manrope e DM Serif da demonstração anterior. A abertura fotográfica dá lugar a um desenho vetorial original em corte, com pontos numerados e explicações equivalentes em HTML. O gesto de galeria da Move Up não se aplica a um esquema técnico. Moreira ausente na pasta indicada. Linha de 350 ms e deslocamento das setas conforme especificação recebida.

| Dúvida | Base | Próximo passo |
|---|---|---|
| Qual serviço procurar? | Categorias e exemplos da RG | Escolher o assunto pelo atalho |
| Onde instalar? | Esquema ilustrativo das unidades | Informar parede e acesso |
| Como explicar a falha? | Sintomas relatados pelo visitante | Abrir mensagem específica sem diagnóstico |
| O que informar sobre a elétrica? | Aparelho ou quadro | Descrever o uso |
| Como pedir orçamento? | Informações disponíveis | Selecionar itens e completar pelo WhatsApp |
| Onde e quando consultar? | Bio e ficha registradas em 22/12 | Conferir bairro e horários |

Painel tsc e Astro check aprovados. Testes de HTML em dist e .simulacao, 8 seções, imagens responsivas, teclado, toque, menu, FAQ, desenho, composição da mensagem e largura sem overflow. Chrome com altura de 850 px e larguras 320, 375, 390, 430, 768, 1024, 1440 e 1920. Movimento reduzido em 390 e sem JS em 320. Capturas locais em .astro. Os testes de links validam href e acionabilidade no rodapé com trial, sem navegação externa ou envio. Sem nota subjetiva atribuída.
Lighthouse móvel em 127.0.0.1:4378, execução local de 23/12. Desempenho 91/100, acessibilidade automatizada 100/100, LCP 1,7 s, CLS 0,002 e 259 KiB. Relatório em .astro/auditoria.json. GET final HTTP 200 com noindex. Resultados de laboratório podem variar.

## Publicação protegida autorizada em 23/12/2026

https://garimpo-rg-campinas.pages.dev/ · main 9eaca0f3-40e6-4984-9536-c0f0ee9c6121 · revisão 13d699b6-db18-4115-8775-e950f23ee761. Registro na ficha em Prévia pronta. Sem contato comercial. A autorização cobre a demonstração protegida. Sem indexação ou coleta.

Cloudflare Access inativo na conta. Publicação direta pelo conector Pages com autenticação HTTP Basic em _worker.js, verificação por resumo SHA-256 da autorização, HTML incorporado ao Worker, 15 ativos estáticos via ASSETS. A credencial fica separada do projeto. Não substituir por um upload simples de dist, que removeria a proteção. Para atualizar, recriar o Worker com o HTML aprovado, preservar autenticação e noindex e repetir os testes em branch de revisão antes de main. Versões históricas da Cloudflare não foram alteradas.

HTTP 401 sem senha na raiz, robots e CSS, HTTP 200 com senha e igualdade binária dos 16 arquivos. Chrome autenticado em 390 e 1440 px com oito seções, imagem carregada, interação de orçamento e largura verificadas. Sem expiração automática configurada.

## Publicação pública autorizada em 23/12/2026

A pedido do responsável, a demonstração no domínio principal passou a abrir sem senha para compartilhamento com clientes. Esta decisão substitui a orientação anterior de preservar o Worker de autenticação nesta demonstração. Publicação estática de dist com X-Robots-Tag noindex, nofollow, noarchive. Revisão 15b36319 e produção 481ea036 verificadas sem credenciais, com HTTP 200 e igualdade binária dos 16 arquivos em ambas. Nenhuma mensagem enviada.
