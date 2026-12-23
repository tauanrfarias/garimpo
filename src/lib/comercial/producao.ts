import {z} from "zod"
import {bentoOficina} from "./bento-oficina"
import {resultadoPesquisa, prepararContexto} from "../campanhas/contratos"
import type {Linha} from "../campanhas/relatorio"
import {preencher,valoresDoNegocio} from "../modelos"

export const clientes = {km:"cmxwyw2xp0006rsf6rbaycam9",fr:"cmxwyw2xz0008rsf6k6bygu6s",bianchi:"cmxwyw2xc0002rsf6jfl6mpoq","mil-sol":"cmxwyw2xf0003rsf6g83gotd0",excellence:"cmxwyw2xk0004rsf6ouqq3wim"}
type Slug = keyof typeof clientes
const str=z.string().min(1), lista=z.array(str).min(1), tel=z.string().regex(/^55\d{10,11}$/)
export const briefing=z.object({
 id:str,nome:str,cidade:str,categoria:str,endereco:str,telefone:tel,whatsapp:tel.nullable(),
 instagram:z.url({hostname:/^(www\.)?instagram\.com$/,protocol:/^https$/}).nullable(),website:z.url().nullable(),
 linkMaps:z.url({hostname:/^www\.google\.com$/,protocol:/^https$/}),nota:z.number().max(5),totalAvaliacoes:z.number().int(),
 fontes:resultadoPesquisa,pendentes:lista,horario:str.nullable(),servicos:lista,restricoes:lista,
 publico:str,objetivo:str,objeção:str,referencia:str,secoes:lista,
 design:z.enum(["km","fr","bianchi","mil-sol","excellence"]),
 copy:z.object({titulo:str,destaque:str,intro:str,cta:str,secao:str,itens:z.array(z.tuple([str,str])).length(3)})
})
type Brief=z.infer<typeof briefing>
const perfis={
 km:{
 horario:null,publico:"Quem procura atendimento estético no Jardim Guanabara",objetivo:"Consultar cuidados e horários",objeção:"Como escolher o cuidado?",
 referencia:"Composição de pedras em equilíbrio, lavanda e ameixa",servicos:["Estética avançada"],pendentes:["Procedimentos","Horários","Instagram","Site atual"],
 copy:{titulo:"Estética no",destaque:"Guanabara.",intro:"A KM Estética Avançada fica na Rua Camargo Penteado, 191. Converse com a equipe sobre o cuidado que procura e escolha um horário para sua visita.",cta:"Consultar horários no WhatsApp",secao:"Sua primeira visita",itens:[
 ["Conte o que procura","Quer conhecer os cuidados disponíveis ou já tem um procedimento em mente? Comece por essa pergunta."],
 ["Tire suas dúvidas","Pergunte sobre duração, preparo e valores antes de escolher um horário."],
 ["Combine a visita","Envie dois dias de preferência e aguarde a confirmação da KM antes de sair."]]}},
 fr:{
 horario:null,publico:"Motoristas de Mitsubishi em Campinas",objetivo:"Consultar atendimento por telefone",objeção:"Atendem meu modelo?",
 referencia:"Garimpo · Korely Bento com grade fotográfica, azul-marinho e vermelho",servicos:["Mecânica especializada Mitsubishi"],pendentes:["Horários","Telefone alternativo divergente em diretório","WhatsApp","Instagram","Site atual"],
 copy:{titulo:"Mecânica para",destaque:"seu Mitsubishi.",intro:"A F&R fica no Jardim Conceição, em Campinas. Ligue para consultar o atendimento para o seu modelo e combinar quando levar o carro.",cta:"Ligar para a oficina",secao:"Antes de ligar",itens:[
 ["Modelo e ano","Se souber, tenha à mão a versão, a motorização e a quilometragem do veículo."],
 ["O que mudou?","Conte o que percebeu no carro e quando começou. Se uma luz acendeu no painel, descreva o símbolo."],
 ["Entrada na oficina","Confirme se a oficina atende seu modelo, como funciona a avaliação e qual é o melhor horário para levar o carro."]]}},
 bianchi:{
 horario:"Segunda a sexta, 8h às 19h · Sábado, 8h às 14h",
 publico:"Quem procura cuidados de beleza no Cambuí",objetivo:"Facilitar agendamento",objeção:"Qual cuidado escolher?",
 referencia:"Editorial botânico em terracota e marfim",servicos:["Saúde e beleza"],pendentes:["Procedimentos específicos","Agendamento online"],
 copy:{titulo:"Um tempo",destaque:"para você.",intro:"No coração do Cambuí, a Estética Bianchi é um espaço de saúde e beleza. Converse com a equipe para escolher o seu cuidado.",cta:"Agendar pelo WhatsApp",secao:"Antes da sua visita",itens:[
 ["Seu momento","Conte à equipe o que gostaria de cuidar e conheça as opções disponíveis."],
 ["Sua escolha","Pergunte sobre valores, duração e preparo para o atendimento."],
 ["Seu horário","Indique o dia de sua preferência e aguarde a confirmação da equipe."]]}},
 "mil-sol":{
 horario:null,publico:"Proprietários de imóveis em Campinas",objetivo:"Qualificar orçamento pelo consumo",objeção:"Quanto posso gerar?",
 referencia:"Ilustração solar isométrica, amarelo e petróleo",servicos:["Energia solar fotovoltaica"],pendentes:["Instalação e manutenção","Horário","Portfólio autorizado"],
 copy:{titulo:"Seu telhado,",destaque:"sua energia.",intro:"Com placas solares, você pode gerar parte da energia que consome. Fale com a Mil Sol sobre o potencial do seu imóvel em Campinas.",cta:"Pedir orçamento pelo WhatsApp",secao:"Prepare seu orçamento",itens:[
 ["Consumo","Confira na conta de luz a média mensal em kWh. Basta informar o valor, sem enviar a fatura."],
 ["Imóvel","Indique o bairro e o tipo de cobertura. A área disponível e a sombra influenciam a geração."],
 ["Proposta","Peça uma estimativa de geração e confira quais equipamentos e serviços estão incluídos."]]}},
 excellence:{
 horario:null,publico:"Motoristas de Campinas",objetivo:"Agendar por telefone",objeção:"Atendem meu veículo?",
 referencia:"Desenho técnico de disco ventilado em grafite e vermelho",servicos:["Troca de fluido de câmbio automático","Injeção eletrônica","Freios","Auto elétrica","Baterias"],pendentes:["Horário","WhatsApp","Marcas atendidas","CEP divergente em diretórios"],
 copy:{titulo:"Oficina na",destaque:"Vila Industrial.",intro:"Da troca de fluido do câmbio automático aos freios. Ligue para a Excellence e informe o modelo e o ano do seu carro para consultar a agenda.",cta:"Ligar para agendar",secao:"Serviços da oficina",itens:[
 ["Câmbio automático","Consulte a troca de fluido para o seu modelo e informe a quilometragem atual."],
 ["Freios","Ao marcar a visita, descreva ruídos ou mudanças que percebeu ao frear."],
 ["Elétrica e injeção","Atendimento em auto elétrica, baterias e injeção eletrônica. Informe se alguma luz acendeu no painel."]]}}
}
export function preparar(design:Slug,f:Linha){
 const c=prepararContexto("missao02",f),perfil=perfis[design]
 if(f.id!==clientes[design] || !f.pesquisa) throw Error("Lead inválido")
 return briefing.parse({...f,...perfil,design,nome:f.nome.split(" | ")[0].replace(/^👨‍🔧\s*/u,""),
 restricoes:["Sem promessas, especializações ou garantias","Sem marcas e fotos sem autorização","Horários de diretórios sujeitos a confirmação"],
 secoes:["Apresentação e avaliações",perfil.copy.secao,"Contato e localização"],
 fontes:{versao:1,execucaoId:c.execucaoId,achadoId:f.id,hipoteses:[perfil.objeção],
 evidencias:[...new Set(c.origens)].map(fonte=>({fonte,data:f.pesquisa!.verificado,fato:fonte===f.linkMaps?
 f.nome+" · "+f.categoria+" · "+f.nota+" / "+f.totalAvaliacoes+" avaliações · "+f.endereco:
 fonte===f.fonteVolume?(perfil.horario??f.totalAvaliacoes+" avaliações no diretório"):(f.pesquisa!.observacao??"Link histórico indisponível na revisão da campanha")}))}})
}

const serie=(n:number,fn:(i:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join("")
function arte(d:Slug){
 const flor=()=>serie(12,i=>`<path transform="rotate(${i*30} 300 300)" fill="url(#cor)" stroke="#fff2dd" d="M300 300Q173 109 300 19Q406 133 300 300"/>`)
 const interior=d==="km"?`<defs><radialGradient id="pedra" cx=".3" cy=".2" r=".82"><stop stop-color="#fff9fe"/><stop offset=".52" stop-color="#d3bedc"/><stop offset=".83" stop-color="#907296"/><stop offset="1" stop-color="#513651"/></radialGradient></defs>
 <circle cx="304" cy="282" r="243" fill="#ebdfef"/><g fill="none" stroke="#997594">${serie(6,i=>`<ellipse cx="292" cy="291" rx="${210+i*10}" ry="${280-i*10}" transform="rotate(${30+i*7} 292 291)"/>`)}</g>
 <ellipse cx="305" cy="515" rx="181" ry="12" fill="#49245133"/>
 <g fill="url(#pedra)"><ellipse cx="300" cy="443" rx="177" ry="74"/><ellipse transform="rotate(-10 299 332)" cx="299" cy="332" rx="131" ry="46"/><ellipse transform="rotate(13 310 243)" cx="310" cy="243" rx="99" ry="53"/><circle cx="300" cy="129" r="61"/></g>
 <path fill="#744671" d="M464 94q0 51 44 51-44 0-44 51 0-51-44-51 44 0 44-51"/>`:
 d==="fr"?`<defs><linearGradient id="steel"><stop stop-color="#466482"/><stop offset=".24" stop-color="#fcffff"/><stop offset=".68" stop-color="#a0b9cd"/><stop offset="1" stop-color="#385475"/></linearGradient></defs>
 <circle cx="300" cy="300" r="261" fill="#113f87"/><g transform="translate(300 300)">${serie(72,i=>`<path transform="rotate(${i*5})" d="M0 -250v${i%6?8:24}" stroke="#deefff" stroke-width="2"/>`)}</g>
 <g transform="rotate(29 300 300)" stroke="#102844" stroke-width="5">
 <path d="M258 192H342L325 365 379 438H221L275 365Z" fill="url(#steel)"/><path d="M290 213H310L314 363H286Z" fill="#3a5470"/>
 <circle cx="300" cy="435" r="82" fill="url(#steel)"/><circle cx="300" cy="435" r="54" fill="#102844" stroke="#f5fdff"/><circle cx="300" cy="435" r="40" fill="#113f87"/>
 <rect x="178" y="78" width="244" height="190" rx="15" fill="url(#steel)"/>${serie(3,i=>`<rect x="174" y="${98+i*19}" width="252" height="9" fill="#364d6a"/>`)}
 <circle cx="300" cy="205" r="32" fill="#edfaff"/><circle cx="300" cy="205" r="21" fill="#253855"/></g>`:
 d==="bianchi"?`${flor()}<g transform="translate(95 95) scale(.68) rotate(15 300 300)">${flor()}</g><g transform="translate(183 183) scale(.39)">${flor()}</g><circle cx="300" cy="300" r="30" fill="#793923"/>`:
 d==="mil-sol"?`<circle cx="383" cy="193" r="150" fill="#ffcb38"/>${serie(9,i=>`<path d="M0 ${390+i*22} Q247 ${170+i*31} 600 ${390+i*12}" stroke="#84d3b7" fill="none"/>`)}
 <g transform="matrix(1 .28 -.53 .86 180 147)"><rect width="396" height="310" fill="#124041" stroke="#092f30" stroke-width="12"/><rect width="396" height="300" fill="url(#cor)" stroke="white" stroke-width="6"/>${serie(8,i=>`<path d="M${i*49.5} 0v300 M0 ${i*50}h396" stroke="#b8e9ff"/>`)}<path d="M198 0v300M0 150h396" stroke="white" stroke-width="5"/></g>`:
 `<g transform="translate(300 300)">${serie(96,i=>`<path transform="rotate(${3.75*i})" d="M0 -291v${i%8?9:21}" stroke="#87929d" stroke-width="2"/>`)}
 <circle r="244" fill="url(#cor)"/>${serie(28,i=>`<g transform="rotate(${360*i/28})"><path d="M-8 -232L33 -157" stroke="#222" stroke-width="3"/><circle cy="-182" r="6"/><circle cy="-211" cx="-12" r="5"/></g>`)}
 <circle r="140" fill="#26292e" stroke="#111" stroke-width="12"/><circle r="65" stroke="url(#cor)" stroke-width="19"/>${serie(5,i=>`<circle transform="rotate(${72*i})" cy="-103" r="14" stroke="#999" stroke-width="3"/>`)}
 <path fill="#ff503c" d="M118 -125L215 -159Q330 0 215 159L118 125 156 52V-52Z"/><path stroke="#781d1a" stroke-width="8" d="M189 -75Q224 0 189 75M218 -82Q255 0 218 82"/></g>`
 const cores={km:[],fr:[],bianchi:["#f9d9ba","#bd715b","#69291e"],"mil-sol":["#115f93","#263b60","#061e38"],excellence:["#434951","#f6fafc","#555962"]}[d]
 return `<svg aria-hidden="true" viewBox="0 0 600 600"><defs><linearGradient id="cor" x2="1" y2="1">${cores.map((v,i)=>`<stop offset="${i/2}" stop-color="${v}"/>`).join("")}</linearGradient></defs>${interior}</svg>`
}

export function renderizar(raw:Brief){
 const b=briefing.parse(raw),v=valoresDoNegocio({...b,avaliacoes:b.totalAvaliacoes})
 if(b.design==="fr")return bentoOficina({...v,cta:b.copy.cta,secao:b.copy.secao},b.copy.itens)
 const cards=b.copy.itens.map(([titulo,texto],i)=>preencher('<article><small>0'+(i+1)+'</small><h3>{{titulo}}</h3><p>{{texto}}</p></article>',{titulo,texto})).join("")
 return preencher(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{{nome}} | {{categoria}} em Campinas</title><meta name="description" content="{{intro}}"><meta name="robots" content="noindex,nofollow"><style>
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 Arial,sans-serif}
.km{--bg:#f8f3fa;--ink:#2e1933;--btn:#532a5c;--on:white;--font:Georgia,serif;--weight:400;--round:12px;--hi:#602f66}
.km em{font-style:italic}.km strong:before{content:"✦"}
.fr{--bg:#eff5fa;--ink:#10253b;--btn:#103f83;--on:white;--font:Arial;--round:5px;--hi:#113f87}
.fr strong:before{content:"//";font-style:italic}.fr h1,.km h1{font-size:clamp(40px,6vw,86px)}
.bianchi{--bg:#fcf5ed;--ink:#422820;--btn:#803f30;--on:white;--font:Georgia,serif;--weight:400;--round:80px;--hi:#75331f}
.mil-sol{--bg:#f5fbf7;--ink:#082f32;--btn:#073638;--on:white;--font:Arial;--round:12px;--hi:#00564c}.mil-sol strong:before{color:#865200}
.excellence{--bg:#101216;--ink:#f4f6fa;--btn:#ff604b;--on:#111;--font:Arial;--round:2px;--hi:#ff604b}
header,main,footer{width:min(88%,1220px);margin:auto}header,nav,footer{display:flex;align-items:center;justify-content:space-between;gap:25px}header,footer{padding:28px 0;font-size:15px}
strong,h1,h2,h3{font-family:var(--font);font-weight:var(--weight,700);letter-spacing:-.045em;line-height:1.04;margin:0}
strong{font-size:clamp(20px,2.2vw,31px)}strong:before{content:"✳";color:var(--hi);margin-right:10px}
.excellence strong:before{content:"///";font-style:italic}
a{color:inherit;text-underline-offset:5px}a:focus-visible,summary:focus-visible{outline:3px solid var(--ink);outline-offset:5px}
a:not(.btn){position:relative;display:inline-block;text-decoration:none;font-weight:600;padding-block:11px}
a:not(.btn)::after{content:"";position:absolute;left:0;right:0;bottom:6px;height:2px;background:currentColor;transform-origin:left;transform:scaleX(0);transition:transform 350ms}
a:not(.btn):is(:hover,:focus-visible,:active)::after{transform:scaleX(1)}
aside a:not(.btn){text-decoration:underline}aside a:not(.btn)::after{display:none}
.btn:is(:hover,:focus-visible,:active){background:var(--ink);color:var(--bg);text-decoration:none}
@media(prefers-reduced-motion:reduce){a:not(.btn)::after{transition:none}}
@media(max-width:1000px){header strong{max-width:50%}}
nav a:last-child{white-space:nowrap}main,header,footer{overflow-wrap:anywhere}

section,footer,article{border-top:1px solid color-mix(in srgb,currentColor 25%,transparent)}
section{padding:65px 0}.hero{display:grid;grid-template-columns:55% 45%;align-items:center;padding:48px 0}
svg{width:100%;filter:drop-shadow(0 16px 16px #0002)}h1{font-size:clamp(45px,7vw,97px);margin:24px 0}
em{display:block;color:var(--hi);font-style:normal}.bianchi em,.excellence em{font-style:italic}
.excellence h1{font-size:clamp(42px,6.3vw,88px)}
p{max-width:47ch;margin:18px 0 28px}small{font:bold 12px Arial;text-transform:uppercase;letter-spacing:.14em;color:var(--hi)}
.btn{display:inline-block;background:var(--btn);color:var(--on);padding:17px 24px;border-radius:var(--round);font:bold 16px Arial;text-decoration:none}
aside{margin-top:23px;font-size:14px}h2{font-size:clamp(38px,4vw,60px)}h3{font-size:29px;margin-top:22px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4%;margin-top:42px}article{padding-top:24px}
footer{padding:45px 0;flex-wrap:wrap}footer p{margin:12px 0}footer a{display:inline-block;padding:8px 12px 8px 0}
@media(max-width:800px){nav a:first-child{display:none}.hero,.grid{grid-template-columns:1fr;gap:20px}svg{max-width:410px;margin:auto}.hero{padding:40px 0 20px}section{padding:38px 0}h1,.fr h1,.km h1,.excellence h1{font-size:clamp(38px,11.3vw,74px)}header{gap:12px}strong{max-width:64%}.btn{font-size:15px;padding:16px}footer{display:block}}
</style></head><body class="{{design}}"><header><strong>{{nome}}</strong><nav><a href="#guia">{{secao}}</a><a href="#contato">Contato ↓</a></nav></header>
<main><section class="hero"><div><small>{{categoria}} · Campinas</small><h1>{{titulo}} <em>{{destaque}}</em></h1><p>{{intro}}</p><a class="btn" href="{{link}}">{{cta}}　↗</a><aside>★ {{nota}}　·　<a href="{{maps_link}}">{{avaliacoes}} avaliações no Google</a></aside></div>${arte(b.design)}</section>
<section id="guia"><h2>{{secao}}</h2><div class="grid">${cards}</div></section></main>
<footer id="contato"><div><small>Como chegar</small><p>{{endereco}}</p>{{horario}}<br><a href="{{maps_link}}">Abrir no mapa ↗</a></div><div><strong>{{nome}}</strong><p><a href="{{tel_link}}">{{telefone}}</a>${b.instagram?'<a href="{{instagram}}">Instagram ↗</a>':""}</p><a class="btn" href="{{link}}">{{cta}}　↗</a></div></footer></body></html>`,{...v,...b.copy,itens:"",design:b.design,horario:b.horario??"Consulte os horários antes de ir.",link:b.whatsapp?v.whatsapp_link:v.tel_link})
}
