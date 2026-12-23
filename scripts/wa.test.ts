import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { autenticado, atualizar } from "../src/lib/whatsapp/eventos";

test("assinatura obrigatória sobre os bytes originais",()=>{
  const b = Buffer.from("olá");
  const sig="sha256="+createHmac("sha256","teste").update(b).digest("hex");
  assert.ok(autenticado(b,"teste",sig));
  assert.ok(!autenticado(b,"",sig));
  assert.ok(!autenticado(b,"teste",""));
  assert.ok(!autenticado(Buffer.from("ola"),"teste",sig));
});
test("duplicata e confirmação fora de ordem",()=>{
  const lido=atualizar("","read","1790000000");
  assert.equal(atualizar(lido,"read","1790000001"),lido);
  const r=JSON.parse(atualizar(atualizar(lido,"delivered","1789999999"),"sent","1789999998"));
  assert.equal(r.estado,"read");
  assert.equal(Object.keys(r.datas).length,3);
});
