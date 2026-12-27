// Dedicated, persistent browser for Konbini Cloud image generation.
//   node browser.cjs            open it (or report that it is already open)
//   node browser.cjs status     list open tabs
// Other scripts: const { connect } = require('./browser.cjs')
// The login profile lives outside the repo. Never commit or share it.
const { execSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const PORT = 9333;
const ENDPOINT = `http://127.0.0.1:${PORT}`;
const PROFILE = path.join(process.env.LOCALAPPDATA, 'konbini-cloud-browser');
const START_URL = 'https://pixai.art/';

function playwright() {
  const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
  return require(path.join(root, 'playwright'));
}

async function tabs() {
  try {
    const res = await fetch(`${ENDPOINT}/json/list`);
    return (await res.json()).filter((t) => t.type === 'page');
  } catch {
    return null;
  }
}

async function open() {
  if (await tabs()) return console.log('Already open.');
  fs.mkdirSync(PROFILE, { recursive: true });
  spawn(playwright().chromium.executablePath(), [
    `--user-data-dir=${PROFILE}`,
    `--remote-debugging-port=${PORT}`,
    '--remote-debugging-address=127.0.0.1',
    '--window-size=1400,1000',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank', // a site here makes connectOverCDP hang; navigate after attaching
  ], { detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if ((await tabs())?.length) {
      const { page } = await connect();
      await page.goto(START_URL, { waitUntil: 'domcontentloaded' });
      return console.log(`Open. Profile: ${PROFILE}`);
    }
  }
  throw new Error('Browser did not start within 20 seconds.');
}

// Attach to the open browser. End scripts with process.exit() to detach
// and leave the window open.
async function connect() {
  const browser = await playwright().chromium.connectOverCDP(ENDPOINT, { timeout: 15000 });
  const context = browser.contexts()[0];
  const page = context.pages().find((p) => {
    try { return /(^|\.)pixai\.art$/.test(new URL(p.url()).hostname); } catch { return false; }
  }) ?? context.pages().find((p) => p.url() === 'about:blank') ?? await context.newPage();
  return { browser, context, page };
}

module.exports = { connect, playwright };

if (require.main === module) {
  const run = process.argv[2] === 'status'
    ? async () => {
        const list = await tabs();
        if (!list) return console.log('Not open.');
        for (const t of list) {
          let site = t.url;
          try { const u = new URL(t.url); site = u.origin + u.pathname; } catch {}
          console.log(site);
        }
      }
    : open;
  run().then(() => process.exit(0), (e) => { console.error(e.message); process.exit(1); });
}
