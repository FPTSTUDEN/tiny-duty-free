// Fill a prompt file into PixAI's form, check everything, and optionally generate ONCE.
//   node generate.cjs ../image_gen_prompts/foo.txt 3:4          dry run: fill and report
//   node generate.cjs ../image_gen_prompts/foo.txt 3:4 --go     also click Generate (spends credits: ask the user first)
//   --max 2200   refuse if the price is higher (default 2200)
// Needs a tab whose form already has the LoRAs loaded (use "Reuse parameters" on an earlier set).
// Only replaces a form that is holding one of our own saved prompts.
const fs = require('node:fs');
const path = require('node:path');
const { tabs, attach, sleep } = require('./page.cjs');

const MODEL = '2088487252071792482'; // Tsubaki 3.5 Flash
const LORAS = ['whimsical style', 'knx | ꒰ 𝗠𝗼𝗰𝗵é ꒱']; // the second was called "knx ART STYLE — 007" until late December 2026
const RATIOS = ['3:5', '1:1', '9:16', '3:4'];
const [file, ratio, ...flags] = process.argv.slice(2);
const go = flags.includes('--go');
const max = flags.includes('--max') ? Number(flags[flags.indexOf('--max') + 1]) : 2200;

const flat = (t) => t.replace(/\s+/g, ' ').trim();
const body = (f) => flat(fs.readFileSync(f, 'utf8').split(/\r?\n/).slice(3).join(' ')); // skip title, ratio, blank

const read = () => {
  const box = document.querySelector('[contenteditable=true]');
  if (!box) return null;
  const copy = box.cloneNode(true);
  copy.querySelectorAll('[contenteditable=false]').forEach((e) => e.remove());
  const gen = [...document.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0 && /^Generate[\d,]+$/.test(b.innerText.replace(/\s/g, '')));
  return {
    prompt: copy.textContent.replace(/\s+/g, ' ').trim(),
    loras: [...box.querySelectorAll('[data-slot=chip-label]')].map((e) => e.innerText),
    price: gen.length === 1 && !gen[0].disabled ? Number(gen[0].innerText.replace(/\D/g, '')) : null,
    low: [...document.querySelectorAll('button[role=combobox]')].some((b) => b.innerText.includes('Low Priority')),
    set: [...document.querySelectorAll('input[type=radio]:checked')].map((e) => e.value),
    balance: Number((document.body.innerText.slice(0, 40).replace(/\s/g, '').match(/^\d{1,3}(,\d{3})*/) ?? [''])[0].replace(/,/g, '')),
    queued: [...document.querySelectorAll('[role=status]')].filter((e) => e.innerText.includes('Queued')).length,
  };
};

(async () => {
  if (!file || !RATIOS.includes(ratio) || !(max > 0)) throw new Error('Usage: node generate.cjs <prompt.txt> <3:5|1:1|9:16|3:4> [--max N] [--go]');
  const text = body(file);
  const dir = path.dirname(path.resolve(file));
  const ours = fs.readdirSync(dir).filter((f) => f.endsWith('.txt') && f !== 'README.txt').map((f) => body(path.join(dir, f)));

  let page, state;
  for (const tab of await tabs()) {
    const p = await attach(tab);
    const s = await p.run(read);
    if (s && ours.includes(s.prompt) && LORAS.every((l) => s.loras.some((x) => x.includes(l)))) { page = p; state = s; break; }
  }
  if (!page) throw new Error('No tab holds one of our prompts with both LoRAs. Left every form alone.');

  if (state.prompt !== text) {
    await page.run(() => {
      const box = document.querySelector('[contenteditable=true]');
      box.focus();
      const r = document.createRange();
      r.setStart(box.firstElementChild, 0);
      r.setEndBefore(box.querySelector('[contenteditable=false]'));
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    });
    await sleep(300);
    await page.send('Input.insertText', { text: `${text} ` });
    await sleep(1500);
  }

  for (let i = 0; i < 4 && !(state = await page.run(read)).set.includes(ratio); i++) {
    const spot = await page.run((v, n) => {
      const row = [...document.querySelectorAll('input[type=radio]')].find((e) => e.value === v).parentElement;
      row.scrollIntoView({ block: 'center' });
      const r = row.getBoundingClientRect();
      const x = r.left + r.width * (n + 0.5) / 4, y = r.top + r.height / 2;
      let hit = document.elementFromPoint(x, y);
      for (let k = 0; k < 4 && hit && !hit.textContent.trim(); k++) hit = hit.parentElement;
      return { x, y, hit: hit?.textContent.trim() };
    }, ratio, RATIOS.indexOf(ratio));
    if (spot.hit !== ratio) throw new Error('The ratio control is covered. Collapse the promo pop-up and retry.');
    await page.click(spot.x, spot.y);
    await sleep(3000);
  }

  let bad;
  for (let i = 0; i < 8; i++) {
    state = await page.run(read);
    bad = Object.entries({
      prompt: state.prompt === text,
      loras: state.loras.length === LORAS.length && LORAS.every((l) => state.loras.some((x) => x.includes(l))),
      model: state.set.includes(MODEL), images: state.set.includes('4'), ratio: state.set.includes(ratio), size: state.set.includes('XL'),
      speed: state.low, price: state.price > 0 && state.price <= max,
    }).filter(([, ok]) => !ok).map(([k]) => k);
    if (!bad.length) break;
    await sleep(1500);
  }
  console.log(`price ${state.price}, balance ${state.balance}, queued ${state.queued}`);
  if (bad.length) throw new Error(`Not generating. Check failed: ${bad.join(', ')}`);
  if (!go) return console.log('Dry run OK. Nothing generated.');

  await page.run(() => [...document.querySelectorAll('button')].find((b) => b.getBoundingClientRect().width > 0 && /^Generate[\d,]+$/.test(b.innerText.replace(/\s/g, ''))).click());
  await sleep(6000);
  const after = await page.run(read);
  console.log(`Clicked once. Balance ${state.balance} -> ${after.balance}, queued ${after.queued}`);
  if (state.balance - after.balance !== state.price) console.log('Balance has not dropped by the price yet. Check the queue before retrying.');
})().then(() => process.exit(0), (e) => { console.error(e.message); process.exit(1); });
