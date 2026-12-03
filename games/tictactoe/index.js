import { h } from '../../src/lib/dom.js';
import { segmented } from '../../src/lib/ui.js';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const MODES = [
  { value: 'easy', label: 'CPU · Easy' },
  { value: 'hard', label: 'CPU · Hard' },
  { value: 'pvp', label: '2 Players' },
];

/** null = game continues; { player: 'X'|'O'|null (draw), line } otherwise */
function outcome(b) {
  for (const line of LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { player: b[a], line };
  }
  return b.every(Boolean) ? { player: null, line: [] } : null;
}

/** Minimax; picks randomly among equally good moves for variety. */
function bestMove(b, me) {
  const opp = me === 'X' ? 'O' : 'X';
  const score = (turn, depth) => {
    const res = outcome(b);
    if (res) return res.player === me ? 10 - depth : res.player ? depth - 10 : 0;
    let best = turn === me ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = turn;
      const s = score(turn === me ? opp : me, depth + 1);
      b[i] = null;
      best = turn === me ? Math.max(best, s) : Math.min(best, s);
    }
    return best;
  };
  let top = -Infinity, moves = [];
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = me;
    const s = score(opp, 1);
    b[i] = null;
    if (s > top) { top = s; moves = [i]; }
    else if (s === top) moves.push(i);
  }
  return moves[(Math.random() * moves.length) | 0];
}

export function mount(root, { store }) {
  let mode = store.get('mode', 'easy');
  let board, turn, result, cpuTimer = 0;
  const scores = store.get('scores', {});

  const statusEl = h('p', { class: 'status', 'aria-live': 'polite' });
  const xName = h('span'), oName = h('span');
  const xScore = h('b'), oScore = h('b'), dScore = h('b');
  const cells = Array.from({ length: 9 }, (_, i) => h('button', { class: 'cell', type: 'button', 'aria-label': `Square ${i + 1}`, onclick: () => humanMove(i) }));
  const modeSeg = segmented(MODES, mode, (v) => {
    mode = v;
    store.set('mode', v);
    newRound();
  }, 'Game mode');

  root.append(
    h('div', { class: 'toolbar' }, modeSeg),
    h('div', { class: 'scoreboard' },
      h('div', { class: 'score x' }, xName, xScore),
      h('div', { class: 'score' }, h('span', null, 'Draws'), dScore),
      h('div', { class: 'score o' }, oName, oScore)),
    h('div', { class: 'board' }, cells),
    statusEl,
    h('div', { class: 'toolbar' },
      h('button', { class: 'btn btn-primary', type: 'button', onclick: newRound }, 'New round'),
      h('button', { class: 'btn', type: 'button', onclick: resetScore }, 'Reset score')),
  );

  const tally = () => (scores[mode] ??= { X: 0, O: 0, D: 0 });
  const vsCpu = () => mode !== 'pvp';

  function newRound() {
    clearTimeout(cpuTimer);
    board = Array(9).fill(null);
    turn = 'X';
    result = null;
    render();
  }

  function resetScore() {
    scores[mode] = { X: 0, O: 0, D: 0 };
    store.set('scores', scores);
    render();
  }

  function play(i) {
    board[i] = turn;
    result = outcome(board);
    if (result) {
      tally()[result.player ?? 'D']++;
      store.set('scores', scores);
    } else {
      turn = turn === 'X' ? 'O' : 'X';
    }
    render();
  }

  function humanMove(i) {
    if (result || board[i] || (vsCpu() && turn === 'O')) return;
    play(i);
    if (!result && vsCpu()) {
      cpuTimer = setTimeout(() => {
        const empty = board.map((v, j) => (v ? -1 : j)).filter((j) => j >= 0);
        const random = mode === 'easy' && Math.random() < 0.55;
        play(random ? empty[(Math.random() * empty.length) | 0] : bestMove(board, 'O'));
      }, 380);
    }
  }

  function render() {
    cells.forEach((el, i) => {
      el.textContent = board[i] ?? '';
      el.className = `cell ${board[i] ? board[i].toLowerCase() : ''} ${result?.line.includes(i) ? 'win' : ''}`;
      el.disabled = !!board[i] || !!result;
    });
    xName.textContent = vsCpu() ? 'You (X)' : 'X';
    oName.textContent = vsCpu() ? 'CPU (O)' : 'O';
    const t = tally();
    xScore.textContent = t.X;
    oScore.textContent = t.O;
    dScore.textContent = t.D;

    let msg;
    if (result) {
      if (!result.player) msg = "It's a draw.";
      else if (!vsCpu()) msg = `${result.player} wins! 🎉`;
      else msg = result.player === 'X' ? 'You win! 🎉' : 'CPU wins this one.';
    } else {
      msg = vsCpu() ? (turn === 'X' ? 'Your turn' : 'CPU is thinking…') : `${turn}'s turn`;
    }
    statusEl.textContent = msg;
  }

  newRound();
  return () => clearTimeout(cpuTimer);
}
