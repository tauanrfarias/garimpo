import {readFileSync} from "node:fs"
import {MODELOS_PRONTOS} from "../modelos-prontos"
import {preencher} from "../modelos"

const modelo=MODELOS_PRONTOS.find(m=>m.slug==="korely-bento")!.html
const fotos=[4315572,8985519,8985860,8986040]
const dados=(p:string)=>readFileSync(p).toString("base64")
const foto=(n:number)=>"data:image/webp;base64,"+dados("dados/missao02/fr/"+fotos[n]+".webp")
const estilo=modelo.split("<style>")[1].split("</style>")[0].replace(/\/modelos\/bento\/[\w-]+\.woff2/g,p=>"data:font/woff2;base64,"+dados("public"+p))
const grade=modelo.split('<div class="bt-grade">')[1].split("</header>")[0]
const icone='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>'
const botao='<a class="pv-botao" href="{{tel_link}}">{{cta}} '+icone+'</a>'
export function bentoOficina(v:Record<string,string>,itens:string[][]){
 const alt=["Mãos trabalhando no motor de um carro","Detalhe de um conjunto mecânico","Mecânico de uniforme azul trabalhando na bancada","Carro com o capô aberto ao lado de uma bancada"]
 const img=(i:number)=>'<img src="'+foto(i)+'" alt="'+alt[i]+', imagem ilustrativa">'
 let i=0
 const blocos=grade.replace(/<img[^>]*>/g,()=>img(i++))
 .replace(/ data-conta="[^"]+"| data-r="[^"]+"/g,"")
 .replace(/aria-label="Nota [^"]+"/,'aria-label="Nota {{nota}} de 5"')
 .replace("{{cidade}}","Foto ilustrativa")
 .replace("Presencial e online","Jardim Conceição")
 .replace(/Segunda a quinta[^<]+/,"Av. Carlos Grimaldi, 26")
 const passos=itens.map(([titulo,texto],j)=>preencher('<article class="bt-servico"><div><span class="bt-rot">0'+(j+1)+'</span><h3>{{titulo}}</h3><p>{{texto}}</p></div></article>',{titulo,texto})).join("")
 return preencher(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>{{nome}} | Oficina mecânica em Campinas</title><meta name="robots" content="noindex,nofollow"><meta name="description" content="Oficina especializada em Mitsubishi no Jardim Conceição, em Campinas. Consulte o atendimento para seu veículo por telefone.">
 <style>${estilo}
 html{scroll-padding-top:96px}
 .pv.bt{--papel:#f3f5f7;--tinta:#101f30;--acento:#b53018;--segunda:#173952;--claro:#ffad7a;--raio:22px;background:var(--papel);padding-bottom:0}
 .bt-nav{box-sizing:border-box}.bt-nav .pv-botao{color:#102133}
 .bt .bt-hero h1{font-size:clamp(52px,13.3vw,172px);margin-top:16px;letter-spacing:-.035em;word-spacing:.055em}
 .bt .bt-num strong{letter-spacing:-.025em}
 @media(max-width:767px){.bt .bt-grade .escuro{grid-column:1/-1;flex-direction:row;align-items:center;justify-content:flex-start;min-height:112px;gap:18px}.bt .bt-grade .escuro svg{flex:none}}
 .bt-hero h1 span{color:var(--acento)}
 .bt-hero-sub p,.bt-servico p,.bt-topo p{color:#304153}
 .bt-hero-sub p{max-width:32em}
 .bt .bt-grade img{height:100%;width:100%;object-fit:cover;object-position:center}
 .bt .bt-retrato{aspect-ratio:auto}.bt-num:not(.cor,.escuro) span{color:var(--tinta)}
 .bt-num.cor span,.bt-num.escuro span,.bt-final-cta p{color:white}
 .bt-num.escuro strong{overflow-wrap:normal}
 .bt-hero .credito{font-size:14px;margin-top:12px;color:#364658}
 .bt .bt-carrossel{grid-auto-columns:calc((100% - 20px)/3);margin-top:28px}
 .bt-servico>div{height:100%}.bt-servico h3{margin-block:24px 12px}
 .bt .bt-faq details{transition:none}.bt-faq details p,.bt-final-dados span{opacity:1}
 .bt-faq summary:after{content:"+";font-size:30px}.bt-faq details[open] summary:after{content:"−"}
 .bt .bt-final-cta h2{font-size:clamp(40px,5vw,74px)}
 .bt .bt-final-dados div{display:block}
 .bt .bt-final-dados a{display:inline-block;font-weight:700}
 .bt .bt-final .bt-foto img{height:100%;object-position:center 60%}
 .bt .linha{position:relative;text-decoration:none;padding-block:8px}
 .linha:after{content:"";position:absolute;inset:auto 0 4px;height:2px;background:currentColor;transform-origin:left;transform:scaleX(0);transition:transform 350ms}
 .linha:is(:hover,:focus-visible,:active):after{transform:scaleX(1)}
 .bt a:focus-visible,.bt summary:focus-visible{outline:3px solid white;outline-offset:2px;box-shadow:0 0 0 7px #143852}
 .bt .pv-botao:is(:hover,:focus-visible,:active){background:#213f52;color:#fff}
 .bt .bt-nav .pv-botao:is(:hover,:focus-visible,:active){color:#101f30;background:#ffcfad}
 .bt footer{padding:22px 32px 42px;font-size:14px}
 @media(max-width:1023px){.bt .bt-retrato{aspect-ratio:1.6}.bt .bt-grade{grid-template-columns:repeat(2,minmax(0,1fr))}.bt .bt-foto{aspect-ratio:auto}.bt .bt-num{padding:16px}.bt-num.escuro strong{font-size:clamp(19px,5vw,30px)!important}.bt .bt-num span{font-size:14px}.bt .bt-carrossel{grid-auto-flow:row;grid-template-columns:1fr;grid-auto-columns:auto;margin-inline:0;padding:0}.bt .bt-final .bt-foto{min-height:0;aspect-ratio:1.8}.bt .bt-hero-sub p{font-size:18px}}
 @media(max-width:600px){.bt .bt-hero h1{font-size:15vw}.bt .bt-hero-sub .pv-botao{width:100%}.bt .bt-sec{padding-block:62px}.bt .bt-etiqueta{font-size:12px;left:6px;bottom:6px;padding:5px 8px}.bt .bt-rot{font-size:12px;letter-spacing:.08em}.bt .bt-final-cta{min-height:300px}.bt .bt-h2{font-size:38px}.bt .bt-nav{gap:5px}.bt .bt-nav .pv-botao{padding:8px 14px}.bt .bt-num .pv-estrelas{letter-spacing:0}}
 @media(prefers-reduced-motion:reduce){.bt *,.bt *:after{transition:none!important;animation:none!important}}
 </style></head><body><div class="pv bt">
 <nav class="bt-nav" aria-label="Principal"><a class="bt-marca" href="#topo">F&amp;R <i>Oficina</i></a><div class="bt-links"><a href="#como">Atendimento</a><a href="#duvidas">Dúvidas</a><a href="#contato">Localização</a></div><a class="pv-botao" href="#contato">Contato ↓</a></nav>
 <main><header class="bt-hero bt-caixa" id="topo"><span class="bt-rot">Oficina mecânica em Campinas</span>
 <h1>Oficina <span>F&amp;R</span></h1>
 <div class="bt-hero-sub"><p>Especializada em Mitsubishi no Jardim Conceição. Ligue para consultar o atendimento para o seu modelo.</p>${botao}</div>
 <div class="bt-grade">${blocos}<p class="credito">Fotos ilustrativas · <a class="linha" href="{{maps_link}}">Ver avaliações no Google ↗</a></p></header>
 <section id="como" class="bt-sec bt-caixa"><span class="bt-rot">Atendimento</span><h2 class="bt-h2">{{secao}}</h2><div class="bt-carrossel">${passos}</div></section>
 <section class="bt-sec bt-caixa bt-faq-caixa" id="duvidas" style="padding-top:0"><div><span class="bt-rot">Dúvidas</span><h2 class="bt-h2">Perguntas frequentes</h2></div>
 <div class="bt-faq"><details><summary>A oficina atende meu Mitsubishi?</summary><p>Informe o modelo e o ano pelo telefone {{telefone}}. A F&amp;R confirma se atende o veículo e o serviço que você precisa.</p></details>
 <details><summary>Preciso agendar a visita?</summary><p>Consulte os horários e a disponibilidade antes de levar o carro. A ligação é o canal para combinar a visita.</p></details>
 <details><summary>Como peço um orçamento?</summary><p>Descreva o problema na ligação. Pergunte se é necessário levar o carro para avaliação e se há cobrança pelo diagnóstico.</p></details></div></section>
 <section class="bt-final bt-caixa" id="contato"><div class="bt-bloco bt-final-cta"><div><h2>Fale com a oficina</h2><p>Consulte a agenda e combine a chegada do seu carro.</p></div>${botao}</div>
 <div class="bt-bloco bt-foto">${img(3)}</div><div class="bt-bloco bt-final-dados"><div><span>Telefone</span><strong><a href="{{tel_link}}">{{telefone}}</a></strong></div><div><span>Endereço</span><strong>{{endereco}}</strong><a class="linha" href="{{maps_link}}">Abrir no mapa ↗</a></div></div></section></main>
 <footer class="bt-caixa">{{nome}} · Prévia conceitual com fotos ilustrativas do Pexels.</footer></div></body></html>`,v)
}
