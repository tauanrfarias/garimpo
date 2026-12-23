import {existsSync, readFileSync, readdirSync} from "node:fs"
import {join} from "node:path"
import {z} from "zod"
import {normalizarNumero} from "../telefone"
import type {Linha} from "./relatorio"
import type {Evidencia} from "./tipos-s2"

function ler<T>(arquivo:string, schema:z.ZodType<T>){
  if(!existsSync(arquivo))return
  try{return schema.safeParse(JSON.parse(readFileSync(arquivo,"utf8"))).data}
  catch(e){if(!(e instanceof SyntaxError))throw e}
}
const url=z.url({protocol:/^https?$/})
const dataISO=z.iso.date()
const fichas=z.record(z.string(),z.object({url,body:z.string()}))
const cards=z.array(z.object({link:url,text:z.string()}))
const meses="jan fev mar abr mai jun jul ago set out nov dez".split(" ")

export function fontesLocais(dir:string, ficha:Linha):Evidencia[]{
  const itens:Evidencia[]=[]
  function registrar(campo:string,v:unknown,fonte:string,link:string|null|undefined,data:string,
                     confianca:number,status:Evidencia["status"]="VALIDADO"){
    if(v==null||!String(v).trim()||!link||!url.safeParse(link).success||
       !dataISO.safeParse(data).success||data>ficha.dia)return
    itens.push({campo,valor:String(v),fonte,url:link,data,confianca,status})
  }
  const {placeId,coleta,linkMaps,pesquisa:p,fonteVolume}=ficha
  for(const campo of ["nome","telefone","endereco","bairro","cidade","uf","categoria","nota","site","instagram","facebook"] as const)
    registrar(campo,ficha[campo],"Google Maps",linkMaps,coleta,95)
  registrar("totalAvaliacoes",ficha.totalAvaliacoes,fonteVolume?"Diretório":"Google Maps",
    fonteVolume||linkMaps,coleta,fonteVolume?75:95)
  if(!p?.website)registrar("website",ficha.website,"Google Maps",linkMaps,coleta,80,"PENDENTE")
  if(!p?.whatsapp)registrar("whatsapp",ficha.whatsapp,"Google Maps",linkMaps,coleta,90)
  if(p?.verificado){
    for(const campo of ["website","whatsapp","email"] as const)
      if(p[campo])registrar(campo,ficha[campo],"Revisão S1",p.fonte,p.verificado,90)
    if(p.presenca&&p.presenca!=="UNKNOWN")
      registrar("presenca",p.presenca,"Revisão S1",p.fonte,p.verificado,80,
        ficha.presenca===p.presenca?"VALIDADO":"DIVERGENTE")
  }
  if(!placeId)return itens
  function captura(texto:string,link:string,fonte:string){
    const nota=texto.match(/^([0-5],[0-9])(?:\s*\(([\d.]+)\))?$/m)
    const dados={
      nota:nota?Number(nota[1].replace(",",".")):null,
      totalAvaliacoes:nota?.[2]?Number(nota[2].replaceAll(".","")):null,
      telefone:normalizarNumero(texto.match(/\(\d{2}\)\s*\d{4,5}-\d{4}/)?.[0]??null),
      endereco:texto.match(/^(.+, Campinas - SP, \d{5}-\d{3})$/m)?.[1]
    }
    for(const campo of Object.keys(dados) as (keyof typeof dados)[]){
      const valor=dados[campo]
      if(typeof valor==="number"&&!Number.isFinite(valor))continue
      registrar(campo,valor,fonte,link,coleta,95,
        ficha[campo]!=null&&valor!==ficha[campo]?"DIVERGENTE":"VALIDADO")
    }
  }
  const perfil=ler(join(dir,"fichas.json"),fichas)?.[placeId]
  if(perfil){
    captura(perfil.body,perfil.url,"Ficha Maps")
    const m=perfil.body.match(/Do proprietário\s+(\d{1,2}) de (\w+)\.? de (\d{4})/)
    if(m){
      const dia=[m[3],String(meses.indexOf(m[2])+1).padStart(2,"0"),m[1].padStart(2,"0")].join("-")
      if(dataISO.safeParse(dia).success&&dia<=coleta)
        registrar("atividade",dia,"Ficha Maps",perfil.url,coleta,95)
    }
  }
  if(p?.atividade&&p.verificado&&p.atividade<=p.verificado&&!itens.some(e=>e.campo==="atividade"&&e.valor===p.atividade))
    registrar("atividade",p.atividade,"Revisão S1",p.fonte,p.verificado,80,
      itens.some(e=>e.campo==="atividade")?"DIVERGENTE":"VALIDADO")
  if(existsSync(dir))for(const nome of readdirSync(dir).filter(n=>/^\d+\.cards\.json$/.test(n))){
    for(const c of ler(join(dir,nome),cards)??[]){
      if(c.link.split("!").includes("1s"+placeId))captura(c.text,c.link,"Cartão Maps")
    }
  }
  const clientes=join(dir,"..","clientes")
  if(existsSync(clientes))for(const pasta of readdirSync(clientes,{withFileTypes:true})){
    if(!pasta.isDirectory())continue
    const base=join(clientes,pasta.name)
    const arquivo=join(base,"dossie-comercial.md")
    if(!existsSync(arquivo)||ler(join(base,"lead.json"),z.object({placeId:z.string()}))?.placeId!==placeId)continue
    const texto=readFileSync(arquivo,"utf8")
    const data=texto.match(/Verificação em (\d{2}\/\d{2}\/\d{4})/)?.[1].split("/").reverse().join("-")
    if(!data)continue
    const links=new Map(Array.from(texto.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g),m=>[m[1],m[2]]))
    // Só extrair afirmações explícitas no formato do dossiê revisado.
    const volumes=texto.match(/Consertin e Aberta Agora reportam (\d+), e ClimaTask, (\d+)\./)
    if(volumes)for(const fonte of ["Consertin","Aberta Agora","ClimaTask"]){
      const n=Number(volumes[fonte==="ClimaTask"?2:1])
      registrar("totalAvaliacoes",n,fonte,links.get(fonte),data,70,
        ficha.totalAvaliacoes!=null&&n!==ficha.totalAvaliacoes?"DIVERGENTE":"PENDENTE")
    }
    if(texto.includes("Instalação e limpeza de aparelhos aparecem em comentário público."))
      registrar("servicos","Instalação e limpeza de aparelhos","Campinas Guia",links.get("Campinas Guia"),data,65,"PENDENTE")
  }
  return itens
}
