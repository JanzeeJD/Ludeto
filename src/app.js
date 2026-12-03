import { GAMES } from './registry.js';
import { h } from './lib/dom.js';
import { createStore } from './lib/storage.js';
import { segmented } from './lib/ui.js';

const SITE_NAME = 'Ludeto';
const app = document.getElementById('app');
const homeLink = document.getElementById('home-link');
const backLink = document.getElementById('back-link');
const titleEl = document.getElementById('page-title');
const appStore = createStore('app');

let cleanup = null; // teardown for the currently mounted game
let navToken = 0; // guards against out-of-order async loads

/* ---------- Theme ---------- */

document.getElementById('theme-toggle').addEventListener('click', () => {
  const root = document.documentElement;
  const current = root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = current === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  appStore.set('theme', next);
});

/* ---------- Lazy loading ---------- */

const cssLoads = new Map();
function loadCSS(id) {
  if (!cssLoads.has(id)) {
    cssLoads.set(
      id,
      new Promise((resolve) => {
        const link = h('link', { rel: 'stylesheet', href: `games/${id}/style.css` });
        link.onload = link.onerror = resolve; // never block a game on missing CSS
        document.head.append(link);
      }),
    );
  }
  return cssLoads.get(id);
}

const loadModule = (id) => import(`../games/${id}/index.js`);

const prefetched = new Set();
function prefetch(id) {
  if (prefetched.has(id)) return;
  prefetched.add(id);
  loadModule(id).catch(() => prefetched.delete(id));
  loadCSS(id);
}

/* ---------- Views ---------- */

function setChrome(title) {
  homeLink.hidden = !!title;
  backLink.hidden = !title;
  titleEl.textContent = title || '';
  document.title = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
}

function teardown() {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  try {
    cleanup?.();
  } catch (e) {
    console.error(e);
  }
  cleanup = null;
}

function gameCard(game) {
  const warm = () => prefetch(game.id);
  return h(
    'a',
    {
      class: 'game-card',
      href: `#/play/${game.id}`,
      onpointerenter: warm,
      onfocus: warm,
      ontouchstart: warm,
    },
    h('span', { class: 'game-emoji', 'aria-hidden': 'true' }, game.emoji),
    h('span', { class: 'game-title' }, game.title),
    h('span', { class: 'game-desc' }, game.description),
    h('span', { class: 'game-tag' }, game.category),
  );
}

let homeState = { q: '', cat: 'All' };

function showHome() {
  setChrome(null);
  const categories = ['All', ...new Set(GAMES.map((g) => g.category))];
  const grid = h('div', { class: 'game-grid' });
  const empty = h('p', { class: 'empty', hidden: true }, 'No games match your search.');

  const draw = () => {
    const q = homeState.q.toLowerCase();
    const list = GAMES.filter(
      (g) =>
        (homeState.cat === 'All' || g.category === homeState.cat) &&
        `${g.title} ${g.description} ${g.category}`.toLowerCase().includes(q),
    );
    grid.replaceChildren(...list.map(gameCard));
    empty.hidden = list.length > 0;
  };

  const search = h('input', {
    type: 'search',
    class: 'search',
    placeholder: `Search ${GAMES.length} games…`,
    'aria-label': 'Search games',
    value: homeState.q,
    oninput: (e) => {
      homeState.q = e.target.value.trim();
      draw();
    },
  });
  const chips = segmented(
    categories.map((c) => ({ value: c, label: c })),
    homeState.cat,
    (c) => {
      homeState.cat = c;
      draw();
    },
    'Filter by category',
  );
  chips.classList.add('chips');

  app.replaceChildren(h('section', { class: 'home' }, h('div', { class: 'home-controls' }, search, chips), grid, empty));
  draw();
}

async function showGame(id) {
  const game = GAMES.find((g) => g.id === id);
  if (!game) return showNotFound();

  const token = ++navToken;
  setChrome(game.title);
  app.replaceChildren(h('p', { class: 'loading' }, 'Loading…'));

  try {
    const [mod] = await Promise.all([loadModule(id), loadCSS(id)]);
    if (token !== navToken) return; // user navigated away while loading
    const root = h('div', { class: `game-root g-${id}` });
    app.replaceChildren(root);
    const ret = mod.mount(root, { store: createStore(`game:${id}`), game });
    cleanup = typeof ret === 'function' ? ret : null;
    appStore.set('lastPlayed', id);
  } catch (err) {
    if (token !== navToken) return;
    console.error(err);
    app.replaceChildren(
      h(
        'div',
        { class: 'message' },
        h('p', null, 'Could not load this game.'),
        h('button', { class: 'btn', type: 'button', onclick: route }, 'Try again'),
      ),
    );
  }
}

function showNotFound() {
  setChrome('Not found');
  app.replaceChildren(
    h('div', { class: 'message' }, h('p', null, 'That game does not exist.'), h('a', { class: 'btn', href: '#/' }, 'All games')),
  );
}

/* ---------- Router (hash based: works on any static host) ---------- */

function route() {
  teardown();
  navToken++;
  window.scrollTo(0, 0);
  const path = location.hash.slice(1) || '/';
  const match = path.match(/^\/play\/([\w-]+)\/?$/);
  if (match) showGame(match[1]);
  else if (path === '/' || path === '') showHome();
  else showNotFound();
}

window.addEventListener('hashchange', route);
route();
