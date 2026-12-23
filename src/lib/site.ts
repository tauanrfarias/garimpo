export type ClassificacaoSite =
  | { tipo: "nenhum"; url: null; rotulo: "Sem página detectada"; exibicao: null }
  | { tipo: "social"; url: string; rotulo: string; exibicao: string }
  | { tipo: "proprio" | "hospedada" | "diretorio" | "whatsapp"; url: string; rotulo: string; exibicao: string };

const REDES: Array<{ teste: RegExp; nome: string }> = [
  { teste: /(^|\.)instagram\.com$/i, nome: "Instagram" },
  { teste: /(^|\.)(wa\.me|whatsapp\.com)$/i, nome: "WhatsApp" },
  { teste: /(^|\.)(facebook\.com|fb\.com|fb\.me|m\.facebook\.com)$/i, nome: "Facebook" },
  { teste: /(^|\.)linktr\.ee$/i, nome: "Linktree" },
  { teste: /(^|\.)(bio\.link|beacons\.ai|carrd\.co|taplink\.cc|linkr\.bio|campsite\.bio|lnk\.bio|msha\.ke|allmylinks\.com|linksinsta\.me|linkbio\.co|linkme\.bio|instabio\.cc)$/i, nome: "link na bio" },
  { teste: /(^|\.)(bit\.ly|tinyurl\.com|cutt\.ly|shorturl\.at|goo\.gl|t\.co)$/i, nome: "link curto" },
  { teste: /(^|\.)tiktok\.com$/i, nome: "TikTok" },
  { teste: /(^|\.)(youtube\.com|youtu\.be)$/i, nome: "YouTube" },
  { teste: /(^|\.)(ifood\.com\.br|anota\.ai|cardapio\.ai|goomer\.app|menudino\.com|ola\.click|pedir\.to)$/i, nome: "cardápio" },
  { teste: /(^|\.)(booksy\.com|trinks\.com|fresha\.com|avec\.app|agenda\.app|calendly\.com|bestbarbers\.app|appbarber\.com\.br|greenbarber\.com\.br|simplesagenda\.com\.br)$/i, nome: "agenda" },
  { teste: /(^|\.)(canva\.site|sites\.google\.com|business\.site|wixsite\.com|wordpress\.com|blogspot\.com)$/i, nome: "página grátis" },
];

export function normalizarUrl(bruto: string | null | undefined): URL | null {
  const limpo = (bruto ?? "").trim();
  if (!limpo || /[\s\\]/.test(limpo) || limpo.length>2048) return null;
  const candidato = /^https?:\/\//i.test(limpo) ? limpo : /^[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(limpo) ? `https://${limpo}` : null;
  if (!candidato) return null;
  try {
    const u = new URL(candidato);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.username || u.password || !u.hostname.includes(".") || u.hostname.split(".").some(p=>!p || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(p))) return null;
    return u;
  } catch {
    return null;
  }
}

export function classificarSite(site: string | null | undefined): ClassificacaoSite {
  const u = normalizarUrl(site);
  if (!u) return { tipo: "nenhum", url: null, rotulo: "Sem página detectada", exibicao: null };

  const host = u.hostname.replace(/^www\./i, "");
  const caminho = u.pathname.replace(/\/+$/, "");
  const exibicao = caminho && caminho !== "/" ? `${host}${caminho}`.slice(0, 38) : host;

  const rede = REDES.find((r) => r.teste.test(host));
  if(rede?.nome==="página grátis" || /(^|\.)(my\.canva\.site|pages\.dev|vercel\.app|netlify\.app|webflow\.io|github\.io|carrd\.co)$/.test(host))
    return {tipo:"hospedada",url:u.href,rotulo:"Página hospedada",exibicao};
  if(rede?.nome==="WhatsApp") return {tipo:"whatsapp",url:u.href,rotulo:"WhatsApp",exibicao};
  if(/(^|\.)(santoguia\.com\.br|guiamais\.com\.br|telelistas\.net|tripadvisor\.com\.br|google\.com(\.br)?|econodata\.com\.br|solutudo\.com\.br)$/.test(host) || ["agenda","cardápio","link curto"].includes(rede?.nome??""))
    return {tipo:"diretorio",url:u.href,rotulo:"Diretório ou intermediário",exibicao};
  if (rede) {
    return { tipo: "social", url: u.href, rotulo: `só ${rede.nome}`, exibicao };
  }
  return { tipo: "proprio", url: u.href, rotulo: host, exibicao };
}

export function temSiteProprio(site: string | null | undefined): boolean {
  return ["proprio","hospedada"].includes(classificarSite(site).tipo);
}

export const estados = {
  pendente:"Pendente", ausente:"Sem site identificado", confirmado:"Site confirmado",
  hospedada:"Página hospedada", reformular:"Avaliar reformulação"
};
export type Revisao = {
  estado:keyof typeof estados; original:string|null; url:string|null;
  fonte:string; justificativa:string; data:string;
};
export const chaveRevisao=(id:string)=>"revisao-site:"+id;
export const dominio=(url?:string|null)=>normalizarUrl(url)?.hostname.replace(/^www\./,"");
export function melhorSite(a?:string|null,b?:string|null) {
  const peso={proprio:3,hospedada:2,social:1,whatsapp:1,diretorio:1,nenhum:0};
  const x=classificarSite(a), y=classificarSite(b);
  return peso[y.tipo]>peso[x.tipo]?y.url:x.url;
}

export function aplicarRevisao(site:string|null,revisao?:Revisao) {
  if(!revisao) return {site:melhorSite(site),revisao};
  const novo=temSiteProprio(site) && dominio(site)!==dominio(revisao.original) && dominio(site)!==dominio(revisao.url);
  if(novo) return {site,revisao:{...revisao,estado:"pendente" as const}};
  return {site:revisao.estado==="pendente"?site:revisao.url||site,revisao};
}

export function validarRevisao(r:Revisao,atual?:Revisao) {
  if(!Object.hasOwn(estados,r.estado) || !["manual","instagram","google","serper","maps"].includes(r.fonte) || !r.justificativa.trim())
    throw Error("Informe estado, fonte e justificativa.");
  const tipo=classificarSite(r.url).tipo;
  if(r.estado==="ausente" && (temSiteProprio(r.original)||temSiteProprio(atual?.url))) throw Error("Há uma página cadastrada.");
  if((["ausente","pendente"].includes(r.estado) && r.url) || (r.estado==="confirmado" && tipo!=="proprio") ||
     (r.estado==="hospedada" && tipo!=="hospedada") || (r.estado==="reformular" && !temSiteProprio(r.url)))
    throw Error("URL incompatível com a revisão.");
}
