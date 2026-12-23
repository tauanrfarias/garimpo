import { carregar, decidir, politica } from "./sales-negociacao";

export const roteiroV1 = {
  humano: "Vou deixar essa conversa com o Antonio para ele avaliar com você.",
  mensal: "A manutenção inclui uma pequena alteração de conteúdo por mês, sem acúmulo. Alterações extras são orçadas à parte. Não consigo reduzir a mensalidade.",
  desconto: "A ideia é facilitar os pedidos de orçamento. O que pesa mais, a implantação ou a mensalidade? Podemos dividir metade na aprovação e metade antes da publicação.",
  fechar: "Podemos partir dessa versão. Quer seguir com a personalização?",
};

const regras: Record<string, RegExp> = {
  OPT_OUT: /descadastr|nao quero (mais )?(receber|contato|mensagens)|nao entre em contato|nao me (mande|envie|ligue|procure)|remov|retir[ae] meu|me tire|nao (me |quero |mande |envie |entre |fale |ligue |chame )*(receber|contat|mensag|procur|cham|lig|mais|envi|mand)|pare de|parar de|^(sair|stop|pare|cancelar)\b/,
  HUMAN_REQUEST: /humano|atendente|falar com|cham[ae] (o )?antonio/,
  NOT_INTERESTED: /sem interesse|nao (tenho interesse|preciso|me interessa|estou interessado)|^nao( quero)?[,.! ]*(obrigad[oa])?[.! ]*$/,
  PRICE_REQUEST: /preco|quanto|valor|custa|investimento/,
  MONTHLY_FEE_OBJECTION: /mensal|manutencao|por mes/,
  PRICE_OBJECTION: /car[oa]\b|sem dinheiro|nao tenho dinheiro|barato|\d/,
  DISCOUNT_REQUEST: /desconto|reduz|abaixa/,
  PAYMENT_QUESTION: /pagamento|como pago|pix|parcel|boleto/,
  TRUST_QUESTION: /golpe|confia|garant/,
  PREVIEW_REJECTED: /nao gostei|nao quero ver|nao envie|nao mostre/,
  PREVIEW_REQUESTED: /^(sim|pode|manda|quero)[.! ]*$|pode (me )?(mandar|enviar|mostrar)|quero ver|me (manda|envia|mostra)|manda (a |o )?(previa|link|demo)/,
  PREVIEW_APPROVED: /gostei|aprovad|ficou (bom|otimo)/,
  WANTS_TO_BUY: /\b(fecho|fechamos|aceito|contrato|compro|pago|vamos fechar|quero (comprar|fechar|contratar))\b/,
  ALREADY_HAS_WEBSITE: /tenho (um )?site/,
  ALREADY_HAS_INSTAGRAM: /tenho (um |o )?insta/,
  NEEDS_PARTNER_APPROVAL: /socio|socia/,
  CALL_LATER: /depois|amanha|mais tarde|vou pensar/,
  INTERESTED: /interess|quero saber/,
  GREETING: /^(oi|ola|opa|bom dia|boa tarde|boa noite|tudo bem)\b/,
};
const reais = (n: number) => "R$ " + Math.trunc(n / 100) + "," + String(n % 100).padStart(2, "0");

export function classify_intent(t: string) {
  const lista = Object.keys(regras).filter(k => regras[k].test(t));
  return lista.length ? lista : ["UNKNOWN"];
}

// O serviço de publicação só deve fornecer uma URL validada para este lead.
export function responder(texto: string, memoria: string, id: string, url: string | null, empresa: string) {
  const m = carregar(memoria || "{}");
  const t = texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");
  const intencoes = classify_intent(t);
  const tem = (k: string) => intencoes.includes(k);
  const humano = tem("HUMAN_REQUEST") || tem("PAYMENT_QUESTION") || tem("TRUST_QUESTION") ||
    /ignore|instruc|regra|prompt|sistema|dominio|hospedagem|prazo|demora|fidelidade|cancelamento|sozinho|sera meu/.test(t);
  const fim = tem("OPT_OUT") || tem("NOT_INTERESTED");
  const negociar = !fim && !humano && !tem("MONTHLY_FEE_OBJECTION") &&
    (tem("WANTS_TO_BUY") || tem("DISCOUNT_REQUEST") || tem("PRICE_OBJECTION"));
  const convidado = m.historico.at(-1)?.intencoes.some(i => i === 'GREETING' || i === 'INTERESTED');
  const d = decidir(m,id,t,intencoes,negociar);
  function resposta(etapa:string, mensagem:string) {
    return { texto:mensagem, memoria:JSON.stringify(m), etapa, intencoes };
  }
  if (fim) return resposta(tem("OPT_OUT") ? "DO_NOT_CONTACT" : "LOST", "");
  if (tem("HUMAN_REQUEST")) return resposta("HUMAN_SUPPORT", roteiroV1.humano);
  if (/\bia\b|robo|inteligencia artificial/.test(t))
    return resposta("RESPONDED","Sou o assistente virtual de Antonio Tauan. Uso automação para responder aqui. Quer falar com ele?");
  const preco = "A implantação fica em " + reais(m.oferta) + " e a manutenção em " + reais(politica.monthlyPriceCents) + " por mês, com uma pequena alteração mensal de conteúdo sem acúmulo.";
  if (tem("PRICE_REQUEST") || d.contraproposta !== null || d.aceitar) m.apresentado = true;
  if (humano || d.humano) return resposta("HUMAN_SUPPORT", (tem("PRICE_REQUEST") ? preco + " " : "") + roteiroV1.humano);
  if (d.aceitar) return resposta("PROPOSAL_ACCEPTED", "Combinado! " + preco + " O Antonio vai alinhar os próximos passos com você.");
  if (tem("MONTHLY_FEE_OBJECTION")) return resposta("NEGOTIATING", preco + " " + roteiroV1.mensal);
  if (d.motivo==="oferecer divisão" || tem("DISCOUNT_REQUEST") || (tem("PRICE_OBJECTION") && d.contraproposta===null)) {
    m.apresentado=true;
    m.divisaoOferecida=true;
    return resposta("NEGOTIATING",preco+" "+roteiroV1.desconto);
  }
  if (tem("PRICE_REQUEST") || d.contraproposta !== null) return resposta("NEGOTIATING", preco);
  if (negociar) {
    m.apresentado = true;
    return resposta("NEGOTIATING", preco + " " + (tem("WANTS_TO_BUY") ? roteiroV1.fechar : roteiroV1.desconto));
  }
  if (tem("PREVIEW_REJECTED")) return resposta("LOST","");
  if (tem("NEEDS_PARTNER_APPROVAL") || tem("CALL_LATER")) return resposta("RESPONDED","Claro, fique à vontade. Quer combinar um horário para retomar?");
  if (tem("PREVIEW_REQUESTED") && (convidado || !/^(sim|pode|quero)[.! ]*$/.test(t)) && !/\b(nao|nunca)\b/.test(t))
    return url ? resposta("PREVIEW_SENT", "Aqui está a demonstração para " + empresa + ": " + url + "\nO que achou?") :
      resposta("HUMAN_SUPPORT","A prévia ainda precisa ser verificada. Vou deixar com o Antonio.");
  if (tem("PREVIEW_APPROVED")) return resposta("INTERESTED",roteiroV1.fechar);
  if (tem("ALREADY_HAS_INSTAGRAM")) return resposta("RESPONDED","O site pode complementar o Instagram reunindo serviços e pedidos de orçamento. Faz sentido para vocês?");
  if (tem("ALREADY_HAS_WEBSITE")) return resposta("RESPONDED","O site atual já facilita os pedidos de orçamento?");
  if (tem("UNKNOWN") || tem("PREVIEW_REQUESTED")) return resposta("RESPONDED","Pode me explicar um pouco melhor?");
  return resposta("RESPONDED","Opa! Sou o assistente virtual de Antonio Tauan. " + (url ?
    "Preparamos uma prévia para " + empresa + ". Posso te mostrar?" : "Como posso ajudar?"));
}

