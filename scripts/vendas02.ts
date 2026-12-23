import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { responder } from "../src/lib/comercial/sales";
import { carregar } from "../src/lib/comercial/sales-negociacao";
import { cancelarFollowUp, proximoFollowUp } from "../src/lib/comercial/pipeline";
import { testarFinanceiro } from "./vendas02-financeiro";

const casos = [
  {id:"bianchi", nome:"Estética Bianchi", propostas:["Faz por 450?"], esperado:47500},
  {id:"mil-sol", nome:"Mil Sol Placas Solares", propostas:["Ofereço 430","Posso pagar 462,50"], esperado:46250},
  {id:"excellence", nome:"Excellence Automotive Service", propostas:["Faz por 410?","Ofereço 415","Meu limite é 420","Consigo pagar 400"], esperado:40000},
];
const ler = (arquivo:string)=>readFileSync(arquivo,"utf8").replace(/^\uFEFF/,"");
const leads: {nome:string;endereco:string}[] = JSON.parse(ler("dados/campanhas/cmxxf7ge900018of6xwy1zn83/todos.json"));

async function simular({id,nome,propostas,esperado}:typeof casos[number]) {
  const pasta = "dados/missao02/"+id;
  mkdirSync(pasta,{recursive:true});
  const lead = leads.find(l=>l.nome.startsWith(nome));
  assert.ok(lead);
  const briefing = existsSync(pasta+"/briefing.json") ? JSON.parse(ler(pasta+"/briefing.json")) : null;
  const html = existsSync(pasta+"/dist/index.html") ? ler(pasta+"/dist/index.html") : "";
  const empresa = briefing?.nome || nome;
  const titulo = html.match(/<title[^>]*>(.*?)<\/title>/is)?.[1].trim();
  if (html) assert.ok(titulo);
  const mensagens: {etapa:string;texto:string}[] = [];
  const registrar = (etapa:string,texto:string)=>mensagens.push({etapa,texto});
  registrar("SIMULATION","Conversa fictícia, sem envio. "+(briefing?"Briefing local. ":"Briefing pendente. ")+(titulo || "Landing pendente."));
  registrar("Apresentação pessoal • rascunho","Opa, tudo bem? Me chamo Antonio Tauan, trabalho com desenvolvimento de sites e conheci a "+empresa+" enquanto pesquisava negócios em "+(lead.endereco.includes("Campinas")?"Campinas":"sua região")+". Montei uma prévia para vocês. Posso te mostrar sem compromisso?");
  let memoria = "{}";
  const previa = "https://"+id+".invalid/previa";
  function turno(texto:string, etapa:string) {
    registrar("Cliente simulado",texto);
    const r = responder(texto,memoria,id+"-"+mensagens.length,previa,empresa);
    assert.equal(r.etapa,etapa,texto);
    assert.equal(r.texto.includes(previa),etapa==="PREVIEW_SENT");
    memoria=r.memoria;
    registrar(r.etapa,r.texto || "(sem envio)");
  }
  turno("Tenho interesse.","RESPONDED");
  turno("Pode me mostrar?","PREVIEW_SENT");
  if(titulo) registrar("Cliente simulado","Abri a página “"+titulo+"”.");
  turno("Quanto custa?","NEGOTIATING");
  assert.equal(carregar(memoria).oferta,49990);
  const bifurcacao=memoria;
  turno("Achei caro. Tem desconto?","NEGOTIATING");
  assert.equal(carregar(memoria).oferta,49990);
  for(const oferta of propostas) turno(oferta,"NEGOTIATING");
  turno("Aceito a proposta.","PROPOSAL_ACCEPTED");
  const acordo=carregar(memoria);
  assert.equal(acordo.aceito,esperado);
  const financeiro=await testarFinanceiro(id,acordo.aceito);
  registrar("Ramo alternativo • recusa","Cenário independente após a apresentação do preço.");
  memoria=bifurcacao;
  turno("Não tenho interesse.","LOST");
  assert.ok(cancelarFollowUp("LOST",new Date(),null,false));
  registrar("Ramo alternativo • retorno","Cenário independente após a apresentação do preço.");
  memoria=bifurcacao;
  turno("Vou pensar.","RESPONDED");
  registrar("Cliente simulado","Pode retomar amanhã às 10h.");
  const agora=new Date("2026-12-21T15:00:00Z");
  const data=proximoFollowUp("retorno",agora,0,{},new Date("2026-12-22T13:00:00Z"));
  assert.ok(data && !cancelarFollowUp("RESPONDED",agora,null,false));
  registrar("FOLLOW_UP","Como combinamos, estou retomando a conversa sobre o site da "+empresa+". Ficou alguma dúvida sobre a proposta?");
  turno("Quero falar com o Antonio.","HUMAN_SUPPORT");
  for(const [arquivo,dados] of Object.entries({vendas:mensagens,financeiro,negociacao:acordo})) {
    writeFileSync(pasta+"/"+arquivo+".json",JSON.stringify(dados,null,2)+"\n");
  }
  console.log(id,acordo.aceito,{briefing:!!briefing,titulo});
}
async function executar() {
  for(const caso of casos) await simular(caso);
}
executar().catch(erro=>{console.error(erro);process.exitCode=1;});
