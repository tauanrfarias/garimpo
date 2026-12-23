const destinos = {
  DISCOVERED: ["QUALIFIED"],
  QUALIFIED: ["RESEARCHED"],
  RESEARCHED: ["DEMO_GENERATING"],
  DEMO_GENERATING: ["DEMO_REVIEW"],
  DEMO_REVIEW: ["DEMO_GENERATING", "DEMO_READY"],
  DEMO_READY: ["DEPLOYING", "DEMO_REVIEW"],
  DEPLOYING: ["DEPLOYED", "DEMO_READY"],
  DEPLOYED: ["AWAITING_OPT_IN", "CONTACT_READY", "DEMO_REVIEW"],
  AWAITING_OPT_IN: ["CONTACT_READY", "RESPONDED"],
  CONTACT_READY: ["CONTACTED", "RESPONDED", "AWAITING_OPT_IN"],
  CONTACTED: ["RESPONDED", "FOLLOW_UP"],
  RESPONDED: ["PREVIEW_SENT", "INTERESTED", "NEGOTIATING", "FOLLOW_UP", "PROPOSAL_ACCEPTED"],
  PREVIEW_SENT: ["RESPONDED", "INTERESTED", "NEGOTIATING", "FOLLOW_UP", "PROPOSAL_ACCEPTED"],
  INTERESTED: ["RESPONDED", "PREVIEW_SENT", "NEGOTIATING", "FOLLOW_UP", "PROPOSAL_ACCEPTED"],
  NEGOTIATING: ["RESPONDED", "PREVIEW_SENT", "FOLLOW_UP", "PROPOSAL_ACCEPTED"],
  FOLLOW_UP: ["RESPONDED", "INTERESTED", "NEGOTIATING"],
  HUMAN_SUPPORT: ["RESPONDED", "NEGOTIATING", "PROPOSAL_ACCEPTED"],
  PROPOSAL_ACCEPTED: ["PAYMENT_PENDING"],
  PAYMENT_PENDING: ["WON"],
  WON: [], LOST: [], DO_NOT_CONTACT: [],
} as const;
export type Etapa = keyof typeof destinos;
export const etapas = Object.keys(destinos) as Etapa[];

export function transicao(de: Etapa, para: Etapa, motivo: string, agora: Date, pagamentoConfirmado = false) {
  const livre = para === "DO_NOT_CONTACT" ||
    (de !== "WON" && de !== "LOST" && (para === "HUMAN_SUPPORT" || para === "LOST"));
  if (!etapas.includes(de) || de === para || de === "DO_NOT_CONTACT" ||
      (!livre && !(destinos[de] as readonly string[]).includes(para)) ||
      (para === "WON" && pagamentoConfirmado !== true) || !motivo.trim())
    throw Error("Transição comercial inválida");
  return { de, para, motivo: motivo.trim(), em: agora.toISOString() };
}

const hora = 3600000;
const relogio = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Sao_Paulo", weekday: "short", hour: "numeric", hourCycle: "h23",
});
export function horarioComercial(data: Date, inicio = 9, fim = 18) {
  const partes = relogio.formatToParts(data);
  const dia = partes.find(p => p.type === "weekday")?.value;
  const h = Number(partes.find(p => p.type === "hour")?.value);
  return dia !== "Sat" && dia !== "Sun" && inicio <= h && h < fim;
}

export type ContextoEnvio = {
  agora: Date; ultimaEntrada: Date | null; etapa: Etapa;
  modo: "SIMULATION" | "SUPERVISED" | "AUTONOMOUS";
  autorizado: boolean; bloqueado: boolean; humano: boolean; pausado: boolean;
  duplicado: boolean; limiteDisponivel: boolean; proativo: boolean;
  templateAprovado: boolean; aprovadoPorAntonio: boolean;
  inicio?: number; fim?: number;
};

// Apenas para transporte real. Simulação deve usar o adaptador local.
export function politicaEnvio(c: ContextoEnvio): string | null {
  if (c.pausado !== false) return "PAUSA";
  if (c.modo !== "AUTONOMOUS" && c.modo !== "SUPERVISED") return "SIMULATION";
  if (c.modo === "SUPERVISED" && c.aprovadoPorAntonio !== true) return "APROVACAO";
  if (c.bloqueado !== false || c.autorizado !== true) return "CONSENTIMENTO";
  if (c.humano !== false) return "HUMANO";
  if (!["CONTACT_READY","CONTACTED","RESPONDED","INTERESTED","NEGOTIATING","PREVIEW_SENT","FOLLOW_UP"].includes(c.etapa)) return "ETAPA";
  if (c.duplicado !== false || c.limiteDisponivel !== true) return "LIMITE_OU_DUPLICIDADE";
  const tempo = c.ultimaEntrada ? +c.agora - +c.ultimaEntrada : Infinity;
  if (c.proativo !== false || !(tempo >= 0 && tempo < 24 * hora)) {
    if (c.templateAprovado !== true) return "TEMPLATE";
    if (!horarioComercial(c.agora, c.inicio, c.fim)) return "HORARIO";
  }
  return null;
}

const prazos = { apresentacao: 48, previa: 24, interesse: 24, preco: 48, retorno: 0 };
export type TipoFollowUp = keyof typeof prazos;
export function proximoFollowUp(tipo: TipoFollowUp, agora: Date, tentativas: number,
  config: Partial<Record<TipoFollowUp | "maximo" | "inicio" | "fim", number>> = {}, acordado?: Date) {
  const maximo = config.maximo ?? 2;
  if (!Number.isInteger(tentativas) || tentativas < 0 || !(tentativas < maximo)) return null;
  const data = tipo === "retorno" ? acordado && new Date(acordado) :
    new Date(+agora + hora * (config[tipo] ?? prazos[tipo]));
  if (!data || !(+data > +agora)) return null;
  for (let i = 0; i < 168; i++) {
    if (horarioComercial(data, config.inicio, config.fim)) return data;
    if (tipo === "retorno") return null; // renegociar em vez de mudar o combinado
    data.setUTCMinutes(60, 0, 0);
  }
  return null;
}

export function cancelarFollowUp(etapa: Etapa, criado: Date, entrada: Date | null, bloqueado: boolean) {
  return bloqueado || !["CONTACTED","RESPONDED","PREVIEW_SENT","INTERESTED","NEGOTIATING","FOLLOW_UP"].includes(etapa)
    || (entrada !== null && entrada >= criado);
}
