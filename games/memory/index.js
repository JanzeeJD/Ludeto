import { h } from '../../src/lib/dom.js';
import { Timer, formatTime } from '../../src/lib/timer.js';
import { showDialog, segmented, shuffle } from '../../src/lib/ui.js';

const SYMBOLS = ['🍎', '🍋', '🍇', '🍓', '🍒', '🥝', '🍍', '🥥', '🍑', '🍉', '🥕', '🌽', '🍄', '🌵', '🌻', '🌙', '⭐', '🔥', '💎', '🎈', '🎲', '🎧', '🚀', '🐙'];
const SIZES = [
  { value: '4x4', label: '4×4', cols: 4, pairs: 8 },
  { value: '5x4', label: '5×4', cols: 5, pairs: 10 },
  { value: '6x6', label: '6×6', cols: 6, pairs: 18 },
];

export function mount(root, { store }) {
  let size, deck, cards, first, lock, moves, matched, done, wait = 0;

  const movesEl = h('b', null, '0');
  const timeEl = h('b', null, '0:00');
  const bestEl = h('b', null, '—');
  const timer = new Timer((ms) => (timeEl.textContent = formatTime(ms)));
  const sizeSeg = segmented(SIZES, store.get('size', '4x4'), (v) => newGame(v), 'Board size');
  const board = h('div', { class: 'board' });

  root.append(
    h('div', { class: 'toolbar' }, sizeSeg, h('button', { class: 'btn btn-primary', type: 'button', onclick: () => newGame(size.value) }, 'New game')),
    h('div', { class: 'stats' }, h('span', null, 'Moves ', movesEl), h('span', null, 'Time ', timeEl), h('span', null, 'Best ', bestEl)),
    board,
  );

  function newGame(value) {
    clearTimeout(wait);
    size = SIZES.find((s) => s.value === value) ?? SIZES[0];
    store.set('size', size.value);
    sizeSeg.set(size.value);
    const picks = shuffle(SYMBOLS.slice()).slice(0, size.pairs);
    deck = shuffle([...picks, ...picks]);
    first = -1;
    lock = false;
    done = false;
    moves = 0;
    matched = 0;
    timer.reset(0);
    board.style.setProperty('--cols', size.cols);
    cards = deck.map((sym, i) =>
      h(
        'button',
        { class: 'card', type: 'button', 'aria-label': 'Hidden card', onclick: () => flip(i) },
        h('span', { class: 'inner' }, h('span', { class: 'face front' }), h('span', { class: 'face back' }, sym)),
      ),
    );
    board.replaceChildren(...cards);
    updateStats();
  }

  function updateStats() {
    movesEl.textContent = moves;
    const best = store.get('best', {})[size.value];
    bestEl.textContent = best ? `${best.moves} · ${formatTime(best.time)}` : '—';
  }

  const show = (i, up) => {
    cards[i].classList.toggle('flipped', up);
    cards[i].setAttribute('aria-label', up ? deck[i] : 'Hidden card');
  };

  function flip(i) {
    if (lock || done || cards[i].classList.contains('flipped')) return;
    if (!timer.running) timer.start();
    show(i, true);
    if (first < 0) {
      first = i;
      return;
    }
    const a = first;
    first = -1;
    moves++;
    if (deck[a] === deck[i]) {
      cards[a].classList.add('matched');
      cards[i].classList.add('matched');
      if (++matched === size.pairs) win();
    } else {
      lock = true;
      wait = setTimeout(() => {
        show(a, false);
        show(i, false);
        lock = false;
      }, 800);
    }
    updateStats();
  }

  function win() {
    done = true;
    timer.stop();
    const all = store.get('best', {});
    const prev = all[size.value];
    const time = timer.elapsed;
    const isBest = !prev || moves < prev.moves || time < prev.time;
    all[size.value] = { moves: Math.min(moves, prev?.moves ?? Infinity), time: Math.min(time, prev?.time ?? Infinity) };
    store.set('best', all);
    updateStats();
    showDialog({
      title: 'All pairs found! 🎉',
      message: `${moves} moves in ${formatTime(time)}${isBest ? ' — a new best!' : ''}`,
      actions: [{ label: 'Close' }, { label: 'Play again', primary: true, onClick: () => newGame(size.value) }],
    });
  }

  const onVis = () => {
    if (document.hidden) timer.stop();
    else if (moves > 0 && !done) timer.start();
  };
  document.addEventListener('visibilitychange', onVis);

  newGame(store.get('size', '4x4'));

  return () => {
    clearTimeout(wait);
    timer.stop();
    document.removeEventListener('visibilitychange', onVis);
  };
}
