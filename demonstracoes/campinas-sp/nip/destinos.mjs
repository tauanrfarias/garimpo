import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1440]) {
    const p = await b.newPage({
      viewport: { width, height: 820 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    await p.goto(new URL("./Previa-NIP.html", import.meta.url).href);
    let url = "";
    await p.route("https://**", (route) => {
      url = route.request().url();
      return route.abort();
    });
    for (const name of ["WhatsApp", "Instagram", "Google Maps"]) {
      const link = p.locator("footer").getByText(name);
      const expected = await link.getAttribute("href");
      await link.evaluate((a) =>
        a.addEventListener(
          "click",
          (e) => {
            e.preventDefault();
            a.dataset.visited = a.href;
          },
          { once: true },
        ),
      );
      if (width === 390) await link.tap();
      else {
        await link.focus();
        await link.press("Enter");
      }
      assert.equal(await link.getAttribute("data-visited"), expected);
      console.log(width, name, "ok");
    }
    if (width === 390) {
      const image = p.locator("article:visible img");
      await image.scrollIntoViewIfNeeded();
      const box = await image.boundingBox();
      const session = await p.context().newCDPSession(p);
      for (const [type, x] of [
        ["touchStart", 300],
        ["touchMove", 80],
        ["touchEnd", 0],
      ])
        await session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: x ? [{ x, y: box.y + 60 }] : [],
        });
      await p.locator("#area1").waitFor({ state: "visible", timeout: 2500 });
    }
    await p.close();
  }
} finally {
  await b.close();
}
