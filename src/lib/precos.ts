import config from "../../config/precos.json";

export const planos = ["Essencial", "Profissional", "Premium"] as const;
export const opcoes = [...planos, "Orçamento separado"] as const;
export type Plano = typeof opcoes[number];
type Valores = Record<keyof typeof config.planos.Essencial, number | null>;

function centavos(n: number | null) {
  if (typeof n !== "number" || !Number.isSafeInteger(Math.round(n * 100)) || Math.round(n * 100) / 100 !== n)
    throw Error("Preço inválido em reais");
  return Math.round(n * 100);
}

export function validar(p: Valores) {
  const precoRegular = p.precoRegular === null ? null : centavos(p.precoRegular);
  const implantacao = centavos(p.implantacao);
  const primeiraNegociacao = centavos(p.primeiraNegociacao);
  const valorMinimo = centavos(p.valorMinimo);
  const descontoMaximo = centavos(p.descontoMaximo);
  const mensalidade = centavos(p.mensalidade);
  if (implantacao < primeiraNegociacao || primeiraNegociacao < valorMinimo ||
      valorMinimo <= 0 || mensalidade <= 0 || descontoMaximo !== implantacao - valorMinimo ||
      (precoRegular !== null && precoRegular <= 0)) throw Error("Faixa comercial inconsistente");
  return { precoRegular, implantacao, primeiraNegociacao, valorMinimo, descontoMaximo, mensalidade };
}

export function valores(plano: Plano) {
  if (plano === "Orçamento separado") return null;
  const p: Valores = config.planos[plano];
  return Object.values(p).every(v => v === null) ? null : validar(p);
}

export const { fase, metaInicial } = config as { fase: string; metaInicial: number | null };
if (metaInicial !== null && (!Number.isSafeInteger(metaInicial) || metaInicial <= 0)) throw Error("Meta inválida");

// Reprodução da oferta local anterior, isolada das estimativas.
export const simulacao = {
  ...validar({ ...config.simulacaoRG, precoRegular: null }),
  intermediarias: config.simulacaoRG.intermediarias.map(centavos),
};
