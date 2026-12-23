import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as controles from "../src/lib/ia/controle";

test("limites diários independentes e política de modelos", () => {
  const c = new controles.Controle();
  const dados = { agente: "a", tarefa: "t", lead: "l", landing: "p", campanha: "c" };
  const data = new Date("2026-01-01");
  const env = { IA_MAX_SAIDA: "72", IA_CHAMADAS_LEAD: "1", IA_CHAMADAS_DIA: "2" };
  assert.equal(c.reservar(dados, 900, env, data), 72);
  assert.throws(() => c.reservar(dados, 900, env, data), /LEAD/);
  c.reservar({ ...dados, lead: "2" }, 900, env, data);
  assert.throws(() => c.reservar(dados, 900, env, data), /DIA/);
  c.reservar(dados, 900, env, new Date("2026-01-02"));
  for (const escopo of ["AGENTE", "LANDING", "CAMPANHA"]) {
    assert.throws(() => c.reservar(dados, 900, { ["IA_CHAMADAS_" + escopo]: "0" }), new RegExp(escopo));
  }
  assert.equal(controles.tentativas({ IA_RETENTATIVAS: "0" }), 1);
  assert.equal(controles.tentativas({ IA_RETENTATIVAS: "10" }), 3);
  assert.equal(controles.modeloEscolhido("x", "base", "sugestao", { IA_MODELO_ECONOMICO_X: "mini" }), "mini");
  c.guardar("r", "ok", 0);
  assert.equal(c.obter("r", 30000), undefined);
});

test("benchmark de rascunhos com provedor, teto e gastos simulados", async () => {
  const codigo = ts.transpileModule(readFileSync("src/lib/ia/modelo.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const logs: Record<string, unknown>[] = [];
  let chamadas = 0, gastos = 0;
  const custos = {
    conferirTeto: async () => {}, lerPrecos: async () => ({}), precoDoModelo: () => null,
    registrarGasto: async () => { gastos++; },
  };
  const modulos: Record<string, unknown> = {
    "server-only": {}, "./controle": controles, "@/lib/custos": custos, "@/lib/config": {},
  };
  const api = {} as typeof import("../src/lib/ia/modelo");
  const mock = async () => {
    chamadas++;
    return Response.json({ choices: [{ message: { content: "ok" } }] });
  };
  new Function("exports", "require", "fetch", "console", "process", codigo)(
    api, (id: string) => modulos[id], mock,
    { info: (_: string, valor: string) => logs.push(JSON.parse(valor)) }, { env: {} },
  );
  const dados = ["A","A","B","B","C","D","E","F","G","H"];
  const rodar = async (tarefa: string) => {



  for (const item of dados) {
    const r = await api.chamarCom({ provedor: "openai", valores: { modelo: "m", chave: "privada" },
      sistema: "Rascunho", mensagens: [{ papel: "usuario", texto: item }] },
      { agente: "conversa", tarefa, lead: "1" });
    assert.equal(r.texto, "ok");
  }
  };
  await rodar("resposta");
  assert.equal(chamadas, 10);
  const baseline = chamadas;
  gastos = 0;
  logs.length = 0;
  await rodar("sugestao");
  console.log({ baseline, depois: chamadas - baseline });
  assert.equal(chamadas - baseline, 8);
  assert.equal(gastos, 8);
  assert.equal(logs.filter(l => l.cache === "hit").length, 2);
  assert.equal(logs[0].tokensEntrada, null);
  assert.equal(logs[0].realUsd, null);
  assert.ok(!JSON.stringify(logs).includes("privada"));
});
