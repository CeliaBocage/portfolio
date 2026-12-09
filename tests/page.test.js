import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/page.js';
import middleware from '../middleware.js';
import { useTestDb, request, response } from './helpers.js';

let db;
beforeEach(async () => { db = await useTestDb(); });

async function render(query) {
  const res = response();
  res.send = function send(body) { this.body = body; return this; };
  await handler(request({ query }), res);
  return res;
}

function addPost(slug, published) {
  return db.execute({
    sql: 'INSERT INTO posts (slug, title, summary, content, image_url, published) VALUES (?, ?, ?, ?, ?, ?)',
    args: [slug, 'Un "titre" à $& risque', 'Résumé <script>', 'x', '../assets/Images/a b.png', published],
  });
}

test('écrit les balises de partage d\'un article, échappées', async () => {
  await addPost('essai', 1);
  const { body } = await render({ type: 'post', slug: 'essai' });
  assert.match(body, /og:title" content="Un &quot;titre&quot; à \$&amp; risque – Célia Bocage"/);
  assert.match(body, /og:image" content="https:\/\/www\.celiabocage\.com\/assets\/Images\/a%20b\.png"/);
  assert.doesNotMatch(body, /<script>"/);
  assert.equal(body.match(/<title>/g).length, 1);
  assert.equal(body.match(/property="og:title"/g).length, 1);
});

test('ne dévoile pas un brouillon', async () => {
  await addPost('brouillon', 0);
  const res = await render({ type: 'post', slug: 'brouillon' });
  assert.doesNotMatch(res.body, /risque/);
  assert.equal(res.headers['Cache-Control'], 'no-store');
});

test('décrit une fiche, avec l\'image du site à la place d\'un SVG', async () => {
  const inserted = await db.execute(
    "INSERT INTO cards (page, title, description, image_url) VALUES ('projets', 'OCR', '<p>En <b>C</b></p>', '../assets/Images/x.svg')"
  );
  const { body } = await render({ type: 'card', page: 'projets', id: String(inserted.lastInsertRowid) });
  assert.match(body, /<title>OCR – Célia Bocage<\/title>/);
  assert.match(body, /name="description" content="En C"/);
  assert.match(body, /og-cover\.png/);
});

test('décrit un article en données structurées, sans fermer la balise', async () => {
  await db.execute(`INSERT INTO posts (slug, title, content, published, created_at)
    VALUES ('ld', '&#60;/script> titre', 'x', 1, '2026-07-10 08:00:00')`);
  const { body } = await render({ type: 'post', slug: 'ld' });
  const json = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(body)[1];
  assert.equal(JSON.parse(json).headline, '</script> titre');
  assert.equal(JSON.parse(json).datePublished, '2026-07-10');
  assert.match(body, /application\/rss\+xml/);
});

test('répond 404 sans indexation pour un contenu inconnu', async () => {
  const res = await render({ type: 'post', slug: 'absent' });
  assert.equal(res.statusCode, 404);
  assert.match(res.body, /name="robots" content="noindex"/);
});

test('ne redirige que les adresses qui désignent un contenu', () => {
  const go = (path) => middleware({ url: `https://www.celiabocage.com${path}` });
  assert.equal(go('/navigation/posts'), undefined);
  assert.equal(
    go('/navigation/fiche?page=projets&id=3').headers.get('x-middleware-rewrite'),
    'https://www.celiabocage.com/api/page?page=projets&id=3&type=card',
  );
});

test('écrit le texte d\'une fiche dans la page, sans balise de la base', async () => {
  const inserted = await db.execute(`INSERT INTO cards (page, title, description, date_range, location)
    VALUES ('projets', 'OCR', '<h2>Rôle</h2><ul><li>Réseau <b>$&</b></li><li><img src=x onerror=alert(1)>GTK</li></ul>', '2024', 'Paris')`);
  const { body } = await render({ type: 'card', page: 'projets', id: String(inserted.lastInsertRowid) });
  assert.match(body, /<h1 class="fiche-title">OCR<\/h1>/);
  assert.match(body, /<p class="fiche-meta">2024 · Paris<\/p>/);
  assert.match(body, /<p>Rôle<\/p>\n<p>Réseau \$&amp;<\/p>\n<p>GTK<\/p>/);
  assert.doesNotMatch(body, /onerror|Chargement/);
  assert.match(body, /id="fiche-back" href="projets"/);
});

test('affiche l\'article demandé à la place de la liste', async () => {
  await db.execute(`INSERT INTO posts (slug, title, content, published)
    VALUES ('texte', 'Titre <i>du</i> billet', '<p>Premier</p><p>Second &lt;b&gt;</p>', 1)`);
  const { body } = await render({ type: 'post', slug: 'texte' });
  assert.match(body, /<div id="post-detail">/);
  assert.match(body, /<h1 class="post-full-title">Titre du billet<\/h1>/);
  assert.match(body, /<p>Premier<\/p>\n<p>Second &lt;b&gt;<\/p>/);
  assert.match(body, /id="posts-grid" style="display: none;">/);
});
