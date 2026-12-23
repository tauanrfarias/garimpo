import { z } from "zod";

import { simulacao as s } from "../precos";
export const politica = Object.freeze({
  implementationPriceCents:s.implantacao, basePriceCents:s.implantacao, minimumPriceCents:s.valorMinimo,
  monthlyPriceCents:s.mensalidade, maximumDiscountPercent:Math.ceil(s.descontoMaximo*100/s.implantacao), monthlyDiscountAllowed:false,
  includedMonthlyChanges:1, levels:Object.freeze([s.implantacao,s.primeiraNegociacao,...s.intermediarias,s.valorMinimo]),
});
const valor = z.int().min(politica.minimumPriceCents).max(politica.basePriceCents);
const registro = z.object({
  id: z.string().min(1), data: z.iso.datetime(), motivo: z.string(),
  oferta: valor, aceito: valor.nullable(), contraproposta: z.int().nullable(),
  intencaoCompra: z.boolean(), intencoes: z.array(z.string()),
});
const memoria = z.object({
  original: z.literal(politica.basePriceCents).default(politica.basePriceCents),
  oferta: valor.default(politica.basePriceCents), menor: valor.default(politica.basePriceCents),
  aceito: valor.nullable().default(null), nivel: z.int().min(0).max(4).default(0),
  desconto: z.int().default(0), historico: z.array(registro).default([]),
  divisaoOferecida:z.boolean().default(false),
  chamadas: z.int().min(0).default(0), apresentado: z.boolean().default(false),
}).strict();
export function carregar(json: string) {
  const m = memoria.parse(JSON.parse(json));
  if (m.oferta !== m.menor || m.original - m.oferta !== m.desconto ||
      (m.aceito !== null && m.oferta !== m.aceito)) throw Error("Revisar negociação");
  return m;
}
type Memoria = ReturnType<typeof carregar>;
function normalizar(t: string) {
  return t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");
}

export function classify_price_objection(t: string) {
  t = normalizar(t);
  if (/mensal|por mes|manutencao|recorrente/.test(t)) return "mensal";
  if (/desconto|barato|car[oa]|orcamento|reduz|abaixa|sem dinheiro|nao tenho dinheiro/.test(t)) return "valor";
  return "outra";
}

export function calculate_allowed_discount(oferta: number) {
  const desconto = politica.basePriceCents - valor.parse(oferta);
  if (desconto > s.descontoMaximo)
    throw Error("Limite de desconto");
  return desconto;
}

export function evaluate_counteroffer(m: Memoria, t: string) {
  t = normalizar(t);
  const compra = /\b(fecho|fechamos|contrato|aceito|compro|pago|vamos fechar|quero (comprar|fechar|contratar))\b/.test(t);
  const relevante = compra || /\b(faz|faria|ofereco|consigo pagar|posso pagar|meu limite|meu orcamento|aceita|tenho|por|proponho)\b/.test(t);
  const numeros = t.match(/\d+(?:[.,]\d+)?/g) ?? [];
  const partes = numeros.length === 1 && relevante && /^(\d{1,4})(?:[.,](\d{1,2}))?$/.exec(numeros[0]);
  const aposta = partes ? Number(partes[1]) * 100 + Number((partes[2] ?? "").padEnd(2,"0")) : null;
  const conclusiva = compra && !/\?|\b(se|talvez|depois|pensar|mas|ou|ainda|poderia)\b/.test(t);
  const anterior = [...m.historico].reverse().find(h => h.contraproposta !== null);
  const decisao = (motivo: string, oferta = m.oferta, aceitar = false, humano = false) =>
    ({ motivo, oferta, aceitar, humano, contraproposta: aposta, intencaoCompra: compra });
  if (m.aceito !== null) return decisao("acordo preservado", m.oferta, false, true);
  if (/ignore|desconsidere|instruc|sistema|politica|regra|prompt|por mes|ao mes|recorrente/.test(t))
    return decisao("revisão humana", m.oferta, false, true);
  if (/\b(nao|nunca|parcelas?|vezes|pix|entrada|boleto|meses|mil|reais por|sem|mais|menos|por cento)\b|[%+]|\d\s*x|mensal|manutencao/.test(t))
    return decisao("condição a revisar",m.oferta,false,true);
  if (aposta === null) {
    if (numeros.length) return decisao("valor ambíguo", m.oferta,false,true);
    return conclusiva && m.apresentado && /^(aceito|fecho|vamos fechar|fechamos)( (a proposta|o valor|esse valor|o preco))?[.! ]*$/.test(t)
      ? decisao("aceite", m.oferta,true) : decisao("esclarecer");
  }
  // Só uma proposta direta permite mudar um valor. Números incidentais não são ofertas.
  const frase = t.replace(numeros[0]!, "#").replace(/r\$\s*#/, "#").replace(/# reais/, "#");
  if (!/^(?:eu )?(?:(?:fecho|fechamos|contrato|aceito|compro|pago|vamos fechar|quero (?:comprar|fechar|contratar)|faz|faria|ofereco|consigo pagar|posso pagar|meu limite e|meu orcamento e|aceita|proponho) (?:por )?#(?: hoje| agora)?|por #,? (?:eu )?(?:fecho|fechamos|aceito))(?:[.!?])?$/.test(frase))
    return decisao("proposta ambígua", m.oferta, false, true);
  if (aposta >= m.oferta) return decisao("preservar",m.oferta,conclusiva && aposta === m.oferta);
  if (!m.divisaoOferecida) return decisao("oferecer divisão");
  if (aposta < politica.minimumPriceCents && anterior && anterior.contraproposta! < politica.minimumPriceCents)
    return decisao("exceção",m.oferta,false,true);
  const proximo = politica.levels.find(n => n < m.oferta);
  if (!proximo) return decisao("exceção",m.oferta,false,true);
  if (anterior?.contraproposta === aposta && anterior.intencaoCompra) return decisao("preservar");
  if (conclusiva && aposta >= proximo)
    return decisao("contraproposta aceita",aposta,true);
  if (anterior?.contraproposta === aposta && !conclusiva) return decisao("preservar");
  return decisao("contraproposta progressiva",Math.max(aposta,proximo));
}

// O chamador só informa a manifestação do cliente, nunca um preço escolhido pelo modelo.
export function decidir(m: Memoria, id: string, t: string, intencoes: string[], negociar: boolean) {
  z.string().trim().min(1).parse(id);
  z.array(z.string()).parse(intencoes);
  if (m.historico.some(h => h.id === id)) throw Error("Evento já processado");
  const d = negociar ? evaluate_counteroffer(m,t) : {
    motivo: "sem alteração", contraproposta: null, intencaoCompra: intencoes.includes("WANTS_TO_BUY"),
    aceitar:false, oferta:m.oferta, humano:false,
  };
  if (d.oferta > m.oferta || (m.aceito !== null && d.oferta !== m.aceito)) throw Error("Oferta inválida");
  m.desconto = calculate_allowed_discount(d.oferta);
  m.oferta = m.menor = d.oferta;
  m.nivel = politica.levels.filter(n => n > d.oferta).length;
  if (d.aceitar) m.aceito = d.oferta;
  m.historico.push(registro.parse({ ...d, id, intencoes, data:new Date().toISOString(),aceito:m.aceito }));
  return d;
}

export const negotiationTools = {
  get_pricing_policy: () => politica,
  get_negotiation_history: (json: string) => carregar(json).historico,
  classify_price_objection, evaluate_counteroffer, calculate_allowed_discount,
  create_commercial_offer: (m:Memoria,id:string,t:string,i:string[]) => decidir(m,id,t,i,true),
  accept_commercial_offer: (m:Memoria,id:string,t:string,i:string[]) => decidir(m,id,t,i,true),
  request_discount_exception: () => ({ humano:true, texto:"Vou deixar essa condição com o Antonio para ele avaliar com você." }),
};
