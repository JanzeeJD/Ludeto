/**
 * Game registry — the single list of games shown on the home page.
 *
 * Each entry maps to a folder: games/<id>/index.js (+ games/<id>/style.css).
 * Game code is only downloaded when the game is opened (or hovered), so adding
 * games here does not slow down the home page.
 *
 * Fields:
 *   id          folder name and URL slug (#/play/<id>); lowercase letters, digits, dashes
 *   title       display name
 *   emoji       card icon
 *   category    used for the filter chips on the home page
 *   description one short sentence
 */
export const GAMES = [
  { id: 'sudoku', title: 'Sudoku', emoji: '🔢', category: 'Puzzle', description: 'Fill the grid so every row, column and box has 1–9.' },
  { id: 'sliding', title: 'Sliding Tiles', emoji: '🧩', category: 'Puzzle', description: 'Slide the numbered tiles back into order.' },
  { id: 'memory', title: 'Memory Match', emoji: '🃏', category: 'Memory', description: 'Flip cards and find every matching pair.' },
  { id: 'tictactoe', title: 'Tic-Tac-Toe', emoji: '⭕', category: 'Classic', description: 'Three in a row against the CPU or a friend.' },
  // @new-games-above (keep this line: `npm run new-game` inserts entries here)
];
