# Ludeto

A fast, lightweight collection of browser mini games: Sudoku, Sliding Tiles, Memory Match and Tic-Tac-Toe so far.

- **No build step, no dependencies.** Plain HTML, CSS and ES modules. Deploy the folder as-is to any static host (GitHub Pages, Netlify, Cloudflare Pages, S3).
- **Fast home page.** Only the shell (~10 KB) loads up front. Each game's JS and CSS are fetched when it is opened, and prefetched when its card is hovered or touched.
- **Mobile-first.** Responsive grid, touch-sized controls, safe-area insets, boards that fit both narrow and short screens, light/dark theme.
- **Scales by convention.** One folder per game plus one line in the registry.

## Run it

```sh
npm start
```

Open http://localhost:5173. The server also prints a LAN address so you can test on your phone. Node 18+ is the only requirement. Any static server works too (e.g. `python -m http.server`).

## Project layout

```
index.html              App shell (top bar + <main>)
src/
  app.js                Hash router, home page, lazy game loader
  registry.js           List of games shown on the home page
  styles/base.css       Design tokens, theme, shared components
  lib/
    dom.js              h(): tiny element builder
    storage.js          createStore(): namespaced localStorage
    timer.js            Timer, formatTime()
    ui.js               showDialog(), segmented(), shuffle()
games/
  <id>/index.js         Game module, exports mount()
  <id>/style.css        Game styles, scoped under .g-<id>
  _template/            Starting point for new games
scripts/
  serve.js              Zero-dependency dev server
  new-game.js           Scaffolds a game from the template
```

## Adding a game

```sh
npm run new-game -- word-ladder "Word Ladder"
```

This copies `games/_template` to `games/word-ladder/` and adds an entry to `src/registry.js`. Then edit the emoji, category and description in the registry and build the game in `games/word-ladder/index.js`.

To do it by hand: create `games/<id>/index.js` and `games/<id>/style.css`, then add `{ id, title, emoji, category, description }` to `GAMES` in `src/registry.js`.

### Game contract

```js
export function mount(root, { store, game }) {
  // render into root (an empty <div class="game-root g-<id>">)
  // store.get(key, fallback) / store.set(key, value) persist per game
  return () => {
    // cleanup: remove document/window listeners, clear timers
  };
}
```

Rules that keep the site fast and conflict-free:

1. **Scope CSS** under `.g-<id>`. Game stylesheets stay loaded after first use.
2. **Clean up** every listener on `document`/`window` and every timer in the returned function.
3. **Size boards** with `width: var(--board-size)`. Set `--reserve` on `.g-<id>` to the vertical space your controls need.
4. **Use the shared pieces** (`.toolbar`, `.stats`, `.btn`, `.btn-primary`, `segmented()`, `showDialog()`, `Timer`) for a consistent look.
5. **Use theme tokens** (`--surface`, `--text`, `--accent`, …) instead of hard-coded colours so dark mode works.
6. **Keep dependencies out.** If a game truly needs a library, import it only inside that game's module so it loads lazily.
