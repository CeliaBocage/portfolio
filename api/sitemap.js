import { getDb } from '../lib/db.js';

// Servi sur /sitemap.xml (voir vercel.json) : les pages fixes, puis une
// adresse par fiche et par publication en ligne, chacune en français et en
// anglais (/en/…), avec les liens hreflang entre les deux versions.
const SITE = 'https://www.celiabocage.com';

const STATIC_PATHS = [
  '/',
  '/navigation/cv',
  '/navigation/formations',
  '/navigation/experiences',
  '/navigation/projets',
  '/navigation/vie-associative',
  '/navigation/passions',
  '/navigation/posts',
  '/navigation/mentions-legales',
];

// Rubriques que la page fiche sait afficher (CARD_PAGES dans assets/js/api.js).
const CARD_PAGES = ['formations', 'experiences', 'projets', 'vie-associative', 'passions'];

async function cardPaths() {
  const result = await getDb().execute('SELECT id, page FROM cards ORDER BY page, id');
  return result.rows
    .filter((card) => CARD_PAGES.includes(card.page))
    .map((card) => `/navigation/fiche?page=${card.page}&id=${card.id}`);
}

// Les brouillons (published = 0) ne sont jamais annoncés.
async function postPaths() {
  const result = await getDb().execute(
    'SELECT slug, created_at, updated_at FROM posts WHERE published = 1 ORDER BY id'
  );
  return result.rows.map((post) => ({
    path: `/navigation/posts?slug=${encodeURIComponent(post.slug)}`,
    // Le plus récent des deux jours : publication ou modification.
    lastmod: [post.created_at, post.updated_at]
      .map((value) => /^\d{4}-\d{2}-\d{2}/.exec(value ?? '')?.[0])
      .filter(Boolean).sort().pop(),
  }));
}

// Adresse anglaise d'une page : /en, /en/navigation/…
function englishPath(path) {
  return path === '/' ? '/en' : `/en${path}`;
}

function renderSitemap(paths) {
  const xml = (path) => `${SITE}${path.replace(/&/g, '&amp;')}`;
  const urls = paths.flatMap((entry) => {
    const { path, lastmod } = typeof entry === 'string' ? { path: entry } : entry;
    const date = lastmod ? `<lastmod>${lastmod}</lastmod>` : '';
    const versions = { fr: path, en: englishPath(path) };
    const links = Object.entries(versions)
      .map(([lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${xml(href)}"/>`)
      .concat(`<xhtml:link rel="alternate" hreflang="x-default" href="${xml(path)}"/>`)
      .join('');
    return Object.values(versions).map((href) => `  <url><loc>${xml(href)}</loc>${date}${links}</url>`);
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
}

export default async function handler(req, res) {
  let paths = STATIC_PATHS;
  let cache = 'public, s-maxage=3600, stale-while-revalidate=86400';

  try {
    const [cards, posts] = await Promise.all([cardPaths(), postPaths()]);
    paths = STATIC_PATHS.concat(cards, posts);
  } catch (err) {
    // Base injoignable : les pages fixes restent annoncées, sans mise en cache.
    console.error('Erreur sitemap:', err);
    cache = 'no-store';
  }

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', cache);
  return res.status(200).send(renderSitemap(paths));
}
