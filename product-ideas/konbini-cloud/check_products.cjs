// Scans the finished boards and compares them with products.js and backs.js. Changes nothing.
//   node check_products.cjs
// Exits with 1 if anything would be missing or wrong in the shop. publish.py runs it first.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const at = (...p) => path.join(__dirname, ...p), read = (...p) => fs.readFileSync(at(...p), 'utf8');
const { PACKS, SERVICES, KINDS, SHELVES, BACKS } = vm.runInNewContext(`${read('products.js')}\n${read('backs.js')}\n;({ PACKS, SERVICES, KINDS, SHELVES, BACKS })`);
const errors = [], notes = [], bad = (b, t) => errors.push(`${b}: ${t}`);

const names = PACKS.map((p) => p.b);
for (const f of fs.readdirSync(at('boards'))) {
  if (f.endsWith('.html') && !names.includes(f.slice(0, -5))) bad(f.slice(0, -5), 'finished board, but not in PACKS (add it, or move it to drafts/ or archive/)');
}
const pngSize = (f) => { const b = Buffer.alloc(24), fd = fs.openSync(f); fs.readSync(fd, b, 0, 24, 0); fs.closeSync(fd); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
PACKS.forEach((p, i) => {
  if (names.indexOf(p.b) !== i) bad(p.b, 'listed twice');
  for (const k of ['jp', 'en', 'c', 'h', 'w', 'hh', 'k']) if (!p[k]) bad(p.b, `no "${k}"`);
  for (const f of [`boards/${p.b}.html`, `boards/front/${p.b}.html`, `previews/${p.b}.png`, `previews/front/${p.b}.png`]) if (!fs.existsSync(at(f))) bad(p.b, `missing ${f}`);
  if (!SHELVES.some((s) => s.id === p.shelf)) bad(p.b, `no shelf called "${p.shelf}"`);
  if (!BACKS[p.b]) bad(p.b, 'no back in backs.js');
  const s = SERVICES[p.s];
  if (!s) return bad(p.b, `no service called "${p.s}"`);
  const png = at('previews/front', `${p.b}.png`), front = at('boards/front', `${p.b}.html`);
  if (fs.existsSync(png)) { const [w, h] = pngSize(png); if (w !== p.w || h !== p.hh) bad(p.b, `size is ${p.w}x${p.hh} in products.js, but the picture is ${w}x${h}`); }
  if (fs.existsSync(front) && fs.readFileSync(front, 'utf8').includes('<b>有料</b>') !== !!s.price) bad(p.b, s.price ? 'has a price, but its front has no 有料 badge' : 'front says 有料, but its service has no price');
});
for (const [k, s] of Object.entries(SERVICES)) {
  if (!KINDS[s.kind] || !fs.existsSync(at('assets/icons', `${s.kind}.svg`))) bad(k, `kind "${s.kind}" is unknown or has no icon`);
  if (!s.amount === !s.price) bad(k, 'needs either amount (free) or price (paid)');
  if (!PACKS.some((p) => p.s === k)) notes.push(`${k}: service with no pack`);
}
for (const b of Object.keys(BACKS)) if (!names.includes(b)) notes.push(`${b}: back with no pack`);

notes.forEach((t) => console.log(`note   ${t}`));
errors.forEach((t) => console.log(`ERROR  ${t}`));
console.log(`${PACKS.length} packs, ${new Set(PACKS.map((p) => p.s)).size} services, ${errors.length} errors, ${notes.length} notes`);
process.exit(errors.length ? 1 : 0);
