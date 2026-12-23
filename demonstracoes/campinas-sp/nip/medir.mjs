import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
const chrome = await launch({ chromeFlags: ["--headless"] });
try {
  const { lhr } = await lighthouse("http://127.0.0.1:4388/", {
    port: chrome.port,
    onlyCategories: ["performance", "accessibility"],
  });
  console.log(
    lhr.audits.metrics.details.items[0].largestContentfulPaint,
    lhr.runtimeError,
    lhr.categories.performance.score,
    lhr.categories.accessibility.score,
    lhr.categories.accessibility.auditRefs
      .filter((r) => lhr.audits[r.id].score === 0)
      .map((r) => r.id),
  );
} finally {
  await chrome.kill();
}
