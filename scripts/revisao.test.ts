import test from "node:test";
import assert from "node:assert/strict";
import { validar } from "../src/lib/precos";
import { filtrar, resultados, sugerir, projetar, coincide, protegido } from "../src/lib/comercial";
import { aplicarRevisao, melhorSite, classificarSite, validarRevisao, type Revisao } from "../src/lib/site";
import { scoreOportunidade, ehQuente } from "../src/lib/prioridade";
import { promptLanding, linkDemo } from "../src/lib/demonstracao";
import { overpass } from "../src/lib/overpass";

const p={precoRegular:150,implantacao:100.01,primeiraNegociacao:91.12,valorMinimo:90,descontoMaximo:10.01,mensalidade:10.12};
const exemplo={nome:"Exemplo QA",cidade:"Campinas/SP",telefone:"(19) 91234-5678"};
test("centavos e projeções sem orçamentos avulsos",()=>{
  const valores=validar(p);
  assert.equal(valores.primeiraNegociacao,9112);
  for(const alteracao of [{implantacao:100.011},{primeiraNegociacao:101},{primeiraNegociacao:89},{descontoMaximo:1},{valorMinimo:0},{mensalidade:0}])
    assert.throws(()=>validar({...p,...alteracao}));
  const a={...sugerir(exemplo)!,valores};
  const r=projetar([a,a,sugerir({...exemplo,observacoes:"loja virtual"})!]);
  assert.equal(r.potencial,20002+12*2024);
  assert.equal(r.mediaMensal,1012);
  assert.equal(r.minima,18000);
  assert.equal(r.precificados,2);
});
test("escopo, campanha, DDI, alternativas, cidades e compromissos",()=>{
  const f={...exemplo,plano:"Profissional" as const,motivo:"Portfólio"};
  assert.equal(sugerir(exemplo,f)?.plano,"Profissional");
  for(const [observacoes,plano] of [["página simples","Essencial"],["várias unidades","Premium"],["e-commerce","Orçamento separado"],["integrações avançadas","Orçamento separado"]])
    assert.equal(sugerir({...exemplo,observacoes},f)?.plano,plano);
  assert(coincide(exemplo,{nome:"Outra",alternativos:["+55 19 91234-5678"]}));
  assert(coincide(exemplo,{nome:"Exêmplo QA",cidade:"Campinas, SP"}));
  assert(!coincide(exemplo,{...exemplo,cidade:"Campinas/RS"}));
  for(const a of [{etapa:"CONTATADO"},{valorFechado:0},{cobrancas:[{}]},{statusComercial:"proposta_apresentada"},{observacoes:"Em negociação"},{eventos:[{tipo:"NOTA",texto:"Contrato vigente"}]}]){
    assert(protegido({...exemplo,...a}));
    assert.equal(sugerir(exemplo,{...exemplo,...a}),null);
  }
});
const r:Revisao={estado:"ausente",original:null,url:null,fonte:"manual",justificativa:"QA",data:new Date().toISOString()};
test("revisão, domínio, páginas hospedadas e validação",()=>{
  assert.equal(classificarSite("exemplo.my.canva.site").tipo,"hospedada");
  assert.equal(classificarSite("https://nome:senha@example.org").tipo,"nenhum");
  assert.equal(melhorSite("instagram.com/qa","site.canva.site"),"https://site.canva.site/");
  assert.equal(melhorSite("example.org","site.canva.site"),"https://example.org/");
  assert.throws(()=>validarRevisao({...r,original:"example.org"}));
  assert.throws(()=>validarRevisao({...r,fonte:"qualquer"}));
  assert.throws(()=>validarRevisao({...r,estado:"confirmado",url:"wa.me/123"}));
  const registro={...r,estado:"confirmado" as const,url:"https://example.org"};
  assert.equal(aplicarRevisao("https://example.com",registro).revisao?.estado,"pendente");
  assert.equal(aplicarRevisao("http://www.example.org/loja",registro).revisao?.estado,"confirmado");
});
test("prioridade e regras de quente",()=>{
  const l={...exemplo,placeId:null,linkMaps:null,endereco:null,categoria:null,latitude:null,longitude:null,site:null,nota:4.5,totalAvaliacoes:50};
  assert.equal(scoreOportunidade(l),74);
  assert(!ehQuente(l));
  assert(ehQuente({...l,revisao:r}));
  assert.equal(scoreOportunidade({...l,revisao:r}),100);
  assert.equal(scoreOportunidade({...l,revisao:r,site:"instagram.com/qa"}),94);
  assert.equal(scoreOportunidade({...l,site:"qa.canva.site"}),80);
  assert(!ehQuente({...l,site:"qa.canva.site"}));
  assert.equal(scoreOportunidade(l,"medio"),82);
  assert.equal(scoreOportunidade(l,"neutro"),80);
});
test("prompt mínimo e links locais/externos",()=>{
  const lead={...exemplo,observacoes:"segredo",instagram:""};
  assert(!promptLanding(lead).includes("segredo"));
  assert(!promptLanding(lead).includes('"instagram"'));
  assert(promptLanding({...lead,instagram:"@teste"}).includes("@teste"));
  for(const s of ["http://localhost:4321","http://[::1]","http://127.0.0.1"]) assert(linkDemo(s)?.local);
  assert.equal(linkDemo("https://example.org")?.local,false);
  for(const s of ["http://example.org","http://127.exemplo.org","javascript:alert(1)","https://u:p@example.org","https://a.org/"+"a".repeat(2048)]) assert.equal(linkDemo(s),null);
});
test("Overpass, erros de provedor e limites",async t=>{
  for(const [status,body,regex] of [[406,"",/406/],[429,"",/Limite de consultas/],[500,"",/500/],[200,"{",/JSON inválido/],[200,"{}",/incompleta/],[200,'{"elements":[],"remark":"timeout"}',/incompleta/]] as const){
    const mock=t.mock.method(globalThis,"fetch",async()=>new Response(body,{status}));
    await assert.rejects(overpass("x"),regex);
    mock.mock.restore();
  }
  for(const nome of ["TimeoutError","TypeError"]){
    const mock=t.mock.method(globalThis,"fetch",async()=>{throw Object.assign(Error(),{name:nome})});
    await assert.rejects(overpass("x"),nome==="TimeoutError"?/Tempo limite/:/conexão/);
    mock.mock.restore();
  }
});

test("filtros combinados, meta e valores independentes",()=>{
 const n={nome:"Oficina Fictícia",categoria:"Mecânica"};
 const e=sugerir(n)!;
 assert(filtrar(n,e,{nome:"ficticia",segmento:"mecanica",plano:"Essencial"}));
 assert(!filtrar(n,e,{nome:"ficticia",plano:"Premium"}));
 const base=[{...n,etapa:"FECHADO",valorFechado:10201},{...n,etapa:"FECHADO"},n];
 assert.deepEqual(resultados(base,2500,2),{clientes:2,informados:1,valorFechado:10201,pagamentos:2500,revisar:true});
 assert.equal(resultados(base,2500,3).revisar,false);
});
