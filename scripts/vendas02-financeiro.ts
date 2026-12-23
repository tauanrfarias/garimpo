import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { calculate_allowed_discount } from "../src/lib/comercial/sales-negociacao";

type Checkout = typeof import("../src/lib/checkout");
type Webhook = typeof import("../src/app/api/webhooks/mercadopago/route");
type Registro = Awaited<ReturnType<Checkout["criarCobranca"]>>;

export async function testarFinanceiro(id: string, valor: number) {
  calculate_allowed_discount(valor);
  const base = "https://teste.invalid";
  const valores = { accessToken: "mock", webhookSecret: "mock-local" };
  let registro: Registro;
  const movimentos: string[] = [], pix = new Set<string>();
  const eventos: string[] = [];
  const cobranca = {
    create({data}: {data: Registro}) {
      registro = {...data, id, status:"ABERTA"};
      return registro;
    },
    findUnique({where}: {where: {token?:string; id?:string}}) {
      return where.id === id || where.token === registro.token ? registro : null;
    },
    findUniqueOrThrow: () => registro,
    update: ({data}: {data: Partial<Registro>}) => Object.assign(registro,data),
    updateMany({data}: {data: Partial<Registro>}) {
      if (["PAGA","CANCELADA"].includes(registro.status)) return {count:0};
      Object.assign(registro,data);
      return {count:1};
    },
  };
  const mocks: Record<string,unknown> = {
    "server-only": {}, "node:crypto": {createHmac}, "@/lib/checkout/pix": {},
    "@/lib/config": {ativo:()=>({id:"mercadopago",valores}), integracao:()=>valores, enderecoPublico:()=>base},
    "@/lib/cripto": {aleatorio:()=>id.replaceAll("-",""), iguais:(a:string,b:string)=>a===b},
    "@/lib/db": {db:{cobranca,negocio:{findUnique:()=>({valorFechado:0})}}},
    "@/lib/email": {enviarEmailAdmin:async()=>null},
    "@/lib/etapas": {brl:String},
    "@/lib/negocios": {
      registrarEvento:({tipo}:{tipo:string})=>eventos.push(tipo),
      moverEtapa(negocio:string, etapa:string, _:unknown, dados?:{valorFechado?:number}) {
        assert.equal(negocio,id);
        assert.equal(etapa,"FECHADO");
        assert.equal(dados?.valorFechado,undefined);
        movimentos.push(etapa);
      },
    },
  };
  const pagamento = {external_reference:"", transaction_amount:valor/100, currency_id:"BRL",status:"approved"};
  function fetchLocal(url:string, options:RequestInit) {
    const {origin,pathname} = new URL(url);
    assert.equal(origin,"https://api.mercadopago.com");
    const headers = new Headers(options.headers);
    assert.equal(headers.get("authorization"),"Bearer mock");
    if (options.method==="POST") {
      const body = JSON.parse(String(options.body));
      assert.equal(body.notification_url,base+"/api/webhooks/mercadopago");
      if(pathname==="/checkout/preferences") {
        pagamento.external_reference=body.external_reference;
        assert.equal(body.items[0].unit_price,valor/100);
        assert.equal(body.items[0].currency_id,"BRL");
        return Response.json({id:"mock",init_point:base+"/checkout"});
      }
      assert.equal(pathname,"/v1/payments");
      assert.equal(body.external_reference,registro.token);
      assert.equal(body.payment_method_id,"pix");
      assert.equal(body.transaction_amount,valor/100);
      const chave = headers.get("x-idempotency-key");
      assert.ok(chave);
      pix.add(chave);
      return Response.json({id:42,point_of_interaction:{transaction_data:{qr_code:"SIMULACAO"}}});
    }
    if(pathname==="/v1/payments/search") return Response.json({results:[pagamento]});
    assert.equal(pathname,"/v1/payments/42");
    return Response.json(pagamento);
  }
  // Compila os módulos do projeto sem carregar Prisma, configuração ou transporte reais.
  function modulo<T>(arquivo:string):T {
    const js = ts.transpileModule(readFileSync(arquivo,"utf8"), {
      compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
    }).outputText;
    const exports = {};
    runInNewContext(js,{exports,URL,Response,fetch:fetchLocal,require:(nome:string)=>{
      assert.ok(Object.hasOwn(mocks,nome),nome);
      return mocks[nome];
    }});
    return exports as T;
  }
  const checkout = modulo<Checkout>("src/lib/checkout/index.ts");
  mocks["@/lib/checkout"]=checkout;
  const webhook = modulo<Webhook>("src/app/api/webhooks/mercadopago/route.ts");
  const c = await checkout.criarCobranca({titulo:"Simulação "+id,negocioId:id,valor});
  assert.equal(c.urlPagamento,base+"/checkout");
  assert.equal(c.token,pagamento.external_reference);
  for(let i=0;i<2;i++) assert.equal((await checkout.pixMercadoPago(id,"teste@example.invalid")).copiaCola,"SIMULACAO");
  assert.equal(pix.size,1);
  const assinatura = createHmac("sha256",valores.webhookSecret).update("id:42;request-id:teste;ts:1;").digest("hex");
  const notificar = (s=assinatura)=>webhook.POST(new Request(base+"/api/webhooks/mercadopago?data.id=42",{
    method:"POST",headers:{"x-signature":"ts=1,v1="+s,"x-request-id":"teste"},
    body:JSON.stringify({type:"payment",data:{id:42}}),
  }));
  assert.equal((await notificar("invalida")).status,401);
  const original = {...pagamento};
  for(const divergencia of [{currency_id:"USD"},{transaction_amount:1},{external_reference:"outra"},{status:"pending"}]) {
    Object.assign(pagamento,original,divergencia);
    assert.equal(await checkout.conferirPagamento(id),false);
    assert.equal(await checkout.conferirPagamento(id,{pagamentoId:"42"}),false);
    assert.equal((await notificar()).status,200);
    assert.equal(movimentos.length,0);
  }
  Object.assign(pagamento,original);
  for(let i=0;i<2;i++) assert.equal((await notificar()).status,200);
  assert.deepEqual(eventos,["COBRANCA","PAGAMENTO"]);
  assert.deepEqual(movimentos,["FECHADO"]);
  // Cenário isolado de cobrança já cancelada no sistema local.
  cobranca.update({data:{status:"CANCELADA"}});
  assert.equal(await checkout.conferirPagamento(id,{pagamentoId:"42"}),false);
  assert.equal(await checkout.confirmarPagamento(id,"provedor"),false);
  assert.deepEqual(movimentos,["FECHADO"]);
  return {modo:"SIMULATION",rede:false,valorCentavos:valor,checkoutPro:"mock",pixChavesDistintas:pix.size,
    cancelamento:"cobrança previamente cancelada não é confirmada no CRM local",
    webhook:"assinatura e repetição testadas",consulta:"por ID e busca",crmEmMemoria:movimentos,
    divergenciasRejeitadas:["moeda","valor","referência","status"],
    naoValidados:["conexão externa","assinatura mensal","cancelamento de assinatura","produção"]};
}
