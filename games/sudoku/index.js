import { h } from '../../src/lib/dom.js';
import { Timer, formatTime } from '../../src/lib/timer.js';
import { showDialog, segmented, shuffle } from '../../src/lib/ui.js';

const CLUES = { easy: 38, medium: 31, hard: 26 };
const DIFFS = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

/* ---------- Board geometry ---------- */
const ROW = [], COL = [], BOX = [];
for (let i = 0; i < 81; i++) {
  ROW[i] = (i / 9) | 0;
  COL[i] = i % 9;
  BOX[i] = ((ROW[i] / 3) | 0) * 3 + ((COL[i] / 3) | 0);
}
const PEERS = ROW.map((_, i) => {
  const p = [];
  for (let j = 0; j < 81; j++) if (j !== i && (ROW[j] === ROW[i] || COL[j] === COL[i] || BOX[j] === BOX[i])) p.push(j);
  return p;
});
const PEER_SET = PEERS.map((p) => new Set(p));

const popcount = (m) => {
  let n = 0;
  while (m) { m &= m - 1; n++; }
  return n;
};

/* ---------- Solver / generator ---------- */

/** Backtracking with bitmasks + fewest-candidates heuristic. Stops after `limit` solutions. */
function search(grid, limit, random) {
  const g = grid.slice();
  const rows = new Uint16Array(9), cols = new Uint16Array(9), boxes = new Uint16Array(9);
  for (let i = 0; i < 81; i++) {
    if (g[i]) {
      const b = 1 << g[i];
      rows[ROW[i]] |= b; cols[COL[i]] |= b; boxes[BOX[i]] |= b;
    }
  }
  let count = 0, solution = null;

  const rec = () => {
    let best = -1, bestMask = 0, bestN = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const m = ~(rows[ROW[i]] | cols[COL[i]] | boxes[BOX[i]]) & 0x3fe;
      const n = popcount(m);
      if (n < bestN) {
        best = i; bestMask = m; bestN = n;
        if (n <= 1) break;
      }
    }
    if (best < 0) {
      count++;
      if (!solution) solution = g.slice();
      return count >= limit;
    }
    if (!bestN) return false;
    const r = ROW[best], c = COL[best], x = BOX[best];
    const digits = [];
    for (let d = 1; d <= 9; d++) if (bestMask & (1 << d)) digits.push(d);
    if (random) shuffle(digits);
    for (const d of digits) {
      const b = 1 << d;
      g[best] = d; rows[r] |= b; cols[c] |= b; boxes[x] |= b;
      if (rec()) return true;
      rows[r] &= ~b; cols[c] &= ~b; boxes[x] &= ~b;
    }
    g[best] = 0;
    return false;
  };

  rec();
  return { count, solution };
}

/** Random full grid, then remove clues while the solution stays unique. */
function generate(diff) {
  const { solution } = search(Array(81).fill(0), 1, true);
  const puzzle = solution.slice();
  let clues = 81;
  for (const i of shuffle([...Array(81).keys()])) {
    if (clues <= CLUES[diff]) break;
    const v = puzzle[i];
    puzzle[i] = 0;
    if (search(puzzle, 2, false).count === 1) clues--;
    else puzzle[i] = v;
  }
  return { puzzle, solution };
}

/* ---------- Game ---------- */

export function mount(root, { store }) {
  let st = store.get('state'); // { diff, puzzle, solution, values, notes, elapsed, done }
  let sel = -1, notesMode = false, history = [], alive = true;

  const timeEl = h('b', null, '0:00');
  const bestEl = h('b', null, '—');
  const timer = new Timer((ms) => (timeEl.textContent = formatTime(ms)));

  const diffSeg = segmented(DIFFS, st?.diff ?? 'easy', (d) => requestNewGame(d), 'Difficulty');
  const board = h('div', { class: 'board', role: 'grid', 'aria-label': 'Sudoku board' });
  const cells = ROW.map((_, i) => {
    const cls = ['cell'];
    if (COL[i] % 3 === 2 && COL[i] < 8) cls.push('br');
    if (ROW[i] % 3 === 2 && ROW[i] < 8) cls.push('bb');
    return h('button', { class: cls.join(' '), type: 'button', 'aria-label': `Row ${ROW[i] + 1}, column ${COL[i] + 1}`, onclick: () => select(i) });
  });
  board.append(...cells);

  const padBtns = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => h('button', { class: 'btn', type: 'button', onclick: () => input(d) }, String(d)));
  const notesBtn = h('button', { class: 'btn', type: 'button', 'aria-pressed': 'false', onclick: toggleNotes }, '✎ Notes');

  root.append(
    h('div', { class: 'toolbar' }, diffSeg, h('button', { class: 'btn btn-primary', type: 'button', onclick: () => requestNewGame(st?.diff ?? 'easy') }, 'New game')),
    h('div', { class: 'stats' }, h('span', null, 'Time ', timeEl), h('span', null, 'Best ', bestEl)),
    board,
    h('div', { class: 'pad' }, padBtns),
    h(
      'div',
      { class: 'actions' },
      h('button', { class: 'btn', type: 'button', onclick: undo }, '↶ Undo'),
      h('button', { class: 'btn', type: 'button', onclick: erase }, '⌫ Erase'),
      notesBtn,
      h('button', { class: 'btn', type: 'button', onclick: hint }, '💡 Hint'),
    ),
  );

  function save() {
    if (!st) return;
    st.elapsed = timer.elapsed;
    store.set('state', st);
  }

  function render() {
    if (!st) return;
    const selV = sel >= 0 ? st.values[sel] : 0;
    const counts = Array(10).fill(0);
    st.values.forEach((v) => counts[v]++);

    cells.forEach((el, i) => {
      const v = st.values[i];
      el.classList.toggle('given', !!st.puzzle[i]);
      el.classList.toggle('sel', i === sel);
      el.classList.toggle('peer', sel >= 0 && PEER_SET[sel].has(i));
      el.classList.toggle('same', !!selV && v === selV && i !== sel);
      el.classList.toggle('conflict', !!v && PEERS[i].some((j) => st.values[j] === v));
      if (v) el.textContent = v;
      else if (st.notes[i]) {
        el.replaceChildren(h('span', { class: 'notes' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => h('span', null, st.notes[i] & (1 << d) ? d : ''))));
      } else el.textContent = '';
    });
    padBtns.forEach((b, k) => b.classList.toggle('used-up', counts[k + 1] >= 9));
    notesBtn.setAttribute('aria-pressed', String(notesMode));
    board.classList.toggle('done', st.done);
    const best = store.get('best', {})[st.diff];
    bestEl.textContent = best ? formatTime(best) : '—';
  }

  function select(i) {
    sel = i;
    render();
  }

  function toggleNotes() {
    notesMode = !notesMode;
    render();
  }

  function record(indices) {
    history.push(indices.map((j) => [j, st.values[j], st.notes[j]]));
    if (history.length > 300) history.shift();
  }

  function commit() {
    save();
    render();
    checkWin();
  }

  function place(i, d) {
    const bit = 1 << d;
    const affected = d ? [i, ...PEERS[i].filter((j) => st.notes[j] & bit)] : [i];
    record(affected);
    st.values[i] = d;
    st.notes[i] = 0;
    if (d) for (const j of affected) st.notes[j] &= ~bit; // clear that pencil mark from peers
    commit();
  }

  function input(d) {
    if (!st || st.done || sel < 0 || st.puzzle[sel]) return;
    if (notesMode) {
      if (st.values[sel]) return;
      record([sel]);
      st.notes[sel] ^= 1 << d;
      commit();
    } else {
      place(sel, st.values[sel] === d ? 0 : d);
    }
  }

  function erase() {
    if (!st || st.done || sel < 0 || st.puzzle[sel]) return;
    if (!st.values[sel] && !st.notes[sel]) return;
    record([sel]);
    st.values[sel] = 0;
    st.notes[sel] = 0;
    commit();
  }

  function undo() {
    if (!st || st.done || !history.length) return;
    for (const [j, v, n] of history.pop()) {
      st.values[j] = v;
      st.notes[j] = n;
    }
    save();
    render();
  }

  function hint() {
    if (!st || st.done) return;
    let i = sel >= 0 && !st.puzzle[sel] && st.values[sel] !== st.solution[sel] ? sel : -1;
    if (i < 0) {
      const open = [];
      for (let j = 0; j < 81; j++) if (st.values[j] !== st.solution[j]) open.push(j);
      if (!open.length) return;
      i = open[(Math.random() * open.length) | 0];
    }
    sel = i;
    place(i, st.solution[i]);
  }

  function checkWin() {
    if (st.done || !st.values.every((v, i) => v === st.solution[i])) return;
    st.done = true;
    timer.stop();
    const best = store.get('best', {});
    const isBest = !best[st.diff] || timer.elapsed < best[st.diff];
    if (isBest) {
      best[st.diff] = timer.elapsed;
      store.set('best', best);
    }
    save();
    render();
    showDialog({
      title: 'Solved! 🎉',
      message: `${DIFFS.find((d) => d.value === st.diff).label} puzzle in ${formatTime(timer.elapsed)}${isBest ? ' — a new best!' : ''}`,
      actions: [{ label: 'Close' }, { label: 'New game', primary: true, onClick: () => startGame(st.diff) }],
    });
  }

  function startGame(diff) {
    diffSeg.set(diff);
    board.classList.add('busy');
    setTimeout(() => {
      if (!alive) return;
      const { puzzle, solution } = generate(diff);
      st = { diff, puzzle, solution, values: puzzle.slice(), notes: Array(81).fill(0), elapsed: 0, done: false };
      history = [];
      sel = -1;
      board.classList.remove('busy');
      timer.reset(0);
      timer.start();
      save();
      render();
    }, 30);
  }

  function requestNewGame(diff) {
    const inProgress = st && !st.done && st.values.some((v, i) => v && !st.puzzle[i]);
    if (!inProgress) return startGame(diff);
    const revert = () => diffSeg.set(st.diff);
    showDialog({
      title: 'Start a new game?',
      message: 'Your progress on this puzzle will be lost.',
      onDismiss: revert,
      actions: [{ label: 'Cancel', onClick: revert }, { label: 'New game', primary: true, onClick: () => startGame(diff) }],
    });
  }

  const onKey = (e) => {
    if (!st || document.querySelector('dialog[open]')) return;
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    else if (e.ctrlKey || e.metaKey || e.altKey) return;
    else if (/^[1-9]$/.test(k)) input(+k);
    else if (k === 'Backspace' || k === 'Delete' || k === '0') erase();
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k.startsWith('Arrow')) {
      e.preventDefault();
      if (sel < 0) sel = 0;
      else {
        const r = (ROW[sel] + (k === 'ArrowDown') - (k === 'ArrowUp') + 9) % 9;
        const c = (COL[sel] + (k === 'ArrowRight') - (k === 'ArrowLeft') + 9) % 9;
        sel = r * 9 + c;
      }
      render();
    }
  };
  const onVis = () => {
    if (document.hidden) { timer.stop(); save(); }
    else if (st && !st.done) timer.start();
  };
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVis);

  if (st?.puzzle) {
    timer.reset(st.elapsed || 0);
    if (!st.done) timer.start();
    render();
  } else {
    startGame(store.get('state')?.diff ?? 'easy');
  }

  return () => {
    alive = false;
    save();
    timer.stop();
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
  };
}
