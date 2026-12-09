// Génère la version anglaise des pages statiques dans en/.
//
//   node scripts/build-en.js           écrit en/…
//   node scripts/build-en.js --check   vérifie que en/ est à jour (CI)
//
// Les pages anglaises ne s'écrivent pas à la main : elles sont produites à
// partir des pages françaises et des paires [français, anglais] de
// scripts/i18n/pages.en.js. Une modification de structure (classe, script,
// lien) passe donc d'elle-même dans les deux langues. Si un texte français
// change, sa paire ne trouve plus rien et la génération échoue : c'est le
// signal qu'il faut mettre la traduction à jour.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import TRANSLATIONS from './i18n/pages.en.js';

const ROOT = new URL('../', import.meta.url);
const SITE = 'https://www.celiabocage.com';

export const PAGES = [
  'index.html',
  'navigation/cv.html',
  'navigation/cv-mobile.html',
  'navigation/formations.html',
  'navigation/experiences.html',
  'navigation/projets.html',
  'navigation/vie-associative.html',
  'navigation/passions.html',
  'navigation/posts.html',
  'navigation/fiche.html',
  'navigation/mentions-legales.html',
];

// Le français d'une paire, en expression régulière : les espaces et retours
// à la ligne du fichier ne comptent pas.
function pattern(fr) {
  const escaped = fr.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(escaped.replace(/\s+/g, '\\s+'), 'g');
}

function translate(html, pairs) {
  const missing = [];
  // Les textes longs d'abord : un texte court contenu dans un long ne doit
  // pas le couper.
  const sorted = [...pairs].sort((a, b) => b[0].length - a[0].length);
  for (const [fr, en] of sorted) {
    let found = false;
    html = html.replace(pattern(fr), () => {
      found = true;
      return en.trim();
    });
    if (!found) missing.push(fr);
  }
  return { html, missing };
}

// Adresse anglaise d'une adresse du site.
function englishUrl(url) {
  const path = url.slice(SITE.length);
  return `${SITE}${path === '/' ? '/en' : `/en${path}`}`;
}

function localize(html, page) {
  const isHome = page === 'index.html';
  return html
    .replace('<html lang="fr">', '<html lang="en">')
    .replace(/<!DOCTYPE html>\n/i, (doctype) => `${doctype}<!-- Généré par scripts/build-en.js depuis ${page} : ne pas modifier à la main. -->\n`)
    .replace('<meta property="og:locale" content="fr_FR">',
      '<meta property="og:locale" content="en_US">\n    <meta property="og:locale:alternate" content="fr_FR">')
    .replaceAll('"inLanguage": "fr"', '"inLanguage": "en"')
    // Adresse canonique et adresse de partage : celles de la version anglaise.
    .replace(/(<link rel="canonical" href=")([^"]+)"/, (m, start, url) => `${start}${englishUrl(url)}"`)
    .replace(/(<meta property="og:url" content=")([^"]+)"/, (m, start, url) => `${start}${englishUrl(url)}"`)
    .replace(/("@type": "(?:WebSite|Person)", "name": "Célia Bocage", "url": ")https:\/\/www\.celiabocage\.com\/"/g,
      (m, start) => `${start}${SITE}/en"`)
    // Feuilles de style, scripts et images : toujours servis depuis /assets.
    .replace(/((?:href|src)=")(?:\.\.\/)?assets\//g, '$1/assets/')
    // Liens internes absolus : vers les pages anglaises.
    .replace(/href="\/(?!\/|en\b|assets\/|api\/)([^"]*)"/g, (m, rest) => (rest === '' || /^[?#]/.test(rest) ? `href="/en${rest}"` : `href="/en/${rest}"`))
    // L'accueil anglais est servi sur /en (sans barre finale) : ses liens
    // relatifs partiraient de la racine, ils deviennent absolus.
    .replace(/href="navigation\//g, isHome ? 'href="/en/navigation/' : 'href="navigation/');
}

export function buildEnglish() {
  const pages = {};
  const missing = [];
  const commonUsed = new Set();
  for (const page of PAGES) {
    const source = readFileSync(new URL(page, ROOT), 'utf8');
    const common = TRANSLATIONS.common;
    const own = TRANSLATIONS[page] || [];
    const { html, missing: notFound } = translate(source, [...common, ...own]);
    const commonFr = new Set(common.map(([fr]) => fr));
    notFound.forEach((fr) => {
      if (!commonFr.has(fr)) missing.push(`${page} : ${fr}`);
    });
    common.forEach(([fr]) => { if (!notFound.includes(fr)) commonUsed.add(fr); });
    pages[`en/${page}`] = localize(html, page);
  }
  TRANSLATIONS.common.forEach(([fr]) => {
    if (!commonUsed.has(fr)) missing.push(`(commun) : ${fr}`);
  });
  Object.keys(TRANSLATIONS).forEach((page) => {
    if (page !== 'common' && !PAGES.includes(page)) missing.push(`page inconnue : ${page}`);
  });
  return { pages, missing };
}

function main() {
  const check = process.argv.includes('--check');
  const { pages, missing } = buildEnglish();
  if (missing.length) {
    console.error('Textes français introuvables (traduction à mettre à jour) :');
    missing.forEach((line) => console.error(`  - ${line}`));
    process.exit(1);
  }
  const stale = [];
  for (const [path, html] of Object.entries(pages)) {
    const url = new URL(path, ROOT);
    if (check) {
      let current = '';
      try { current = readFileSync(url, 'utf8'); } catch { /* absent */ }
      if (current !== html) stale.push(path);
    } else {
      mkdirSync(dirname(fileURLToPath(url)), { recursive: true });
      writeFileSync(url, html);
    }
  }
  if (stale.length) {
    console.error(`Pages anglaises pas à jour : ${stale.join(', ')}. Lancer : node scripts/build-en.js`);
    process.exit(1);
  }
  console.log(check ? 'Pages anglaises à jour.' : `${Object.keys(pages).length} pages écrites dans en/.`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
