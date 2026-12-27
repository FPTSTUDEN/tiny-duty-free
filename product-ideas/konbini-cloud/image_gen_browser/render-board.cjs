// Re-render board previews at the board's own size.
//   node render-board.cjs 05-anime-drink 08d-runner-warmer
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { playwright } = require('./browser.cjs');
const root = path.join(__dirname, '..');

(async () => {
  const names = process.argv.slice(2);
  if (!names.length) throw new Error('Usage: node render-board.cjs <board name> [more names]');
  const browser = await playwright().chromium.launch();
  await Promise.all(names.map(async (name) => {
    const page = await browser.newPage({ viewport: { width: 1000, height: 1000 } });
    const missing = [];
    page.on('requestfailed', (r) => missing.push(r.url()));
    await page.goto(pathToFileURL(path.join(root, 'boards', `${name}.html`)).href);
    await page.evaluate(() => document.fonts.ready);
    const size = await page.evaluate(() => { const b = document.querySelector('body > div'); return { width: b.offsetWidth, height: b.offsetHeight }; });
    await page.setViewportSize(size);
    await page.screenshot({ path: path.join(root, 'previews', `${name}.png`) });
    console.log(`${name}: ${size.width}x${size.height}${missing.length ? `, MISSING ${missing.join(', ')}` : ''}`);
  }));
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
