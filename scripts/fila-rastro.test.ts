import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { mapsBrowser } from "../servicos/rastro/src/maps/browser-manager";

test("fila de abas recupera falhas, reaproveita aba vazia e preserva sessão retida",async()=>{
  class Aba extends EventEmitter {
    url(){return "about:blank"}
    isClosed(){return false}
    async close(){this.emit("close")}
    async bringToFront(){}
  }
  const vazia=new Aba();
  let chamadas=0;
  const contexto={
    pages:()=>[vazia],
    async newPage(){
      if(++chamadas===1) throw Error("falha ao abrir aba");
      return new Aba();
    }
  };
  const fake=Object.create(Object.getPrototypeOf(mapsBrowser));
  Object.assign(fake,{sessions:new Map(),waiters:[],active:0,getContext:async()=>contexto});
  const primeira=await fake.page("a");
  assert.equal(primeira,vazia);
  await fake.release("a",primeira,true);
  const falha=fake.page("b");
  const proxima=fake.page("c");
  await assert.rejects(falha,/abrir aba/);
  const segunda=await proxima;
  assert.notEqual(segunda,vazia);
  assert.equal(await fake.page("a"),vazia);
  await fake.release("c",segunda);
  await fake.release("a",vazia);
  assert.equal(fake.active,0);
  fake.getContext=async()=>{throw Error("falha no contexto")};
  await assert.rejects(fake.page("d"),/contexto/);
  assert.equal(fake.active,0);
});
