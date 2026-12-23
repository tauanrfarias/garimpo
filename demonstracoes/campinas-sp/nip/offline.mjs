import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync("dist" + path, "utf8");
const html = read("/index.html")
  .replace(
    /<link rel="stylesheet" href="([^"]+)">/,
    (_, url) => "<style>" + read(url) + "</style>",
  )
  .replace(
    /<script type="module" src="([^"]+)">/,
    (_, url) => '<script type="module">' + read(url),
  )
  .replace(/ srcset="[^"]+"/g, "")
  .replace(
    /\/(?:_astro\/)?[\w.-]+\.(webp|woff2?)/g,
    (url, ext) =>
      "data:" +
      (ext === "webp" ? "image/webp" : "font/" + ext) +
      ";base64," +
      readFileSync("dist" + url).toString("base64"),
  );
if (html.includes("/_astro/") || !html.includes("noindex"))
  throw Error("Confira recursos e indexação");
writeFileSync("Previa-NIP.html", html);
