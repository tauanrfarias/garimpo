import { test } from "node:test";
import assert from "node:assert/strict";
import { cancelarFollowUp, politicaEnvio, transicao, proximoFollowUp, type ContextoEnvio } from "../src/lib/comercial/pipeline";

const agora = new Date("2026-12-18T12:00:00Z");
test("aceite não confirma pagamento e opt-out é terminal", () => {
  assert.equal(transicao("NEGOTIATING","PROPOSAL_ACCEPTED","sim",agora).para, "PROPOSAL_ACCEPTED");
  assert.throws(() => transicao("PROPOSAL_ACCEPTED","WON","sim",agora,true));
  assert.throws(() => transicao("PAYMENT_PENDING","WON","sim",agora));
  assert.equal(transicao("PAYMENT_PENDING","WON","comprovado",agora,true).para,"WON");
  assert.throws(() => transicao("DO_NOT_CONTACT","CONTACT_READY","sim",agora));
});
test("janela de atendimento, consentimento e travas independentes", () => {
  const c: ContextoEnvio = { agora, ultimaEntrada: agora, etapa:"RESPONDED", modo:"AUTONOMOUS",
    autorizado:true, bloqueado:false, humano:false, pausado:false, duplicado:false, limiteDisponivel:true,
    proativo:false, templateAprovado:false, aprovadoPorAntonio:false };
  assert.equal(politicaEnvio(c),null);
  for (const flag of ["pausado","duplicado","humano","bloqueado","proativo"]) assert.ok(politicaEnvio({...c,[flag]:true}));
  assert.ok(politicaEnvio({...c,autorizado:false}));
  assert.ok(politicaEnvio({...c,modo:"SIMULATION"}));
  assert.ok(politicaEnvio({...c,modo:"SUPERVISED"}));
  assert.equal(politicaEnvio({...c,ultimaEntrada:new Date(+agora-86400000)}),"TEMPLATE");
  assert.equal(politicaEnvio({...c,ultimaEntrada:null,templateAprovado:true}),null);
  assert.equal(politicaEnvio({...c,proativo:true,templateAprovado:true,agora:new Date("2026-12-18T21:00Z")}),"HORARIO");
});
test("retorno em dia útil, limite e cancelamentos", () => {
  assert.equal(proximoFollowUp("previa",agora,0)?.toISOString(),"2026-12-21T12:00:00.000Z");
  assert.equal(proximoFollowUp("previa",agora,2),null);
  assert.equal(proximoFollowUp("retorno",agora,0),null);
  assert.ok(cancelarFollowUp("RESPONDED",agora,agora,false));
  assert.ok(cancelarFollowUp("HUMAN_SUPPORT",agora,null,false));
  assert.ok(cancelarFollowUp("WON",agora,null,false));
});
