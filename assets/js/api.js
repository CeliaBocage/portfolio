// ===== Configuration =====
const API_BASE = '/api';

// Traduction des textes de l'interface (assets/js/i18n.js) et paramètre de
// langue des appels à l'API (vide en français).
const tr = (text) => (window.t ? window.t(text) : text);
const LANG_QUERY = window.LANG === 'en' ? 'lang=en' : '';
const withLang = (url) => (LANG_QUERY ? `${url}${url.includes('?') ? '&' : '?'}${LANG_QUERY}` : url);

// ===== Formulaire de contact =====
function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const feedback = document.getElementById('contact-feedback');
    btn.disabled = true;
    btn.textContent = tr('Envoi...');
    feedback.textContent = '';
    feedback.className = 'contact-feedback';

    const data = {
      nom: form.nom.value.trim(),
      email: form.email.value.trim(),
      sujet: form.sujet.value.trim(),
      message: form.message.value.trim(),
      session_code: getSessionCode(),
      website: form.website.value,
    };

    try {
      const res = await fetch(`${API_BASE}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();

      if (res.ok) {
        feedback.textContent = tr('Message envoyé avec succès !');
        feedback.classList.add('success');
        form.reset();
        window.trackEvent?.('contact', window.location.pathname);
      } else {
        feedback.textContent = result.error || tr('Erreur lors de l\'envoi.');
        feedback.classList.add('error');
      }
    } catch {
      feedback.textContent = tr('Impossible de contacter le serveur.');
      feedback.classList.add('error');
    }

    btn.disabled = false;
    btn.textContent = tr('Envoyer');
  });
}

// ===== Échappement =====
// Tout champ texte interpolé dans un template innerHTML passe par ici.
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Liens : seuls ces débuts sont acceptés, ce qui écarte javascript: et data:.
function isSafeUrl(url) {
  return /^(https?:\/\/|mailto:|\/)/i.test(String(url ?? '').trim());
}

// ===== Mini markdown -> HTML =====
function miniMarkdown(text) {
  return escapeHtml(text)
    .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, label, url) =>
      (isSafeUrl(url) ? `<a href="${url}" target="_blank">${label}</a>` : label))
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');
}

// ===== Rendu (partagé avec l'aperçu de l'admin) =====

function chipsHtml(item) {
  const parse = (v) => { try { return JSON.parse(v || '[]'); } catch { return []; } };
  const chips = [];
  const add = (value, cls) => chips.push(`<span class="chip${cls}">${escapeHtml(value)}</span>`);
  if (item.context) add(item.context, ' chip-context');
  parse(item.category).forEach(c => add(c, ' chip-category'));
  parse(item.languages).forEach(l => add(l, ''));
  parse(item.tools).forEach(t => add(t, ''));
  parse(item.libraries).forEach(l => add(l, ''));
  parse(item.tags).forEach(t => add(t, ' chip-soft'));
  return chips;
}

function formatPostDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return escapeHtml(value);
  return d.toLocaleDateString(window.LOCALE || 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function renderPostCardHtml(post) {
  const chips = chipsHtml(post);
  return `
    <article class="post-card${post.featured ? ' post-featured' : ''}"
      data-id="${escapeHtml(post.id)}"
      data-slug="${escapeHtml(post.slug)}"
      data-context="${escapeHtml(post.context)}"
      data-category='${escapeHtml(post.category || '[]')}'
      data-languages='${escapeHtml(post.languages || '[]')}'
      data-tools='${escapeHtml(post.tools || '[]')}'
      data-libraries='${escapeHtml(post.libraries || '[]')}'>
      ${post.featured ? '<span class="featured-badge">★</span>' : ''}
      ${post.image_url ? `<img src="${escapeHtml(post.image_url)}" alt="" class="post-card-image">` : ''}
      <div class="post-card-body">
        <time class="post-date">${formatPostDate(post.created_at)}</time>
        <h2 class="post-title"><a href="posts?slug=${encodeURIComponent(post.slug)}">${escapeHtml(post.title)}</a></h2>
        ${post.summary ? `<p class="post-summary">${escapeHtml(post.summary)}</p>` : ''}
      </div>
      ${chips.length ? `<div class="chips-footer">${chips.join('')}</div>` : ''}
    </article>`;
}

function renderPostDetailHtml(post) {
  let tags = [];
  try { tags = JSON.parse(post.tags || '[]'); } catch { tags = []; }
  return `
    <span class="post-date">${formatPostDate(post.created_at)}</span>
    <h1 class="post-full-title">${escapeHtml(post.title)}</h1>
    <div class="post-content">${sanitizeHtml(post.content)}</div>
    ${tags.length ? `<div class="post-chips">${tags.map(t => `<span class="chip">#${escapeHtml(t)}</span>`).join('')}</div>` : ''}`;
}

// Cartes mises en avant d'abord, puis `sort_order` comme ordre éditorial
// (il suit la chronologie par défaut, et permet de forcer une carte en
// tête quand elle le mérite). Le tri est stable : à égalité, l'ordre
// chronologique renvoyé par l'API est conservé.
function sortCards(cards) {
  return cards.sort((a, b) =>
    (b.featured ? 1 : 0) - (a.featured ? 1 : 0) ||
    (a.sort_order ?? 0) - (b.sort_order ?? 0));
}

// Pages qui affichent des cartes, avec le nom de leur rubrique.
const CARD_PAGES = {
  formations: 'Formations',
  experiences: 'Expériences',
  projets: 'Projets',
  'vie-associative': 'Vie associative',
  passions: 'Passions',
};

const COVER_PAGES = ['projets', 'experiences', 'vie-associative', 'passions'];

// Texte seul d'un fragment HTML. DOMParser n'exécute ni ne charge rien.
function plainText(html, selector) {
  const doc = new DOMParser().parseFromString(String(html ?? ''), 'text/html');
  const node = selector ? doc.querySelector(selector) : doc.body;
  return node ? node.textContent.trim() : '';
}

function cardUrl(card) {
  return `fiche?page=${encodeURIComponent(card.page)}&id=${encodeURIComponent(card.id)}`;
}

// Vignette : l'essentiel seulement, tout le reste est sur la fiche.
function renderCardHtml(card) {
  const chips = chipsHtml({ context: card.context, category: card.category }).slice(0, 3);
  const excerpt = plainText(card.description, 'li, p');
  const meta = [card.date_range, card.location].filter(Boolean).map(escapeHtml).join(' · ');
  // Sur ces pages, l'image devient une couverture au-dessus du titre.
  const image = card.image_url ? escapeHtml(card.image_url) : '';
  const cover = COVER_PAGES.includes(card.page) && image;
  return `
    <a class="experience-card card-tile${card.featured ? ' featured' : ''}"
      href="${escapeHtml(cardUrl(card))}"
      data-id="${escapeHtml(card.id)}"
      data-context="${escapeHtml(card.context)}"
      data-category='${escapeHtml(card.category || '[]')}'
      data-languages='${escapeHtml(card.languages || '[]')}'
      data-tools='${escapeHtml(card.tools || '[]')}'
      data-libraries='${escapeHtml(card.libraries || '[]')}'>
      ${cover ? `<img src="${image}" alt="" class="tile-cover" loading="lazy">` : ''}
      <div class="tile-head">
        ${image && !cover ? `<img src="${image}" alt="" class="tile-image" loading="lazy">` : ''}
        <h2 class="card-title">${escapeHtml(plainText(card.title))}</h2>
      </div>
      ${meta ? `<p class="tile-meta">${meta}</p>` : ''}
      ${excerpt ? `<p class="tile-excerpt">${escapeHtml(excerpt)}</p>` : ''}
      ${chips.length ? `<div class="chips-footer">${chips.join('')}</div>` : ''}
    </a>`;
}

// Étiquettes d'une fiche de formation, rangées par groupe.
function chipGroupsHtml(card) {
  const groups = [
    [tr('Repères'), { context: card.context, category: card.category }],
    [tr('Langages'), { languages: card.languages }],
    [tr('Outils'), { tools: card.tools, libraries: card.libraries }],
    [tr('Thèmes'), { tags: card.tags }],
  ];
  return groups.map(([label, item]) => {
    const chips = chipsHtml(item);
    if (!chips.length) return '';
    return `<div class="chip-group"><span class="chip-group-label">${label}</span>
      <div class="fiche-chips">${chips.join('')}</div></div>`;
  }).join('');
}

// Fiche complète d'une carte (page fiche et aperçu de l'admin).
function renderCardDetailHtml(card) {
  const chips = chipsHtml(card);
  let footer = chips.length ? `<div class="fiche-chips">${chips.join('')}</div>` : '';
  if (card.page === 'formations') footer = chipGroupsHtml(card);
  const meta = [card.date_range, card.location].filter(Boolean).map(escapeHtml).join(' · ');
  const link = isSafeUrl(card.link_url) ? escapeHtml(card.link_url) : '';
  return `
    <h1 class="fiche-title">${sanitizeTitle(card.title)}</h1>
    ${meta ? `<p class="fiche-meta">${meta}</p>` : ''}
    ${card.image_url ? `<img src="${escapeHtml(card.image_url)}" alt="" class="fiche-image">` : ''}
    <div class="fiche-content">${sanitizeHtml(card.description)}</div>
    ${link ? `<a class="fiche-link" href="${link}" target="_blank" rel="noopener">${tr('Voir le site ↗')}</a>` : ''}
    ${footer}`;
}

// ===== Page Posts =====
async function loadPosts() {
  const container = document.getElementById('posts-grid');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const slug = params.get('slug');

  if (slug) {
    await loadSinglePost(slug);
    return;
  }

  try {
    const tag = params.get('tag') || '';
    const url = tag ? `${API_BASE}/posts?tag=${encodeURIComponent(tag)}` : `${API_BASE}/posts`;
    const res = await fetch(withLang(url));
    const posts = await res.json();

    if (!posts.length) {
      container.innerHTML = `<p class="empty-state">${tr('Aucune publication pour le moment.')}</p>`;
      return;
    }

    container.innerHTML = posts.map(renderPostCardHtml).join('');

    // Init filters after cards are rendered
    initCardFilters();
  } catch {
    container.innerHTML = `<p class="empty-state">${tr('Impossible de charger les publications.')}</p>`;
  }
}

// Titre, description et adresse canonique d'un contenu chargé par l'API : sans
// cela, tous les articles et toutes les fiches se présentent comme une seule page.
function setPageMeta(title, description, path) {
  const set = (selector, tag, attrs) => {
    let el = document.head.querySelector(selector);
    if (!el) el = document.head.appendChild(document.createElement(tag));
    Object.entries(attrs).forEach(([name, value]) => el.setAttribute(name, value));
  };
  const plain = (html) => new DOMParser().parseFromString(String(html || ''), 'text/html')
    .body.textContent.replace(/\s+/g, ' ').trim();
  const prefix = window.LANG === 'en' ? '/en' : '';
  const url = `https://www.celiabocage.com${prefix}/navigation/${path}`;

  document.title = `${plain(title)} – Célia Bocage`;
  set('link[rel="canonical"]', 'link', { rel: 'canonical', href: url });
  const summary = plain(description).slice(0, 160);
  if (summary) set('meta[name="description"]', 'meta', { name: 'description', content: summary });
}

async function loadSinglePost(slug) {
  const container = document.getElementById('posts-grid');
  const detail = document.getElementById('post-detail');
  const filters = document.getElementById('card-filters');
  if (!detail) return;

  try {
    const res = await fetch(withLang(`${API_BASE}/posts?slug=${encodeURIComponent(slug)}`));
    if (!res.ok) throw new Error('Not found');
    const post = await res.json();
    setPageMeta(post.title, post.summary, `posts?slug=${encodeURIComponent(slug)}`);

    container.style.display = 'none';
    if (filters) filters.style.display = 'none';
    detail.style.display = 'block';
    detail.querySelector('#post-detail-content').innerHTML = renderPostDetailHtml(post);
    window.scrollTo(0, 0);
  } catch {
    container.style.display = 'none';
    if (filters) filters.style.display = 'none';
    detail.style.display = 'block';
    detail.querySelector('#post-detail-content').innerHTML =
      `<p class="empty-state">${tr('Publication introuvable.')}</p>`;
  }
}

function navigateToPost(slug) {
  window.location.href = `posts?slug=${encodeURIComponent(slug)}`;
}

// Un seul écouteur pour toutes les vignettes, à la place d'un onclick inline.
document.addEventListener('click', (e) => {
  // Le titre est un vrai lien (suivi par les moteurs) : le navigateur s'en charge.
  if (e.target.closest('a')) return;
  const card = e.target.closest('.post-card[data-slug]');
  if (card) navigateToPost(card.dataset.slug);
});

// ===== Filtrage dynamique (multi-sélection, menus dépliants) =====

const FILTER_DIMENSIONS = [
  { name: tr('Contexte'), attr: 'context', isArray: false },
  { name: tr('Catégorie'), attr: 'category', isArray: true },
  { name: tr('Langages'), attr: 'languages', isArray: true },
  { name: tr('Outils'), attr: 'tools', isArray: true },
  { name: tr('Bibliothèques'), attr: 'libraries', isArray: true },
];

function buildStructuredCategories(cards) {
  const categories = [];
  for (const dim of FILTER_DIMENSIONS) {
    const values = new Set();
    cards.forEach(card => {
      if (dim.isArray) {
        JSON.parse(card.dataset[dim.attr] || '[]').forEach(v => values.add(v));
      } else {
        const val = card.dataset[dim.attr];
        if (val) values.add(val);
      }
    });
    if (values.size > 0) {
      categories.push({
        name: dim.name,
        tags: [...values].sort(),
        attr: dim.attr,
        isArray: dim.isArray,
      });
    }
  }
  return categories;
}

function buildFlatTagCategories(cards) {
  const allTags = new Set();
  cards.forEach(card => {
    card.querySelectorAll('.chips-footer .chip').forEach(chip => {
      allTags.add(chip.textContent.trim().replace(/^#/, ''));
    });
  });
  if (allTags.size === 0) return [];
  return [{ name: tr('Tags'), tags: [...allTags].sort(), attr: null, isArray: false }];
}

function initCardFilters() {
  const filterContainer = document.getElementById('card-filters');
  const grid = document.querySelector('.experience-grid') || document.querySelector('.posts-grid');
  if (!filterContainer || !grid) return;

  const cards = [...grid.querySelectorAll('.experience-card, .post-card')];
  if (cards.length === 0) return;

  // Structured data (cards pages) vs flat tags (posts page)
  const isStructured = cards[0].hasAttribute('data-context');
  const categories = isStructured
    ? buildStructuredCategories(cards)
    : buildFlatTagCategories(cards);

  if (categories.length === 0) return;

  // State: selected values per category
  const selections = {};
  categories.forEach(cat => { selections[cat.name] = new Set(); });

  // Render filter bar
  const barHTML = categories.map((cat, i) => `
    <div class="filter-group" data-cat-index="${i}">
      <button class="filter-group-toggle" type="button">
        ${escapeHtml(cat.name)}
        <span class="filter-badge" data-badge="${i}">0</span>
        <span class="filter-arrow">▾</span>
      </button>
      <div class="filter-group-panel">
        ${cat.tags.map(tag =>
          `<button class="filter-chip" type="button" data-tag="${escapeHtml(tag)}" data-cat="${escapeHtml(cat.name)}">${escapeHtml(tag)}</button>`
        ).join('')}
      </div>
    </div>
  `).join('');

  filterContainer.innerHTML = `
    <div class="filter-bar">
      ${barHTML}
      <button class="filter-reset" type="button">${tr('Réinitialiser')}</button>
    </div>
    <div class="filter-active-tags" id="filter-active-tags"></div>
  `;

  // Close panels when clicking outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.filter-group')) {
      filterContainer.querySelectorAll('.filter-group').forEach(g => g.classList.remove('open'));
    }
  });

  // Toggle panel open/close
  filterContainer.querySelectorAll('.filter-group-toggle').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const group = btn.closest('.filter-group');
      const wasOpen = group.classList.contains('open');
      filterContainer.querySelectorAll('.filter-group').forEach(g => g.classList.remove('open'));
      if (!wasOpen) group.classList.toggle('open');
    });
  });

  // Chip click: toggle selection
  filterContainer.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      const tag = chip.dataset.tag;
      const catName = chip.dataset.cat;
      if (selections[catName].has(tag)) {
        selections[catName].delete(tag);
        chip.classList.remove('active');
      } else {
        selections[catName].add(tag);
        chip.classList.add('active');
      }
      updateBadges();
      updateActiveTags();
      applyFilters();
    });
  });

  // Reset button
  filterContainer.querySelector('.filter-reset').addEventListener('click', () => {
    for (const catName of Object.keys(selections)) {
      selections[catName].clear();
    }
    filterContainer.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
    updateBadges();
    updateActiveTags();
    applyFilters();
  });

  function updateBadges() {
    categories.forEach((cat, i) => {
      const badge = filterContainer.querySelector(`[data-badge="${i}"]`);
      const count = selections[cat.name].size;
      badge.textContent = count;
      badge.classList.toggle('visible', count > 0);
    });
  }

  function updateActiveTags() {
    const container = document.getElementById('filter-active-tags');
    const allSelected = [];
    for (const [catName, tags] of Object.entries(selections)) {
      tags.forEach(tag => allSelected.push({ catName, tag }));
    }
    if (allSelected.length === 0) {
      container.innerHTML = '';
      return;
    }
    container.innerHTML = allSelected.map(({ catName, tag }) =>
      `<span class="filter-active-tag" data-cat="${escapeHtml(catName)}" data-tag="${escapeHtml(tag)}">
        ${escapeHtml(tag)} <span class="remove-tag">&times;</span>
      </span>`
    ).join('');
    container.querySelectorAll('.filter-active-tag').forEach(el => {
      el.addEventListener('click', () => {
        const catName = el.dataset.cat;
        const tag = el.dataset.tag;
        selections[catName].delete(tag);
        const chip = filterContainer.querySelector(`.filter-chip[data-tag="${CSS.escape(tag)}"][data-cat="${CSS.escape(catName)}"]`);
        if (chip) chip.classList.remove('active');
        updateBadges();
        updateActiveTags();
        applyFilters();
      });
    });
  }

  function applyFilters() {
    const hasAnySelection = Object.values(selections).some(s => s.size > 0);
    if (!hasAnySelection) {
      cards.forEach(card => { card.style.display = ''; });
      // Reset to default DOM order (by date)
      const parent = grid;
      cards.forEach(card => parent.appendChild(card));
      paginateCards(grid);
      return;
    }

    cards.forEach(card => {
      let visible = true;
      for (const cat of categories) {
        if (selections[cat.name].size === 0) continue;

        let cardValues;
        if (cat.attr) {
          // Structured mode (cards pages)
          if (cat.isArray) {
            cardValues = JSON.parse(card.dataset[cat.attr] || '[]');
          } else {
            const val = card.dataset[cat.attr];
            cardValues = val ? [val] : [];
          }
        } else {
          // Flat tag mode (posts page)
          cardValues = [...card.querySelectorAll('.chips-footer .chip')]
            .map(c => c.textContent.trim().replace(/^#/, ''));
        }

        const match = [...selections[cat.name]].some(v => cardValues.includes(v));
        if (!match) { visible = false; break; }
      }
      card.style.display = visible ? '' : 'none';
    });

    // When filters active: featured cards first among visible ones
    const parent = grid;
    const visible = cards.filter(c => c.style.display !== 'none');
    const featured = visible.filter(c => c.classList.contains('post-featured') || c.classList.contains('featured'));
    const rest = visible.filter(c => !c.classList.contains('post-featured') && !c.classList.contains('featured'));
    const hidden = cards.filter(c => c.style.display === 'none');
    [...featured, ...rest, ...hidden].forEach(card => parent.appendChild(card));
    paginateCards(grid);
  }
}

// ===== Affichage progressif des vignettes =====
const CARDS_STEP = 4;

// Montre les `limit` premières vignettes retenues par les filtres. Les autres
// sont masquées par une classe, `style.display` restant réservé aux filtres.
function paginateCards(grid, limit = CARDS_STEP) {
  if (!grid || !grid.classList.contains('experience-grid')) return;
  let button = grid.parentElement.querySelector('.load-more');
  if (!button) {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'load-more';
    grid.after(button);
  }

  const cards = [...grid.querySelectorAll('.card-tile')];
  const matching = cards.filter(card => card.style.display !== 'none');
  cards.forEach(card => card.classList.remove('is-later'));
  matching.slice(limit).forEach(card => card.classList.add('is-later'));

  const remaining = matching.length - limit;
  button.hidden = remaining <= 0;
  button.textContent = `${tr('Charger plus')} (${remaining})`;
  button.onclick = () => {
    paginateCards(grid, limit + CARDS_STEP);
    // Le focus suit la première vignette apparue (utile au clavier).
    matching[limit].focus({ preventScroll: true });
  };
}

// ===== Chargement dynamique des cartes =====
async function loadCards(page, container) {
  try {
    const res = await fetch(withLang(`${API_BASE}/cards?page=${encodeURIComponent(page)}`));
    const cards = await res.json();

    if (!cards.length) {
      container.innerHTML = `<p class="empty-state">${tr('Aucun contenu pour le moment.')}</p>`;
      return;
    }

    container.innerHTML = sortCards(cards).map(renderCardHtml).join('');

    initCardFilters();
    paginateCards(container);
  } catch {
    container.innerHTML = `<p class="empty-state">${tr('Impossible de charger le contenu.')}</p>`;
  }
}

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  // L'aperçu de l'admin réutilise les fonctions de rendu, sans le reste.
  if (document.body.hasAttribute('data-admin-preview')) return;
  initContactForm();

  const postsGrid = document.getElementById('posts-grid');
  const cardsGrid = document.querySelector('[data-page]');

  if (postsGrid) {
    loadPosts();
  } else if (cardsGrid) {
    loadCards(cardsGrid.dataset.page, cardsGrid);
  } else {
    initCardFilters();
  }
});
