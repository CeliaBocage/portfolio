import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/rss.js';
import { useTestDb, request, response } from './helpers.js';

let db;
beforeEach(async () => { db = await useTestDb(); });

async function feed(query = {}) {
  const res = response();
  res.send = function send(body) { this.body = body; return this; };
  await handler(request({ query }), res);
  return res;
}

function addPost(slug, published, createdAt, i18n = null) {
  return db.execute({
    sql: `INSERT INTO posts (slug, title, summary, content, category, published, created_at, i18n)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [slug, `Titre <${slug}> & "co"`, 'Résumé', 'x', '["Data / IA"]', published, createdAt, i18n],
  });
}

test('liste les publications en ligne, récentes d\'abord, échappées', async () => {
  await addPost('ancien', 1, '2026-01-02');
  await addPost('recent', 1, '2026-03-04 10:20:30');
  await addPost('brouillon', 0, '2026-05-06');
  const res = await feed();
  assert.equal(res.headers['Content-Type'], 'application/rss+xml; charset=utf-8');
  assert.match(res.body, /Titre &lt;recent&gt; &amp; &quot;co&quot;/);
  assert.match(res.body, /<pubDate>Wed, 04 Mar 2026 10:20:30 GMT<\/pubDate>/);
  assert.match(res.body, /<category>Data \/ IA<\/category>/);
  assert.ok(res.body.indexOf('slug=recent') < res.body.indexOf('slug=ancien'));
  assert.doesNotMatch(res.body, /brouillon/);
});

test('sert la version anglaise, avec le français à défaut', async () => {
  await addPost('traduit', 1, '2026-01-02', '{"en":{"title":"Translated"}}');
  const { body } = await feed({ lang: 'en' });
  assert.match(body, /<language>en<\/language>/);
  assert.match(body, /<title>Translated<\/title>/);
  assert.match(body, /<description>Résumé<\/description>/);
  assert.match(body, /celiabocage\.com\/en\/navigation\/posts\?slug=traduit/);
});

test('répond 503 sans cache quand la base est injoignable', async (t) => {
  t.mock.method(console, 'error', () => {});
  await db.execute('DROP TABLE posts');
  const res = await feed();
  assert.equal(res.statusCode, 503);
  assert.equal(res.headers['Cache-Control'], 'no-store');
});
