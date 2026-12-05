import { getDb } from '../lib/db.js';
import { ensureI18nColumn, localize, requestedLang } from '../lib/i18n.js';

// Servi sur /rss.xml et /en/rss.xml (voir vercel.json) : les publications en
// ligne, la plus récente d'abord. Seul le résumé est repris, le texte complet
// se lit sur le site.
const SITE = 'https://www.celiabocage.com';
const TITLE = 'Célia Bocage – Publications';
const FEEDS = {
  fr: {
    prefix: '',
    description: 'Retours d\'expérience en cybersécurité, data et IA.',
  },
  en: {
    prefix: '/en',
    description: 'Lessons learned in cybersecurity, data and AI.',
  },
};
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

// Texte sûr pour du XML : sans les caractères de contrôle qu'il interdit.
function escapeXml(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/[&<>"']/g, (char) => ENTITIES[char]);
}

// Les dates de la base sont en UTC : « AAAA-MM-JJ » ou « AAAA-MM-JJ HH:MM:SS ».
function rssDate(value) {
  const text = String(value ?? '').replace(' ', 'T');
  const date = new Date(text.includes('T') ? `${text}Z` : text);
  return Number.isNaN(date.getTime()) ? null : date.toUTCString();
}

function categories(value) {
  try {
    const list = JSON.parse(value || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function renderItem(post, prefix) {
  const link = escapeXml(`${SITE}${prefix}/navigation/posts?slug=${encodeURIComponent(post.slug)}`);
  const date = rssDate(post.created_at);
  return [
    '    <item>',
    `      <title>${escapeXml(post.title)}</title>`,
    `      <link>${link}</link>`,
    `      <guid isPermaLink="true">${link}</guid>`,
    date && `      <pubDate>${date}</pubDate>`,
    ...categories(post.category).map((name) => `      <category>${escapeXml(name)}</category>`),
    `      <description>${escapeXml(post.summary)}</description>`,
    '    </item>',
  ].filter(Boolean).join('\n');
}

function renderFeed(posts, lang) {
  const { prefix, description } = FEEDS[lang];
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(TITLE)}</title>
    <link>${SITE}${prefix}/navigation/posts</link>
    <atom:link href="${SITE}${prefix}/rss.xml" rel="self" type="application/rss+xml"/>
    <description>${escapeXml(description)}</description>
    <language>${lang}</language>
${posts.map((post) => renderItem(post, prefix)).join('\n')}
  </channel>
</rss>
`;
}

export default async function handler(req, res) {
  const lang = requestedLang(req.query.lang);

  try {
    const db = getDb();
    await ensureI18nColumn(db, 'posts');
    // Les brouillons (published = 0) ne sont jamais annoncés.
    const result = await db.execute(
      `SELECT slug, title, summary, category, created_at, i18n
       FROM posts WHERE published = 1 ORDER BY created_at DESC, id DESC`
    );
    const posts = result.rows.map((post) => localize(post, 'posts', lang));
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).send(renderFeed(posts, lang || 'fr'));
  } catch (err) {
    // Une erreur plutôt qu'un flux vide : le lecteur réessaiera plus tard.
    console.error('Erreur flux RSS:', err);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).end();
  }
}
