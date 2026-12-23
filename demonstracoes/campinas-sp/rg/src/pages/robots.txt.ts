import type { APIRoute } from 'astro'
export const GET:APIRoute = ({site}) => new Response('User-agent: *\n' +
  (site ? 'Allow: /\nSitemap: '+site.href+'sitemap.xml\n' : 'Disallow: /\n'))
