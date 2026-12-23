import { test } from "node:test";
import { testarFinanceiro } from "./vendas02-financeiro";

test("Mercado Pago local • checkout, Pix, webhook, divergências e confirmação única", async () => {
  await testarFinanceiro("teste", 46325);
});
