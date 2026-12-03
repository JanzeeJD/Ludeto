// Scaffold a new game: npm run new-game -- <id> "<Title>"
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const [id, ...titleWords] = process.argv.slice(2);
const title = titleWords.join(' ') || (id ?? '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

if (!id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
  console.error('Usage: npm run new-game -- <id> "<Title>"   (id: lowercase letters, digits, dashes)');
  process.exit(1);
}
const dir = path.join(root, 'games', id);
if (existsSync(dir)) {
  console.error(`games/${id} already exists.`);
  process.exit(1);
}

cpSync(path.join(root, 'games', '_template'), dir, { recursive: true });
for (const f of ['index.js', 'style.css']) {
  const p = path.join(dir, f);
  writeFileSync(p, readFileSync(p, 'utf8').replaceAll('__ID__', id).replaceAll('__TITLE__', title));
}

const registry = path.join(root, 'src', 'registry.js');
const marker = '  // @new-games-above';
const src = readFileSync(registry, 'utf8');
if (!src.includes(marker)) {
  console.error('Could not find the @new-games-above marker in src/registry.js; add the entry by hand.');
  process.exit(1);
}
const entry = `  { id: '${id}', title: '${title.replace(/'/g, "\\'")}', emoji: '🎮', category: 'Puzzle', description: 'TODO: one-line description.' },\n`;
writeFileSync(registry, src.replace(marker, entry + marker));

console.log(`Created games/${id}/ and added it to src/registry.js. Open http://localhost:5173/#/play/${id}`);
