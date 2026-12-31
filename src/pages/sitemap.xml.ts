import type { APIRoute } from 'astro';

const ROUTES = [
  { path: '/', changefreq: 'monthly', priority: '1.0' },
  { path: '/resume', changefreq: 'monthly', priority: '0.8' },
  { path: '/lab', changefreq: 'monthly', priority: '0.7' },
] as const;

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://neurdcodes.vercel.app');
  const lastmod = new Date().toISOString().split('T')[0];

  const urls = ROUTES.map((r) => {
    const loc = new URL(r.path, base).href;
    return [
      '  <url>',
      `    <loc>${loc}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      `    <changefreq>${r.changefreq}</changefreq>`,
      `    <priority>${r.priority}</priority>`,
      '  </url>',
    ].join('\n');
  }).join('\n');

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls,
    '</urlset>',
  ].join('\n');

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
