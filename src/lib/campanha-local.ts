import { readFileSync, existsSync } from "node:fs";
import { coincide, sugerir, type Lead } from "./comercial";

export const pasta = "dados/comercial-campinas";
export function locais(): Lead[] {
  const caminho = pasta+"/fichas.json";
  return existsSync(caminho) ? JSON.parse(readFileSync(caminho,"utf8")) : [];
}

export function cruzar(fichas = locais()) {
  return (n: Lead) => {
    const matches = fichas.filter(f => coincide(n,f));
    return matches.length > 1 ? null : sugerir(n,matches[0]);
  };
}

export const historico = {
  cobrancas: { select: { id:true } },
  eventos: { select: { tipo:true, texto:true }, orderBy: { criadoEm:"desc" } },
} as const;
