import type { APIRoute } from 'astro'
export const GET:APIRoute = ({site}) => new Response(
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  (site ? '<url><loc>'+site.href+'</loc></url>' : '')+'</urlset>',
  {headers:{'Content-Type':'application/xml'}})
