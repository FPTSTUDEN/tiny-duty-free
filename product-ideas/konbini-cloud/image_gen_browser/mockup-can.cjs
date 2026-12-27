// Wrap a board around a slim 250ml can and save a PNG.
//   node mockup-can.cjs 05-anime-drink ../mockups/energy-drink-can.png
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { playwright } = require('./browser.cjs');
const [board, output] = process.argv.slice(2);

const draw = async (src) => {
  const img = new Image(); img.src = src; await img.decode();
  const LW = img.naturalWidth, LH = img.naturalHeight;
  const lc = document.createElement('canvas'); lc.width = LW; lc.height = LH;
  const lx = lc.getContext('2d'); lx.drawImage(img, 0, 0);
  const label = lx.getImageData(0, 0, LW, LH).data;
  const W = 1500, H = 1800, c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffb566'); g.addColorStop(0.72, '#ff9a3d'); g.addColorStop(0.721, '#f27a1c'); g.addColorStop(1, '#ffa24a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const tilt = 0.17, st = Math.sin(tilt), ct = Math.cos(tilt), arc = 150 * Math.PI / 180;

  // cx, base = centre of the can's bottom; R = radius; turn = rotation of the label in radians
  const can = (cx, base, R, turn) => {
    const labelH = R * arc * LH / LW, neck = R * 0.3, foot = R * 0.16, total = foot + labelH + neck;
    const radius = (h) => h < foot ? R * (0.86 + 0.14 * Math.sin(h / foot * Math.PI / 2)) : h > foot + labelH ? R * (1 - 0.15 * (1 - Math.cos((h - foot - labelH) / neck * Math.PI)) / 2) : R;
    ctx.save(); ctx.filter = `blur(${R * 0.09}px)`; ctx.fillStyle = '#7a2c0055';
    ctx.beginPath(); ctx.ellipse(cx + R * 0.3, base + R * 0.04, R * 1.25, R * 0.26, 0, 0, 7); ctx.fill(); ctx.restore();
    const x0 = Math.floor(cx - R - 2), y0 = Math.floor(base - total * ct - R), w = Math.ceil(2 * R + 4), h = Math.ceil(total * ct + 1.3 * R);
    const layer = document.createElement('canvas'); layer.width = w; layer.height = h;
    const lctx = layer.getContext('2d'), out = lctx.createImageData(w, h), q = out.data;
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const x = x0 + px + 0.5 - cx, y = base - (y0 + py + 0.5); // y up from the base centre
      if (Math.abs(x) >= R) continue;
      // find the height whose front surface lands on this pixel
      let lo = 0, hi = total;
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2, m = radius(mid);
        if (mid * ct - Math.sqrt(Math.max(0, m * m - x * x)) * st < y) lo = mid; else hi = mid;
      }
      const z = (lo + hi) / 2, r = radius(z);
      if (r <= Math.abs(x) || Math.abs(z * ct - Math.sqrt(r * r - x * x) * st - y) > 1) continue;
      const th = Math.asin(x / r), p = (py * w + px) * 4;
      let col;
      if (z >= foot && z <= foot + labelH) {
        const u = Math.min(0.999, Math.max(0.001, 0.5 + (th + turn) / arc)) * LW - 0.5, v = Math.min(LH - 1.01, (1 - (z - foot) / labelH) * LH);
        const a = Math.max(0, Math.floor(u)), b = Math.floor(v), fu = Math.max(0, u - a), fv = v - b, at = (X, Y, k) => label[(Math.min(LH - 1, Y) * LW + Math.min(LW - 1, X)) * 4 + k];
        col = [0, 1, 2].map((k) => (at(a, b, k) * (1 - fu) + at(a + 1, b, k) * fu) * (1 - fv) + (at(a, b + 1, k) * (1 - fu) + at(a + 1, b + 1, k) * fu) * fv);
      } else { const m = 176 + 55 * Math.sin(th * 5 + 0.6); col = [m, m + 3, m + 8]; }
      const shade = 0.42 + 0.62 * Math.pow(Math.max(0, Math.cos(th + 0.28)), 0.55);
      const shine = 60 * Math.exp(-(((th + 0.82) / 0.1) ** 2)) + 38 * Math.exp(-(((th - 0.98) / 0.09) ** 2));
      for (let k = 0; k < 3; k++) q[p + k] = col[k] * shade + shine;
      q[p + 3] = 255 * Math.min(1, (r - Math.abs(x)) / 1.2);
    }
    lctx.putImageData(out, 0, 0); ctx.drawImage(layer, x0, y0);
    // lid
    const tr = radius(total), ty = base - total * ct, ring = (k, fill, dy = 0) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(cx, ty + dy, tr * k, tr * k * st, 0, 0, 7); ctx.fill(); };
    const metal = ctx.createLinearGradient(cx - tr, 0, cx + tr, 0);
    [[0, '#8d9299'], [0.25, '#f7f9fb'], [0.5, '#b9bec6'], [0.75, '#eef1f4'], [1, '#858a92']].forEach(([o, k]) => metal.addColorStop(o, k));
    ring(1.03, metal); ring(0.95, '#767b84', 1); ring(0.9, metal, R * 0.02);
    ctx.fillStyle = '#6b7079'; ctx.beginPath(); ctx.ellipse(cx, ty + tr * 0.09, tr * 0.2, tr * 0.045, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff8a2a'; ctx.beginPath(); ctx.ellipse(cx, ty - tr * 0.01, tr * 0.17, tr * 0.055, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#767b84'; ctx.beginPath(); ctx.ellipse(cx, ty - tr * 0.03, tr * 0.08, tr * 0.022, 0, 0, 7); ctx.fill();
  };
  can(1090, 1500, 235, -0.5);
  can(620, 1660, 300, 0);
  return c.toDataURL('image/png');
};

(async () => {
  if (!board || !output) throw new Error('Usage: node mockup-can.cjs <board name> <output.png>');
  const browser = await playwright().chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(path.join(__dirname, '..', 'boards', `${board}.html`)).href);
  await page.evaluate(() => document.fonts.ready);
  const png = await page.locator('body > div').first().screenshot();
  const url = await page.evaluate(draw, `data:image/png;base64,${png.toString('base64')}`);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, Buffer.from(url.split(',')[1], 'base64'));
  await browser.close();
  console.log(`Saved ${output}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
