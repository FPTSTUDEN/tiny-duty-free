// Save social posts from social.html as PNGs at the exact post size.
//   node render-social.cjs lamb            4x5, into social/
//   node render-social.cjs all all         every product in every format
//   node render-social.cjs can 9x16 --out C:/some/folder
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { playwright } = require('./browser.cjs');
const root = path.join(__dirname, '..');

(async () => {
  const args = process.argv.slice(2), at = args.indexOf('--out');
  const out = at < 0 ? path.join(root, 'social') : args.splice(at, 2)[1];
  const [product, format = '4x5', ...rest] = args;
  if (!product || !out || rest.length) throw new Error('Usage: node render-social.cjs <product|all> [4x5|1x1|9x16|all] [--out folder]');
  const url = `${pathToFileURL(path.join(root, 'social.html')).href}?export=1`;
  const browser = await playwright().chromium.launch();
  try {
    // The page holds the only list of products and formats.
    const first = await browser.newPage();
    await first.goto(url);
    const valid = await first.evaluate(() => ({ products: Object.keys(PRODUCTS), formats: FORMATS }));
    await first.close();
    const choose = (name, list, what) => { if (name === 'all') return list; if (!list.includes(name)) throw new Error(`Unknown ${what} "${name}". Use one of: ${list.join(', ')}, all`); return [name]; };
    const formats = choose(format, Object.keys(valid.formats), 'format');
    const jobs = choose(product, valid.products, 'product').flatMap((id) => formats.map((f) => [id, f]));
    fs.mkdirSync(out, { recursive: true });
    let bad = 0;
    const work = async () => {
      for (let job; (job = jobs.shift());) {
        const [id, f] = job, [width, height] = valid.formats[f], problems = [];
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
        page.on('requestfailed', (r) => problems.push(`missing ${decodeURI(r.url())}`));
        page.on('pageerror', (e) => problems.push(e.message));
        await page.goto(`${url}#${id}/${f}`);
        await page.waitForFunction((want) => document.documentElement.dataset.ready === want, `${id}/${f}`);
        await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
        const png = await page.screenshot({ path: path.join(out, `${id}-${f}.png`) });
        const w = png.readUInt32BE(16), h = png.readUInt32BE(20); // size as written in the PNG header
        if (w !== width || h !== height) problems.push(`expected ${width}x${height}`);
        if (problems.length) bad++;
        console.log(`${id}-${f}.png: ${w}x${h}${problems.length ? `, PROBLEM ${problems.join('; ')}` : ''}`);
        await page.close();
      }
    };
    await Promise.all([work(), work(), work(), work()]);
    if (bad) throw new Error(`${bad} post(s) had problems`);
  } finally { await browser.close(); }
})().catch((e) => { console.error(e.message); process.exitCode = 1; });
