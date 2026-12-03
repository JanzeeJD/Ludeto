# Ludeto

Static mini-games site. No build step, no dependencies: vanilla HTML/CSS/ES modules.

- Games live in `games/<id>/` (`index.js` exporting `mount(root, ctx)` that returns a cleanup fn, plus `style.css` scoped under `.g-<id>`), registered in `src/registry.js`.
- Scaffold with `npm run new-game -- <id> "<Title>"`. Full contract and rules: README.md "Adding a game".
- Run with `npm start` (http://localhost:5173).
- Keep it lightweight: reuse `src/lib/*` helpers and `src/styles/base.css` tokens; no frameworks or bundlers.
- Must work on phones: test at 375px width, touch input, light and dark themes.
