import { h } from '../../src/lib/dom.js';
import { Timer, formatTime } from '../../src/lib/timer.js';
import { showDialog, segmented } from '../../src/lib/ui.js';

const SIZES = [3, 4, 5].map((n) => ({ value: n, label: `${n}×${n}` }));

const isSolved = (t) => t.every((v, i) => v === (i + 1) % t.length);

function neighbors(p, n) {
  const r = (p / n) | 0, c = p % n, out = [];
  if (r > 0) out.push(p - n);
  if (r < n - 1) out.push(p + n);
  if (c > 0) out.push(p - 1);
  if (c < n - 1) out.push(p + 1);
  return out;
}

/** Scramble by random legal moves from the solved state, so it is always solvable. */
function scramble(n) {
  const t = Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n));
  let blank = n * n - 1, prev = -1;
  for (let k = 0; k < n * n * 30; k++) {
    const opts = neighbors(blank, n).filter((p) => p !== prev);
    const p = opts[(Math.random() * opts.length) | 0];
    t[blank] = t[p];
    t[p] = 0;
    prev = blank;
    blank = p;
  }
  return isSolved(t) ? scramble(n) : t;
}

export function mount(root, { store }) {
  let n, tiles, moves, done, tileEls;

  const movesEl = h('b', null, '0');
  const timeEl = h('b', null, '0:00');
  const bestEl = h('b', null, '—');
  const timer = new Timer((ms) => (timeEl.textContent = formatTime(ms)));
  const sizeSeg = segmented(SIZES, store.get('size', 4), (v) => newGame(v), 'Board size');
  const inner = h('div', { class: 'inner' });
  const board = h('div', { class: 'board' }, inner);

  root.append(
    h('div', { class: 'toolbar' }, sizeSeg, h('button', { class: 'btn btn-primary', type: 'button', onclick: () => newGame(n) }, 'Shuffle')),
    h('div', { class: 'stats' }, h('span', null, 'Moves ', movesEl), h('span', null, 'Time ', timeEl), h('span', null, 'Best ', bestEl)),
    board,
    h('p', { class: 'hint-text' }, 'Tap a tile in line with the gap to slide it. Arrow keys work too.'),
  );

  function newGame(size) {
    n = size;
    store.set('size', n);
    sizeSeg.set(n);
    tiles = scramble(n);
    moves = 0;
    done = false;
    timer.reset(0);
    board.style.setProperty('--n', n);
    board.classList.remove('solved');
    tileEls = [null];
    for (let v = 1; v < n * n; v++) {
      tileEls.push(h('button', { class: 'tile', type: 'button', onclick: () => slide(tiles.indexOf(v)) }, String(v)));
    }
    inner.replaceChildren(...tileEls.slice(1));
    render();
  }

  function render() {
    tiles.forEach((v, p) => {
      if (!v) return;
      const el = tileEls[v];
      el.style.transform = `translate(${(p % n) * 100}%, ${((p / n) | 0) * 100}%)`;
      el.classList.toggle('home', v === p + 1);
    });
    movesEl.textContent = moves;
    const best = store.get('best', {})[n];
    bestEl.textContent = best ? `${best.moves} · ${formatTime(best.time)}` : '—';
  }

  /** Slide the tile at position p (and any tiles between it and the gap). */
  function slide(p) {
    if (done) return;
    const b = tiles.indexOf(0);
    let step;
    if (((p / n) | 0) === ((b / n) | 0)) step = p > b ? 1 : -1;
    else if (p % n === b % n) step = p > b ? n : -n;
    else return;
    for (let q = b; q !== p; q += step) {
      tiles[q] = tiles[q + step];
      moves++;
    }
    tiles[p] = 0;
    if (!timer.running) timer.start();
    render();
    if (isSolved(tiles)) win();
  }

  function win() {
    done = true;
    timer.stop();
    board.classList.add('solved');
    const all = store.get('best', {});
    const prev = all[n];
    const time = timer.elapsed;
    const isBest = !prev || moves < prev.moves || time < prev.time;
    all[n] = { moves: Math.min(moves, prev?.moves ?? Infinity), time: Math.min(time, prev?.time ?? Infinity) };
    store.set('best', all);
    render();
    showDialog({
      title: 'Solved! 🎉',
      message: `${moves} moves in ${formatTime(time)}${isBest ? ' — a new best!' : ''}`,
      actions: [{ label: 'Close' }, { label: 'Play again', primary: true, onClick: () => newGame(n) }],
    });
  }

  const onKey = (e) => {
    if (done || document.querySelector('dialog[open]')) return;
    const b = tiles.indexOf(0), r = (b / n) | 0, c = b % n;
    const target = { ArrowUp: r < n - 1 ? b + n : -1, ArrowDown: r > 0 ? b - n : -1, ArrowLeft: c < n - 1 ? b + 1 : -1, ArrowRight: c > 0 ? b - 1 : -1 }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    if (target >= 0) slide(target);
  };
  const onVis = () => {
    if (document.hidden) timer.stop();
    else if (moves > 0 && !done) timer.start();
  };
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVis);

  newGame(store.get('size', 4));

  return () => {
    timer.stop();
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
  };
}
