import { defineConfig } from "astro/config";
import tailwind from "@tailwindcss/vite";
import { writeFile } from "node:fs/promises";
const sim = process.env.NIP_SIM === "1";
const site = sim ? "https://nip.example.invalid/" : undefined;
export default defineConfig({
  site,
  outDir: sim ? "./simulacao" : "./dist",
  devToolbar: { enabled: false },
  vite: { plugins: [tailwind()] },
  integrations: [
    {
      name: "robots",
      hooks: {
        "astro:build:done": async ({ dir }) => {
          await writeFile(
            new URL("robots.txt", dir),
            "User-agent: *\n" +
              (site
                ? "Allow: /\nSitemap: " + site + "sitemap.xml"
                : "Disallow: /"),
          );
          if (site)
            await writeFile(
              new URL("sitemap.xml", dir),
              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
                site +
                "</loc></url></urlset>",
            );
        },
      },
    },
  ],
});
