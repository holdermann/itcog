// One-command media localization:  node scripts/localize-media.mjs
// 1. Looks for downloaded originals in src/assets/uploads/ or public/uploads/
// 2. Ensures they live in public/uploads/ (served as /uploads/...)
// 3. Rewrites every content file from the old WP host to local /uploads/ paths
// 4. Reports any referenced image that is still missing on disk
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync, cpSync, statSync } from 'node:fs';
import { join } from 'node:path';

const OLD = 'https://inthecompanyofguides.com/wp-content/uploads/';
const SRC_STAGE = 'src/assets/uploads';
const PUB = 'public/uploads';

if (existsSync(SRC_STAGE) && statSync(SRC_STAGE).isDirectory()) {
  mkdirSync(PUB, { recursive: true });
  cpSync(SRC_STAGE, PUB, { recursive: true });
  console.log(`copied ${SRC_STAGE} -> ${PUB}`);
}

const walk = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);

let files = 0, swaps = 0;
const referenced = new Set();
for (const f of walk('src/content').filter(f => f.endsWith('.md'))) {
  const before = readFileSync(f, 'utf8');
  const after = before.replaceAll(OLD, '/uploads/');
  for (const m of after.matchAll(/\/uploads\/([^\s"')\]]+)/g)) referenced.add(m[1]);
  if (after !== before) {
    writeFileSync(f, after);
    files++; swaps += (before.split(OLD).length - 1);
  }
}
console.log(`rewrote ${swaps} URLs across ${files} content files`);

const missing = [...referenced].filter(p => !existsSync(join(PUB, p)));
if (missing.length) {
  console.log(`\nWARNING — ${missing.length} referenced files not found in ${PUB}:`);
  missing.slice(0, 20).forEach(m => console.log('  missing:', m));
  if (missing.length > 20) console.log(`  ...and ${missing.length - 20} more`);
  console.log('Place them (SiteGround uploads zip or download-itcog-media.sh), then re-run.');
} else {
  console.log('all referenced media present locally — old-host dependency removed ✓');
}
