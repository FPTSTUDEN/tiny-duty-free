// Redraw assets/konbini-cloud-inventor-patches.png after editing the .svg next to it.
//   node image_gen_browser/render-patches.cjs
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { playwright } = require('./browser.cjs');
const file = path.join(__dirname, '../assets/konbini-cloud-inventor-patches');

(async () => {
  const browser = await playwright().chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1027, height: 1457 } });
  await page.goto(pathToFileURL(`${file}.svg`).href);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${file}.png`, omitBackground: true });
  await browser.close();
  console.log(`Saved ${path.basename(file)}.png`);
})().catch((e) => { console.error(e.message); process.exit(1); });
