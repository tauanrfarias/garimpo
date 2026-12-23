import { gzipSync } from "node:zlib";
import http from "node:http";
import { readFile } from "node:fs/promises";
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  woff2: "font/woff2",
  woff: "font/woff",
  webp: "image/webp",
  txt: "text/plain",
};
http
  .createServer(async (req, res) => {
    const path = req.url.split("?")[0];
    const file = path === "/" ? "/index.html" : path;
    if (
      !/^\/(index\.html|robots\.txt|[\w-]+\.webp|_astro\/[\w.-]+)$/.test(file)
    )
      return res.writeHead(404).end();
    try {
      const data = await readFile(new URL("./dist" + file, import.meta.url));
      if (
        /\bgzip\b/.test(req.headers["accept-encoding"]) &&
        /\.(js|html|css)$/.test(file)
      ) {
        res.setHeader("Content-Encoding", "gzip");
        res.setHeader("Vary", "Accept-Encoding");
        res.setHeader("Content-Type", types[file.split(".").pop()]);
        return res.end(gzipSync(data));
      }
      res
        .writeHead(200, {
          "Content-Type": types[file.split(".").pop()],
          "X-Robots-Tag": "noindex",
        })
        .end(data);
    } catch {
      res.writeHead(404).end();
    }
  })
  .listen(4388, "127.0.0.1", () => console.log("http://127.0.0.1:4388/"));
