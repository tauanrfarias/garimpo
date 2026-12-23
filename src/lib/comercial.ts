import { variantes } from "./telefone";
import { opcoes, valores, type Plano } from "./precos";

export type Lead = {
  nome: string; cidade?: string | null; categoria?: string | null; observacoes?: string | null;
  telefone?: string | null; whatsapp?: string | null; alternativos?: string[];
  etapa?: string; valorFechado?: number | null; contatadoEm?: unknown;
  cobrancas?: unknown[]; eventos?: { tipo: string; texto: string }[];
  statusComercial?: string; plano?: Plano; motivo?: string; termos?: unknown;
};
export const normalizar = (s = "") => s.normalize("NFD").replace(/\p{M}/gu,"")
  .toLowerCase().replace(/[^a-z0-9]+/g," ").trim();

function numeros(l: Lead) {
  return [l.telefone, l.whatsapp, ...(l.alternativos ?? [])].flatMap(t =>
    (t ?? "").split(/[,;/|\n]|\s+ou\s+/i).flatMap(v => variantes(v)));
}

export function coincide(a: Lead, b: Lead) {
  const cidade = (l: Lead) => normalizar(l.cidade ?? "").replace(/^campinas sp$/, "campinas");
  if (cidade(a) && cidade(b) && cidade(a) !== cidade(b)) return false;
  return numeros(a).some(t => numeros(b).includes(t)) ||
    !!(cidade(a) && cidade(a) === cidade(b) && normalizar(a.nome) && normalizar(a.nome) === normalizar(b.nome));
}

export function protegido(l: Lead) {
  const compromisso = (s: string) => /\b(proposta|negociacao|contrato|contratado|contatado|valor fechado|pagamento|cobranca)\b/.test(normalizar(s).replace(/\bsem proposta\b/g,""));
  return !!(l.contatadoEm || l.valorFechado != null || l.cobrancas?.length || l.termos ||
    (l.statusComercial && l.statusComercial !== "sem_proposta") ||
    (l.etapa && !["ENCONTRADO","PREVIA_PRONTA"].includes(l.etapa)) ||
    compromisso(l.observacoes ?? "") || l.eventos?.some(e =>
      /MENSAGEM|RESPOSTA|CONTATO|COBRANCA|PAGAMENTO|PROPOSTA|NEGOCIACAO|CONTRATO/.test(e.tipo) ||
      (e.tipo==="NOTA" && compromisso(e.texto)) || (e.tipo === "ETAPA_MUDOU" && /contatado|respondeu|fechado|descartado/i.test(e.texto))));
}

export function sugerir(n: Lead, ficha?: Lead) {
  if (protegido(n) || (ficha && protegido(ficha))) return null;
  function classificar(texto: string): [Plano,string] | undefined {
    const t = normalizar(texto);
    if (/e ?commerce|loja virtual|\bsistemas?\b|integrac\w* avanc/.test(t))
      return ["Orçamento separado","Escopo técnico exige orçamento próprio"];
    if (/varias paginas|multiplas paginas|[2-9] paginas|mais de uma pagina|multipagina|unidades|catalogo extenso|grande porte|filiais/.test(t))
      return ["Premium","Porte ou estrutura ampla exige validação humana"];
    if (/pagina simples|apenas contato|site simples|somente contato/.test(t))
      return ["Essencial","Página simples com foco em contato"];
    if (/portfolio|alto valor|maior valor|ticket alto|energia solar|arquitet|planejados|implante|alto padrao/.test(t))
      return ["Profissional","Portfólio ou serviço de maior valor"];
  }
  const [plano,motivo] = (n===ficha ? undefined : classificar(n.observacoes ?? "")) ??
    (ficha?.plano && opcoes.includes(ficha.plano) && ficha.motivo ? [ficha.plano,ficha.motivo] as const : undefined) ??
    classificar([ficha?.observacoes,n.nome,n.categoria].join(" ")) ??
    ["Essencial" as const,"Confirmar se uma página com contato atende ao escopo"];
  return { plano, motivo: n.nome+" · "+motivo+(ficha?.observacoes?.includes("Escopo a validar. ")?". "+ficha.observacoes.split("Escopo a validar. ")[1]:""), valores: valores(plano), validarComHumano: plano === "Premium" };
}

export type Estimativa = NonNullable<ReturnType<typeof sugerir>>;
export function projetar(itens: Estimativa[]) {
  const comPreco = itens.flatMap(i => i.plano!=="Orçamento separado" && i.valores ? [i.valores] : []);
  const soma = (campo: "implantacao"|"valorMinimo"|"mensalidade") => comPreco.reduce((s,p) => s+p[campo],0);
  const mensal = soma("mensalidade"), implantacao = soma("implantacao");
  const media = (n:number) => comPreco.length ? Math.round(n/comPreco.length) : null;
  return {
    quantidades: Object.fromEntries(opcoes.map(p => [p,itens.filter(i => i.plano === p).length])),
    precificados: comPreco.length, implantacao, minima: soma("valorMinimo"), mensal, anual: mensal*12,
    potencial: implantacao+mensal*12, mediaImplantacao: media(implantacao), mediaMensal: media(mensal)
  };
}

export function resultados(negocios:Lead[],pagamentos:number,meta:number|null) {
  const fechados=negocios.filter(n=>n.etapa==="FECHADO");
  const contratos=fechados.flatMap(n=>n.valorFechado==null?[]:[n.valorFechado]);
  return {clientes:fechados.length,informados:contratos.length,
    valorFechado:contratos.length?contratos.reduce((s,v)=>s+v,0):null,
    pagamentos,revisar:meta!==null && fechados.length>=meta};
}

export function filtrar(n:Lead,e:Estimativa,f:{nome?:string;segmento?:string;plano?:string}){
  return (!f.plano || f.plano===e.plano) && normalizar(n.nome).includes(normalizar(f.nome)) &&
    normalizar(n.categoria??"").includes(normalizar(f.segmento));
}
