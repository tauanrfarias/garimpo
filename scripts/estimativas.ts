import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { coincide, sugerir, projetar, protegido, type Lead, type Estimativa } from "../src/lib/comercial";
import { pasta } from "../src/lib/campanha-local";
import { brl } from "../src/lib/etapas";

type Ficha = Lead & { estimativa?: Estimativa; abordagem?: string; placeId:string };
const ler = (arquivo:string) => JSON.parse(readFileSync(arquivo,"utf8"));
const {data,registros} = ler(pasta+"/conferencia.json") as {data:number; registros:(Lead & {bloqueado:boolean})[]};
if (!Number.isFinite(data) || Math.abs(Date.now()-data)>300000) throw Error("Refaça a conferência do banco");
const destino = pasta+"/fichas.json";
const fonte = "dados/campanhas/cmxxf7ge900018of6xwy1zn83/ranking.json";
type Entrada = Ficha & {segmento:{beneficio:string;ticket:string};linkMaps:string;score:number};
const fichas: Ficha[] = existsSync(destino) ? ler(destino) : ler(fonte).map((l:Entrada,i:number) => ({
  prioridade:i+1,placeId:l.placeId,nome:l.nome,telefone:l.telefone,whatsapp:l.whatsapp,cidade:"Campinas/SP",
  categoria:l.categoria,fonte:l.linkMaps,score:l.score,statusComercial:"sem_proposta",
  observacoes:"Porte a confirmar. Ticket "+l.segmento.ticket+" estimado pelo segmento. Escopo a validar. "+l.segmento.beneficio+".",
  abordagem:"Como vocês recebem pedidos hoje? Posso mostrar uma ideia para "+l.segmento.beneficio.toLowerCase()+"?"
}));
const ativas: Estimativa[] = [];
const linhas = [["Empresa","Cidade","Segmento","Status","Plano","Justificativa","Implantação","Mensalidade","Abordagem"]];
for (const f of fichas) {
  const banco = registros.filter(n => coincide(f,n));
  const livre = f.statusComercial==="sem_proposta" && !protegido(f) && banco.length<=1 && !banco.some(n=>n.bloqueado);
  const e = livre ? sugerir(f,f) : null;
  if (e) {
    f.estimativa=e;
    ativas.push(e);
  }
  linhas.push([f.nome,f.cidade??"",f.categoria??"",e?f.statusComercial!:"Preservado",e?.plano??"",e?.motivo??"",
    e?.valores?brl(e.valores.implantacao):"",e?.valores?brl(e.valores.mensalidade):"",e?f.abordagem??"":""]);
}
function gravar(nome:string,valor:string) {
  const arquivo=pasta+"/"+nome;
  writeFileSync(arquivo+".tmp",valor);
  renameSync(arquivo+".tmp",arquivo);
}
const p=projetar(ativas);
const campo=(s:string)=>'"'+s.replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"';
gravar("fichas.csv","\uFEFF"+linhas.map(l=>l.map(campo).join(";")).join("\r\n"));
gravar("projecoes.json",JSON.stringify(p,null,2));
gravar("projecoes.md",["# Campinas/SP · projeções internas",ativas.length+" elegíveis de "+fichas.length,
  ...Object.entries(p.quantidades).map(([k,v])=>k+" · "+v),
  p.precificados ? "Implantação "+brl(p.implantacao)+" · mínimo "+brl(p.minima)+" · mensal "+brl(p.mensal)+" · anual recorrente "+brl(p.anual)+" · potencial "+brl(p.potencial) : "Sem valores aprovados para projeção.",
  ...ativas.map(e=>"- "+e.plano+" · "+e.motivo)].join("\n\n"));
gravar("fichas.json",JSON.stringify(fichas,null,2));
console.log(ativas.length,"elegíveis,",p.precificados,"com preço");
