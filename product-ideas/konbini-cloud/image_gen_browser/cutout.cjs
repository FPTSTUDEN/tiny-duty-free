// Remove a flat background and save a transparent PNG.
//   node cutout.cjs input.png ../assets/output.png
//   node cutout.cjs input.png ../assets/output.png --shadow   also remove shadows cast on the background
//   node cutout.cjs input.png ../assets/output.png --clean    also drop loose bits, such as a fake watermark in a corner
// Works outward from the image edges, so similar colors inside the subject are kept.
const fs = require('node:fs');
const { playwright } = require('./browser.cjs');
const [input, output, ...flags] = process.argv.slice(2);

const cut = async ([src, shadow, clean]) => {
  const img = new Image(); img.src = src; await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight, N = W * H;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, W, H), q = data.data, src0 = new Uint8ClampedArray(q);
  const bg = [0, 1, 2].map((k) => {
    const v = [];
    for (let y = 0; y < H * 0.1; y += 2) for (let x = 0; x < W * 0.15; x += 2) v.push(q[(y * W + x) * 4 + k]);
    return v.sort((a, b) => a - b)[v.length >> 1];
  });
  const dist = new Float32Array(N), out = new Uint8Array(N), todo = [];
  for (let o = 0; o < N; o++) dist[o] = Math.hypot(q[o * 4] - bg[0], q[o * 4 + 1] - bg[1], q[o * 4 + 2] - bg[2]);
  if (shadow) { // same hue as the background, any brightness
    const top = Math.max(...bg);
    for (let o = 0; o < N; o++) {
      const p = o * 4, m = Math.max(q[p], q[p + 1], q[p + 2]);
      if (m > 40 && Math.hypot(q[p] / m - bg[0] / top, q[p + 1] / m - bg[1] / top, q[p + 2] / m - bg[2] / top) < 0.24) dist[o] = 0;
    }
  }
  const push = (o) => { if (!out[o] && dist[o] < 60) { out[o] = 1; todo.push(o); } };
  for (let x = 0; x < W; x++) { push(x); push(N - W + x); }
  for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
  for (let o = 0; o < N; o++) if (dist[o] < 22) push(o); // enclosed gaps, such as between arm and body
  while (todo.length) {
    const o = todo.pop(), x = o % W;
    if (x) push(o - 1); if (x < W - 1) push(o + 1); if (o >= W) push(o - W); if (o < N - W) push(o + W);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, p = o * 4;
    if (out[o]) { q[p + 3] = 0; continue; }
    let edge = false, best = -1, f = p;
    for (let v = -3; v <= 3 && !edge; v++) for (let u = -3; u <= 3; u++) {
      const X = x + u, Y = y + v;
      if (X >= 0 && Y >= 0 && X < W && Y < H && out[Y * W + X]) { edge = true; break; }
    }
    if (!edge) continue;
    for (let v = -6; v <= 6; v += 2) for (let u = -6; u <= 6; u += 2) {
      const X = x + u, Y = y + v;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const n = Y * W + X;
      if (!out[n] && dist[n] > best) { best = dist[n]; f = n * 4; }
    }
    let num = 0, den = 0;
    for (let k = 0; k < 3; k++) { const e = src0[f + k] - bg[k]; num += (src0[p + k] - bg[k]) * e; den += e * e; }
    const a = Math.min(1, Math.max(0, num / (den || 1)));
    if (a < 0.97) for (let k = 0; k < 3; k++) q[p + k] = src0[f + k];
    q[p + 3] = a * 255;
  }
  // The pass above can eat thin dark details, such as straps and hair. On a strongly colored background,
  // bring back every pixel that is clearly not that color. Shadows would come back too, so skip it for --shadow.
  const k0 = bg.indexOf(Math.max(...bg)), [k1, k2] = [0, 1, 2].filter((k) => k !== k0);
  const key = bg[k0] - Math.max(bg[k1], bg[k2]);
  let restored = 0;
  if (!shadow && key > 60) for (let p = 0; p < N * 4; p += 4) {
    const rest = Math.max(src0[p + k1], src0[p + k2]);
    const a = Math.min(1, Math.max(0, (0.75 - (src0[p + k0] - rest) / key) / 0.6)) * 255;
    if (a <= q[p + 3] + 8) continue;
    q[p] = src0[p]; q[p + 1] = src0[p + 1]; q[p + 2] = src0[p + 2];
    q[p + k0] = Math.min(q[p + k0], rest); q[p + 3] = a; restored++;
  }
  let dropped = 0;
  if (clean) { // keep the biggest shape and anything at least 2% of its size
    const id = new Int32Array(N), size = [0];
    for (let s = 0; s < N; s++) {
      if (id[s] || q[s * 4 + 3] < 24) continue;
      const n = size.push(0) - 1, stack = [s]; id[s] = n;
      while (stack.length) {
        const o = stack.pop(), x = o % W; size[n]++;
        for (const t of [x ? o - 1 : -1, x < W - 1 ? o + 1 : -1, o - W, o + W]) if (t >= 0 && t < N && !id[t] && q[t * 4 + 3] >= 24) { id[t] = n; stack.push(t); }
      }
    }
    const min = size.reduce((a, b) => Math.max(a, b), 0) * 0.02;
    for (let o = 0; o < N; o++) if (q[o * 4 + 3] && size[id[o]] < min) { q[o * 4 + 3] = 0; dropped++; }
  }
  ctx.putImageData(data, 0, 0);
  return { bg, W, H, restored, dropped, png: c.toDataURL('image/png') };
};

(async () => {
  if (!input || !output) throw new Error('Usage: node cutout.cjs <input> <output.png>');
  if (fs.existsSync(output)) throw new Error(`${output} already exists. Pick a new name.`);
  const buf = fs.readFileSync(input);
  const type = buf[0] === 0x89 ? 'png' : buf[0] === 0xff ? 'jpeg' : 'webp';
  const browser = await playwright().chromium.launch();
  const page = await browser.newPage();
  const r = await page.evaluate(cut, [`data:image/${type};base64,${buf.toString('base64')}`, flags.includes('--shadow'), flags.includes('--clean')]);
  fs.writeFileSync(output, Buffer.from(r.png.split(',')[1], 'base64'));
  await browser.close();
  console.log(`${output}: ${r.W}x${r.H}, removed background rgb(${r.bg}), restored ${r.restored} px, dropped ${r.dropped} loose px. Check edges, skin and hair by eye.`);
})().catch((e) => { console.error(e.message); process.exit(1); });
