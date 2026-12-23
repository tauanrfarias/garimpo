import { createHash } from "node:crypto";

export type Contexto = {
  agente: string;
  tarefa: string;
  lead?: string | null;
  landing?: string;
  campanha?: string;
  tentativa?: number;
};
type Ambiente = Record<string, string | undefined>;

function limite(env: Ambiente, nome: string, padrao: number) {
  const valor = env[nome];
  if (valor == null) return padrao;
  if (!/^\d+$/.test(valor) || !Number.isSafeInteger(Number(valor))) throw new Error("Limite inválido em " + nome);
  return Number(valor);
}

export function tentativas(env: Ambiente = process.env) {
  return 1 + Math.min(2, limite(env, "IA_RETENTATIVAS", 2));
}

export function modeloEscolhido(provedor: string, modelo: string, tarefa: string, env: Ambiente = process.env) {
  const nivel = tarefa === "sugestao" ? "ECONOMICO" : tarefa === "ia_escreve" ? "AVANCADO" : "EQUILIBRADO";
  return env["IA_MODELO_" + nivel + "_" + provedor.toUpperCase()]?.trim() || modelo;
}

export function chaveContexto(dados: unknown) {
  return createHash("sha256").update(JSON.stringify(["conversa-v2", dados])).digest("hex");
}

export class Controle<T> {
  private dia = "";
  private contagem = new Map<string, number>();
  private cache = new Map<string, { ate: number; valor: T }>();

  obter(chave: string, agora = Date.now()) {
    const item = this.cache.get(chave);
    if (item && agora < item.ate) return item.valor;
    this.cache.delete(chave);
  }

  guardar(chave: string, valor: T, agora = Date.now()) {
    if (this.cache.size >= 64) this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(chave, { ate: agora + 30_000, valor });
  }

  reservar(c: Contexto, saida: number, env: Ambiente = process.env, data = new Date()) {
    const dia = data.toISOString().slice(0, 10);
    if (dia !== this.dia) {
      this.dia = dia;
      this.contagem.clear();
    }
    const max = Math.min(saida, limite(env, "IA_MAX_SAIDA", saida));
    if (!Number.isSafeInteger(max) || max <= 0) throw new Error("Saída de IA bloqueada.");
    const chaves: string[] = [];
    for (const [grupo, id] of Object.entries({ DIA: dia, AGENTE: c.agente, LEAD: c.lead, LANDING: c.landing, CAMPANHA: c.campanha })) {
      if (!id) continue;
      const chave = grupo + ":" + id;
      const teto = limite(env, "IA_CHAMADAS_" + grupo, Infinity);
      if ((this.contagem.get(chave) ?? 0) >= teto) throw new Error("Limite de chamadas atingido para " + grupo);
      if (teto !== Infinity) chaves.push(chave);
    }
    for (const chave of chaves) this.contagem.set(chave, (this.contagem.get(chave) ?? 0) + 1);
    return max;
  }
}
