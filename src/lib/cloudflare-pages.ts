import "server-only";

import { blake3Hex } from "@/lib/blake3";
import { enderecoPublico, integracao } from "@/lib/config";
import { db } from "@/lib/db";
import { revisar, estatico } from "./comercial/pacote";
import { renderizarPrevia } from "@/lib/previas";
import { randomUUID } from "node:crypto";

/**
 * Prévias no Cloudflare Pages (upload direto, o mesmo caminho do `wrangler pages deploy`):
 * cada prévia é um deploy num branch próprio do projeto, então ganha o endereço
 * <slug>.<projeto>.pages.dev e fica no ar mesmo com o Garimpo desligado.
 */

const API = "https://api.cloudflare.com/client/v4";
const PROJETO_PADRAO = "garimpo-previas";

type Cfg = { accountId: string; apiToken: string; projeto: string; automatico: boolean };
type Resposta<T> = { success: boolean; errors?: { code: number; message: string }[]; result: T };

export class CloudflareErro extends Error {}

export async function configPages(): Promise<Cfg | null> {
  const v = await integracao("publicacao", "cloudflare_pages");
  if (!v?.accountId || !v?.apiToken) return null;
  const projeto = String(v.projeto ?? "").trim().toLowerCase() || PROJETO_PADRAO;
  return { accountId: String(v.accountId).trim(), apiToken: String(v.apiToken).trim(), projeto, automatico: v.automatico === true };
}

async function chamar<T>(cfg: Cfg | { apiToken: string }, caminho: string, init: RequestInit = {}, token?: string): Promise<{ status: number; corpo: Resposta<T> }> {
  const r = await fetch(`${API}${caminho}`, {
    ...init,
    headers: { authorization: `Bearer ${token ?? cfg.apiToken}`, ...(init.body && typeof init.body === "string" ? { "content-type": "application/json" } : {}), ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(60_000),
    cache: "no-store",
  });
  const corpo = (await r.json().catch(() => ({ success: false, errors: [{ code: r.status, message: `HTTP ${r.status}` }] }))) as Resposta<T>;
  return { status: r.status, corpo };
}

const erroDe = (c: Resposta<unknown>, status: number) => c.errors?.map((e) => e.message).join(" · ") || `Cloudflare respondeu ${status}.`;

async function garantirProjeto(cfg: Cfg) {
  const caminho = `/accounts/${cfg.accountId}/pages/projects/${cfg.projeto}`;
  const r = await chamar<{ name: string; subdomain: string }>(cfg, caminho);
  if (r.corpo.success) return r.corpo.result;
  if (r.status !== 404) throw new CloudflareErro(erroDe(r.corpo, r.status));
  const c = await chamar<{ name: string; subdomain: string }>(cfg, `/accounts/${cfg.accountId}/pages/projects`, { method: "POST", body: JSON.stringify({ name: cfg.projeto, production_branch: "main" }) });
  if (!c.corpo.success) throw new CloudflareErro(`Não consegui criar o projeto "${cfg.projeto}": ${erroDe(c.corpo, c.status)}`);
  return c.corpo.result;
}

type Arquivo = { caminho: string; conteudo: string | Buffer; tipo: string };

/** Hash que o Pages usa para cada arquivo: BLAKE3(base64 do conteúdo + extensão), 32 hex. */
function hashDo(a: Arquivo) {
  const b64 = Buffer.from(a.conteudo).toString("base64");
  const ext = a.caminho.includes(".") ? a.caminho.slice(a.caminho.lastIndexOf(".") + 1) : "";
  return { b64, hash: blake3Hex(Buffer.from(b64 + ext)).slice(0, 32) };
}

/** Sobe os arquivos e cria o deploy no branch. Devolve o endereço fixo do branch. */
async function publicar(cfg: Cfg, branch: string, arquivos: Arquivo[], mensagem: string, headers?: string): Promise<{id:string;url:string}> {
  await garantirProjeto(cfg);
  const tk = await chamar<{ jwt: string }>(cfg, `/accounts/${cfg.accountId}/pages/projects/${cfg.projeto}/upload-token`);
  if (!tk.corpo.success) throw new CloudflareErro(erroDe(tk.corpo, tk.status));
  const jwt = tk.corpo.result.jwt;
  const itens = arquivos.map((a) => ({ a, ...hashDo(a) }));
  const hashes = itens.map((i) => i.hash);

  const faltam = await chamar<string[]>(cfg, "/pages/assets/check-missing", { method: "POST", body: JSON.stringify({ hashes }) }, jwt);
  if (!faltam.corpo.success) throw new CloudflareErro(erroDe(faltam.corpo, faltam.status));
  const subir = itens.filter((i) => faltam.corpo.result.includes(i.hash));
  if (subir.length) {
    const up = await chamar<unknown>(
      cfg,
      "/pages/assets/upload",
      { method: "POST", body: JSON.stringify(subir.map((i) => ({ key: i.hash, value: i.b64, metadata: { contentType: i.a.tipo }, base64: true }))) },
      jwt,
    );
    if (!up.corpo.success) throw new CloudflareErro(erroDe(up.corpo, up.status));
  }
  await chamar(cfg, "/pages/assets/upsert-hashes", { method: "POST", body: JSON.stringify({ hashes }) }, jwt).catch(() => null);

  const form = new FormData();
  form.append("manifest", JSON.stringify(Object.fromEntries(itens.map((i) => [`/${i.a.caminho}`, i.hash]))));
  form.append("branch", branch);
  form.append("commit_message", mensagem.slice(0, 300));
  form.append("commit_dirty", "true");
  // _headers não é arquivo do site: vai como campo do deploy (como o wrangler faz).
  if (headers) form.append("_headers", new Blob([headers], { type: "text/plain" }), "_headers");
  const d = await chamar<{ id:string; url: string; aliases?: string[] | null }>(cfg, `/accounts/${cfg.accountId}/pages/projects/${cfg.projeto}/deployments`, { method: "POST", body: form });
  if (!d.corpo.success) throw new CloudflareErro(erroDe(d.corpo, d.status));
  return d.corpo.result;
}
/** Link que vai para o cliente: o do Cloudflare quando houver, senão o do painel. */
export async function linkParaCliente(p: { slug: string; linkPublico?: string | null }, req?: Request) {
  return p.linkPublico || `${await enderecoPublico(req)}/p/${p.slug}`;
}

/** Teste da conexão: confere o token e o acesso aos projetos, sem publicar nada. */
export async function testarPages(): Promise<{ ok: boolean; mensagem: string }> {
  const cfg = await configPages();
  if (!cfg) return { ok: false, mensagem: "Preencha o Account ID e o API token." };
  const r = await chamar<{ name: string; subdomain: string }>(cfg, `/accounts/${cfg.accountId}/pages/projects/${cfg.projeto}`);
  if (r.corpo.success) return { ok: true, mensagem: `Conectado. As prévias vão para *.${r.corpo.result.subdomain}.` };
  if (r.status === 404) {
    const lista = await chamar<unknown[]>(cfg, `/accounts/${cfg.accountId}/pages/projects`);
    if (lista.corpo.success) return { ok: true, mensagem: `Conectado. O projeto "${cfg.projeto}" ainda não existe: é criado na primeira publicação (${cfg.projeto}.pages.dev).` };
    return { ok: false, mensagem: erroDe(lista.corpo, lista.status) };
  }
  return { ok: false, mensagem: r.status === 403 || r.status === 401 ? "O Cloudflare recusou o token: ele precisa da permissão Cloudflare Pages → Edit nesta conta." : erroDe(r.corpo, r.status) };
}

const simulacao = () => !["SUPERVISED","AUTONOMOUS"].includes(process.env.GARIMPO_MODO ?? "");
async function pacote(id:string){
  const p=await db.previa.findUniqueOrThrow({where:{id}});
  const html=await renderizarPrevia(p.slug,false);
  if(!html || html==="expirada") throw new CloudflareErro("Prévia indisponível");
  const arquivos:Arquivo[]=process.env.GARIMPO_ESTATICO_ID===id && process.env.GARIMPO_DIST_SITE
    ? await estatico(process.env.GARIMPO_DIST_SITE)
    : [{caminho:"index.html",conteudo:html,tipo:"text/html"}];
  for(const a of arquivos) if(a.tipo==="text/html"){
    a.conteudo=a.conteudo.toString().replace(/<body\b[^>]*>/i,'$&<aside>Demonstração conceitual</aside>');
  }
  return {p,arquivos,hash:revisar(arquivos)};
}
export async function aprovarPrevia(id:string){
  const {hash}=await pacote(id);
  await db.previa.update({where:{id},data:{aprovadoHash:hash}});
  if((await configPages())?.automatico) await publicarPrevia(id);
}
export async function renovarPrevia(id:string,dias:number){
  if(!Number.isInteger(dias)||dias<1||dias>365) throw Error("Prazo inválido");
  const p=await db.previa.findUniqueOrThrow({where:{id}});
  const expiraEm=new Date(Math.max(Date.now(),p.expiraEm.getTime())+dias*86400000);
  await db.$transaction([
    db.previa.update({where:{id},data:{expiraEm}}),
    db.deployPrevia.updateMany({where:{previaId:id,status:{in:["VALIDADO","SIMULADO"]}},data:{expiraEm}})
  ]);
}
export async function publicarPrevia(id:string){
  const {p,arquivos,hash}=await pacote(id);
  if(hash!==p.aprovadoHash) throw new CloudflareErro("Aprove esta versão na Central comercial.");
  const cfg=await configPages();
  const simulado=simulacao();
  if(!simulado && (!cfg || process.env.CF_ACCESS_CONFIRMADO!==cfg.projeto || !process.env.CF_ACCESS_ID || !process.env.CF_ACCESS_SECRET)) throw Error("Configure Pages e Cloudflare Access");
  const ultimo=await db.deployPrevia.findFirst({where:{previaId:id},orderBy:{versao:"desc"}});
  const versao=(ultimo?.versao??0)+1;
  const projeto=cfg?.projeto??PROJETO_PADRAO;
  const novo=await db.deployPrevia.create({data:{previaId:id,versao,projeto,simulado,status:"DEPLOYING",expiraEm:p.expiraEm}});
  const where={id:novo.id};
  try{
    const branch="p-"+blake3Hex(Buffer.from(id)).slice(0,26);
    const marcador=randomUUID();
    const index=arquivos.find(a=>a.caminho==="index.html")!;
    index.conteudo+="<!--"+marcador+"-->";
    const d=simulado?{id:marcador,url:"https://"+branch+".invalid"}:await publicar(cfg!,branch,arquivos,"Demonstração","/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n  Cache-Control: no-store\n");
    await db.deployPrevia.update({where,data:{deploymentId:d.id,publicadoEm:new Date()}});
    if(!simulado){
      const u=new URL(d.url);
      if(u.protocol!=="https:"||!u.hostname.endsWith("."+projeto+".pages.dev")) throw Error("Destino inválido");
      const options={redirect:"manual" as const,cache:"no-store" as const,signal:AbortSignal.timeout(15000)};
      const anon=await fetch(u,options);
      if(![302,401,403].includes(anon.status)) throw Error("Verifique o Access");
      const r=await fetch(u,{...options,headers:{"CF-Access-Client-Id":process.env.CF_ACCESS_ID!,"CF-Access-Client-Secret":process.env.CF_ACCESS_SECRET!}});
      if(!r.ok||!(await r.text()).includes(marcador)) throw Error("Versão indisponível");
    }
    await db.$transaction(async tx=>{
      const atualizado=await tx.deployPrevia.updateMany({where:{...where,status:"DEPLOYING",expiraEm:{gt:new Date()}},data:{status:simulado?"SIMULADO":"VALIDADO",url:d.url,validadoEm:new Date()}});
      if(!atualizado.count) throw Error("Publicação cancelada");
      if(!simulado) await tx.previa.update({where:{id,aprovadoHash:hash},data:{linkPublico:d.url,publicadaEm:new Date()}});
    });
    return {link:d.url};
  }catch(e){
    await db.deployPrevia.updateMany({where:{...where,status:"DEPLOYING"},data:{status:"FALHA"}});
    throw e;
  }
}

export async function tirarPreviaDoAr(id:string){
  const p=await db.previa.findUniqueOrThrow({where:{id},include:{deploys:true}});
  const cfg=await configPages();
  const simulado=simulacao();
  if(!simulado){
    if(!cfg) throw Error("Configure Pages");
    for(const d of p.deploys.filter(d=>!d.simulado && d.deploymentId && d.status!=="RETIRADO")){
      if(d.projeto!==cfg.projeto) throw Error("Projeto divergente");
      const r=await chamar(cfg,"/accounts/"+cfg.accountId+"/pages/projects/"+cfg.projeto+"/deployments/"+encodeURIComponent(d.deploymentId!)+"?force=true",{method:"DELETE"});
      if(!r.corpo.success && r.status!==404) throw Error("Retirada pendente");
    }
    if(p.linkPublico && !p.deploys.some(d=>d.url===p.linkPublico)) throw Error("Revise o deployment legado no Pages");
    await db.previa.update({where:{id},data:{linkPublico:null,publicadaEm:null}});
  }
  await db.deployPrevia.updateMany({where:{previaId:id,simulado},data:{status:"RETIRADO",url:null}});
}
