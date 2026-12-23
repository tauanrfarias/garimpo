import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import { writeFile } from "node:fs/promises";
import { loadEnv } from "vite";

const env = loadEnv(
  process.env.NODE_ENV ?? "production",
  process.cwd(),
  "PUBLIC_",
);
const allowed = env.PUBLIC_INDEXAR === "sim";
const site = env.PUBLIC_DOMINIO?.trim() || undefined;
if (
  site &&
  (!/^https:\/\/[a-z\d.-]+\.[a-z]{2,}\/?$/i.test(site) ||
    !new URL(site).hostname)
) {
  throw Error("PUBLIC_DOMINIO deve ser uma origem HTTPS, sem caminho.");
}
if (allowed && (!site || env.PUBLIC_WHATSAPP_TESTE)) {
  throw Error(
    "Para indexar, configure o domínio e remova o WhatsApp de teste.",
  );
}

export default defineConfig({
  site,
  output: "static",
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
  integrations: [
    {
      name: "controle-indexacao",
      hooks: {
        "astro:build:done": async ({ dir }) => {
          const root = allowed ? new URL(site).href : "";
          const contents = allowed
            ? "User-agent: *\nAllow: /\nSitemap: " + root + "sitemap.xml\n"
            : "User-agent: *\nDisallow: /\n";
          await writeFile(new URL("robots.txt", dir), contents);
          if (allowed)
            await writeFile(
              new URL("sitemap.xml", dir),
              '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
                root +
                "</loc></url></urlset>",
            );
        },
      },
    },
  ],
});
