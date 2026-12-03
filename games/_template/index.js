/**
 * __TITLE__
 *
 * Game module contract (see README "Adding a game"):
 *   export function mount(root, ctx) { ...; return cleanup }
 *
 *   root      an empty <div class="game-root g-__ID__"> to render into
 *   ctx.store namespaced localStorage: get(key, fallback), set(key, value), remove(key)
 *   ctx.game  this game's registry entry ({ id, title, ... })
 *
 *   Return a cleanup function that removes document/window listeners and
 *   clears timers. It runs when the player leaves the game.
 *
 * Shared helpers: src/lib/dom.js (h), src/lib/ui.js (showDialog, segmented, shuffle),
 * src/lib/timer.js (Timer, formatTime). Shared classes: .toolbar, .stats, .btn,
 * .btn-primary, .hint-text, and the --board-size CSS variable.
 */
import { h } from '../../src/lib/dom.js';

export function mount(root, { store }) {
  let clicks = store.get('clicks', 0);
  const countEl = h('b', null, String(clicks));

  root.append(
    h('div', { class: 'stats' }, h('span', null, 'Clicks ', countEl)),
    h('div', { class: 'board' },
      h('button', {
        class: 'btn btn-primary',
        type: 'button',
        onclick: () => {
          clicks++;
          store.set('clicks', clicks);
          countEl.textContent = clicks;
        },
      }, 'Click me')),
    h('p', { class: 'hint-text' }, 'Replace this with your game.'),
  );

  const onKey = (e) => {};
  document.addEventListener('keydown', onKey);

  return () => {
    document.removeEventListener('keydown', onKey);
  };
}
