import http from "node:http";
import { readFileSync } from "node:fs";
import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
const server = http
  .createServer((req, res) => {
    const url = req.url === "/" ? "/index.html" : req.url;
    if (!/^\/(index\.html|_astro\/[\w.-]+)$/.test(url)) {
      res.writeHead(404).end();
      return;
    }
    res.setHeader(
      "Content-Type",
      {
        html: "text/html",
        css: "text/css",
        js: "text/javascript",
        woff2: "font/woff2",
        webp: "image/webp",
      }[url.split(".").pop()],
    );
    res.end(readFileSync("dist" + url));
  })
  .listen(4379, "127.0.0.1");
const chrome = await launch({ chromeFlags: ["--headless"] });
try {
  const { lhr } = await lighthouse("http://127.0.0.1:4379/", {
    port: chrome.port,
    onlyCategories: ["performance", "accessibility"],
  });
  console.log(lhr.audits["label-content-name-mismatch"].details?.items);console.log(
    lhr.runtimeError,
    lhr.categories.performance.score,
    lhr.categories.accessibility.score,
    lhr.categories.accessibility.auditRefs
      .filter((r) => lhr.audits[r.id].score === 0)
      .map((r) => r.id),
  );
} finally {
  await chrome.kill();
  server.close();
}


