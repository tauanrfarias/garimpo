import { chromium } from "playwright";
import sharp from "sharp";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1440, 320, 375, 430, 768, 1024, 1920]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      hasTouch: width < 800,
      reducedMotion: width === 1440 ? "no-preference" : "reduce",
    });
    page.on("pageerror", (e) => console.log(e.message));
    await page.goto(new URL("./Previa-NIP.html", import.meta.url).href);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].map((i) => {
          i.loading = "eager";
          return i.decode();
        }),
      );
    });
    assert.equal(await page.locator("main>section").count(), 8);
    assert.equal(await page.locator("h1").count(), 1);
    assert.equal(
      await page.locator("meta[name=robots]").getAttribute("content"),
      "noindex,nofollow",
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    const links = await page
      .locator("footer a")
      .evaluateAll((a) => a.slice(1).map((x) => x.href));
    assert(
      links[0].includes("wa.me/5519992795443") &&
        links[1].endsWith("/bruno.nip/") &&
        links[2].endsWith("ChIJOe6gcSi5yJQR1as1ojiMAcU"),
    );
    console.log(width, await page.locator("h1").boundingBox());
    await sharp(await page.screenshot({ fullPage: true }))
      .resize(width === 1440 ? 530 : width === 390 ? 260 : 175)
      .jpeg()
      .toFile("full" + width + ".jpg");
    if ([390, 1440].includes(width))
      await sharp(await page.screenshot())
        .resize(Math.min(width, 950))
        .jpeg()
        .toFile("top" + width + ".jpg");
    if (width < 800) {
      await page.locator("#menu").tap();
      await page.keyboard.press("Escape");
      assert(
        await page
          .locator("#menu")
          .evaluate((e) => e === document.activeElement),
      );
    }
    await page.locator(".controls button").last().click();
    await page.keyboard.press("ArrowRight");
    assert.equal(
      await page
        .locator("article:visible h3")
        .innerText()
        .then((t) => t.toLowerCase()),
      "motores tsi e tdi",
    );
    await page.locator("label").first().click();
    assert(
      decodeURIComponent(
        await page.locator("#relato a").getAttribute("href"),
      ).includes("Tranco"),
    );
    await page.locator("summary").first().press("Enter");
    assert.equal(await page.locator("details[open]").count(), 1);
    await page.close();
  }
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      javaScriptEnabled: false,
      viewport: { width, height: 850 },
    });
    await page.goto(new URL("./Previa-NIP.html", import.meta.url).href);
    assert.equal(await page.locator("article:visible").count(), 4);
    assert.equal(await page.locator("footer a:visible").count(), 4);
    await page.close();
  }
} finally {
  await browser.close();
}
