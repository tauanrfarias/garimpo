"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { integracao } from "@/lib/config";
import { exigirUsuario } from "@/lib/sessao";
import { chaveRevisao, classificarSite, dominio, normalizarUrl, temSiteProprio, validarRevisao, type Revisao } from "@/lib/site";

export async function salvarRevisao(id:string,f:FormData) {
  await exigirUsuario();
  const chave=chaveRevisao(id);
  try {
    await db.$transaction(async tx=>{
      const a=await tx.achado.findUniqueOrThrow({where:{id}});
      const registro=await tx.config.findUnique({where:{chave}});
      const anterior:Revisao|undefined=registro?JSON.parse(registro.valor):undefined;
      const estado=String(f.get("estado")) as Revisao["estado"];
      const url=String(f.get("url")??"").trim();
      const r:Revisao={estado,original:a.site,url:normalizarUrl(url)?.href??null,
        fonte:String(f.get("fonte")??""),justificativa:String(f.get("justificativa")??"").trim().slice(0,600),data:new Date().toISOString()};
      if(url && !r.url) throw Error("URL inválida.");
      validarRevisao(r,anterior);
      const valor=JSON.stringify(r);
      await tx.config.upsert({where:{chave},create:{chave,valor},update:{valor}});
    });
    revalidatePath("/oportunidades");
    return "Revisão salva";
  } catch(e) {
    return e instanceof Error && e.message.length<100?e.message:"Não foi possível salvar. Atualize a ficha.";
  }
}

export async function pesquisarSite(id:string,via:"instagram"|"serper") {
  await exigirUsuario();
  const a=await db.achado.findUniqueOrThrow({where:{id}});
  const links=new Map<string,{url:string;pontos:number}>();
  const palavras=(s:string)=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().split(/[^a-z0-9]+/).filter(v=>v.length>2);
  const perfil=normalizarUrl(a.site);
  const usuario=perfil && /^(www\.)?instagram\.com$/.test(perfil.hostname)?perfil.pathname.split("/")[1]:"";
  function incluir(url:string,descricao:string,bio=false){
    const host=dominio(url);
    if(!host || !temSiteProprio(url) || /(^|\.)(cdninstagram\.com|fbcdn\.net|meta\.com|threads\.net)$/.test(host)) return;
    const texto=palavras(url+" "+descricao);
    const tem=(s:string|null)=>palavras(s??"").some(p=>texto.includes(p));
    const tel=a.telefone?.replace(/\D/g,"").slice(-8);
    const telefone=tel?.length===8 && descricao.replace(/\D/g,"").includes(tel);
    if(!bio && !telefone && !tem(a.nome)) return;
    const pontos=Number(bio)*8+Number(telefone)*6+Number(tem(a.cidade))*2+Number(tem(a.endereco))*2+Number(tem(usuario));
    if((links.get(host)?.pontos??-1)<pontos) links.set(host,{url:classificarSite(url).url!,pontos});
  }
  try {
    if(via==="serper"){
      const chave=(await integracao("rastro","serper"))?.apiKey;
      if(!chave) throw Error();
      const res=await fetch("https://google.serper.dev/search",{method:"POST",headers:{"X-API-KEY":String(chave),"Content-Type":"application/json"},
        body:JSON.stringify({q:[a.nome,a.cidade,"site oficial"].join(" "),gl:"br",hl:"pt-br"}),signal:AbortSignal.timeout(9000),cache:"no-store"});
      if(!res.ok) throw Error();
      for(const item of (await res.json()).organic) incluir(item.link,item.title+" "+item.snippet);
    } else if(via==="instagram" && /^[a-z0-9_.]{1,30}$/i.test(usuario)){
      const res=await fetch("https://www.instagram.com/"+usuario+"/",{redirect:"error",signal:AbortSignal.timeout(8000),cache:"no-store"});
      if(!res.ok) throw Error();
      const texto=(await res.text()).replaceAll("\\/","/");
      for(const m of texto.matchAll(/"(?:external_url|bio_url|url)"\s*:\s*"(https?:[^"]+)"/g))
        if(!m[0].startsWith('"url"') || texto.slice(Math.max(0,m.index-400),m.index).includes("bio_links")) incluir(m[1],"",true);
    }
  } catch {return {aviso:"Fonte indisponível ou não configurada. Confira manualmente.",links:[]}}
  return {aviso:links.size?"Confira a unidade antes de decidir.":"Sem candidatos. Confira manualmente.",links:[...links.values()].sort((x,y)=>y.pontos-x.pontos)};
}
