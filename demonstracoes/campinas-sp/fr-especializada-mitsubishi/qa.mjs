import { chromium } from "playwright";
import sharp from "sharp";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
for (const width of [390, 1440, 320, 375, 430, 768, 1024, 1920]) {
  const p = await browser.newPage({
    viewport: { width, height: 900 },
    hasTouch: width < 800,
    reducedMotion: "reduce",
  });
  await p.route("http://127.0.0.1:4376/**", (route) =>
    route.fulfill({
      path:
        "dist/" +
        (new URL(route.request().url()).pathname.slice(1) || "index.html"),
    }),
  );
  await p.goto("http://127.0.0.1:4376/", { waitUntil: "networkidle" });
  const stats = await p.evaluate(() => [
    document.documentElement.scrollWidth,
    document.querySelectorAll("main>section").length,
    Array.from(document.querySelectorAll("footer a"), (a) => a.href),
    document.body.offsetHeight,
  ]);
  console.log(width, stats[0], stats[1], stats[3]);
  assert.equal(stats[0],width);await p.locator("#oficina img").scrollIntoViewIfNeeded();await p.locator("#oficina img").evaluate(img=>img.decode());assert.equal(stats[1], 8);
  assert.deepEqual(
    stats[2].map((url) => new URL(url).hostname),
    ["api.whatsapp.com", "www.instagram.com", "www.google.com"],
  );
  if ([390, 1440, 768].includes(width))
    await sharp(await p.screenshot({ fullPage: true }))
      .resize(width === 390 ? 155 : 420)
      .png()
      .toFile("qa" + width + ".png");
  await p.keyboard.press("Tab");
  assert(await p.locator(".logo:focus").count());
  if (width < 931) {
    await p.locator(".menu summary").tap();
    await p.keyboard.press("Escape");
  }
  await p.locator("#servicos summary").nth(1).click();
  await p.locator("input").first().fill("L200");
  assert((await p.locator("#mensagem").getAttribute("href")).includes("L200"));
  await p.locator("#duvidas summary").first().click();
  await p.close();
}
const test=await browser.newPage();await test.goto(new URL("./Previa-FR.html",import.meta.url).href);await test.locator("input").first().fill("L200");assert((await test.locator("#mensagem").getAttribute("href")).includes("L200"));await browser.close();

