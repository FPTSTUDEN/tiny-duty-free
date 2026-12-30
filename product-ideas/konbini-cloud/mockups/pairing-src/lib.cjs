// opens the test browser. p.errs collects page errors, failed files and any request that is not a local file
const load = () => { for (const m of ['playwright', 'playwright-core']) try { return require(m); } catch {} return require(require('path').join(require('child_process').execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright')); };
const m = module.exports = {
  async open(o = {}) {
    const b = m.b ??= await load().chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), c = await b.newContext({ viewport: { width: 1280, height: 800 }, ...o }), p = await c.newPage(); p.errs = [];
    p.on('pageerror', (e) => p.errs.push(String(e))); p.on('console', (x) => x.type() === 'error' && p.errs.push(x.text())); p.on('requestfailed', (r) => p.errs.push('fail ' + r.url())); p.on('request', (r) => { if (!/^(file|data):/.test(r.url())) p.errs.push('net ' + r.url()); });
    return p;
  },
  async end() { await Promise.race([m.b.close().catch(() => {}), new Promise((r) => setTimeout(r, 4000))]); process.exit(0); },
};
