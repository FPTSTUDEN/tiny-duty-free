// Print a board on a flat hand-warmer (kairo) sachet and save a PNG.
//   node mockup-packet.cjs 08d-runner-warmer ../mockups/hand-warmer-packet.png
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { playwright } = require('./browser.cjs');
const [board, output] = process.argv.slice(2);

const draw = async ({ src, rays }) => {
  const img = new Image(); img.src = src; await img.decode();
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // The sachet, upright. Print area PW x PH keeps the board's aspect ratio.
  const PW = 940, PH = Math.round(PW * img.naturalHeight / img.naturalWidth);
  const SEAL = 92, BLEED = 16, TOOTH = 9, PAD = 30;
  const W = PW + 2 * (BLEED + PAD), H = PH + 2 * (SEAL + PAD);
  const left = PAD + BLEED, top = PAD + SEAL; // origin of the print
  const pack = canvas(W, H), p = pack.getContext('2d');
  p.imageSmoothingQuality = 'high';
  p.drawImage(img, left, top, PW, PH);
  // carry the outermost printed pixels into the side bleed and the seals (fallback for plain boards)
  p.drawImage(img, 0, 0, 2, img.naturalHeight, PAD, top, BLEED, PH);
  p.drawImage(img, img.naturalWidth - 2, 0, 2, img.naturalHeight, left + PW, top, BLEED, PH);
  p.drawImage(pack, PAD, top, W - 2 * PAD, 1, PAD, PAD, W - 2 * PAD, SEAL);
  p.drawImage(pack, PAD, top + PH - 1, W - 2 * PAD, 1, PAD, top + PH, W - 2 * PAD, SEAL);

  // the board's sunburst is vector, so continue its real rays into the bleed where it has one
  if (rays) {
    p.save(); p.beginPath(); p.rect(0, 0, W, H); p.rect(left, top, PW, PH); p.clip('evenodd');
    p.fillStyle = rays.base; p.fillRect(0, 0, W, H);
    const [cx, cy] = rays.d.match(/-?[\d.]+/g).map(Number); // the rays all start here
    p.translate(left, top); p.scale(PW / rays.width, PW / rays.width);
    p.translate(cx, cy); p.scale(1.3, 1.3); p.translate(-cx, -cy); // lengthen them past the seals
    p.fillStyle = rays.fill; p.fill(new Path2D(rays.d));
    p.restore();
  }

  // Height field: a soft pillow, ridged seals and a few creases.
  const creases = [ // x1, y1, x2, y2 as fractions of the print, then height
    [0.06, 0.004, 0.17, 0.05, 4], [0.30, 0.0, 0.33, 0.03, -3], [0.93, 0.006, 0.83, 0.055, -4],
    [0.05, 0.995, 0.15, 0.955, -3.5], [0.70, 1.0, 0.66, 0.972, 3], [0.96, 0.99, 0.88, 0.94, 4],
  ].map(([a, b, c, d, amp]) => [a * PW, b * PH, c * PW, d * PH, amp]);
  const height = (x, y) => { // x, y relative to the print's top left
    const u = clamp((x + BLEED) / (PW + 2 * BLEED) * 2 - 1, -1, 1), v = clamp(y / PH * 2 - 1, -1, 1);
    let z = 46 * Math.pow(1 - Math.pow(Math.abs(u), 3.2), 0.8) * Math.pow(1 - Math.pow(Math.abs(v), 5), 0.8);
    const inSeal = Math.max(-y, y - PH); // > 0 inside a seal
    if (inSeal > -3) z += 1.5 * Math.sin(x * 2 * Math.PI / 12) * clamp((inSeal - 3) / 6, 0, 1) * clamp((SEAL - 14 - inSeal) / 6, 0, 1);
    for (const [x1, y1, x2, y2, amp] of creases) {
      const dx = x2 - x1, dy = y2 - y1, t = clamp(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy), 0, 1);
      const d2 = (x - x1 - t * dx) ** 2 + (y - y1 - t * dy) ** 2;
      if (d2 < 900) z += amp * (1 - 0.8 * t) * Math.exp(-d2 / 90);
    }
    return z;
  };
  const data = p.getImageData(0, 0, W, H), q = data.data;
  const L = [-0.4, -0.55, 0.73];
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const i = (py * W + px) * 4;
    if (!q[i + 3]) continue;
    const x = px + 0.5 - left, y = py + 0.5 - top;
    const nx = (height(x - 1, y) - height(x + 1, y)) / 2, ny = (height(x, y - 1) - height(x, y + 1)) / 2;
    const lit = (nx * L[0] + ny * L[1] + L[2]) / Math.hypot(nx, ny, 1) - L[2];
    const side = Math.min(x + BLEED, PW + BLEED - x);
    let shade = 1 + lit * (lit > 0 ? 0.3 : 0.42) - 0.2 * Math.exp(-side / 22);
    const seam = Math.min(Math.abs(y + 3), Math.abs(y - PH - 3)); // pressed line where each seal starts
    shade -= 0.1 * Math.exp(-((seam / 3) ** 2));
    if (y < -3 || y > PH + 3) shade *= 0.95;
    // broad gloss, upper left, and a thin streak down the right side
    const gloss = 0.13 * Math.exp(-(((x - PW * 0.2) / (PW * 0.2)) ** 2) - (((y - PH * 0.24) / (PH * 0.3)) ** 2))
      + 0.09 * Math.exp(-(((x - PW * 0.965 + (y - PH / 2) * 0.012) / 9) ** 2)) * Math.max(0, 1 - ((y / PH - 0.5) * 2.1) ** 2)
      + Math.max(0, lit) * 0.12;
    for (let k = 0; k < 3; k++) { const c = clamp(q[i + k] * shade, 0, 255); q[i + k] = c + (255 - c) * gloss; }
  }
  p.putImageData(data, 0, 0);

  // Cut the outline: zigzag ends, sides that swell a little between the seals.
  const mask = canvas(W, H), m = mask.getContext('2d');
  const teeth = 44, tw = PW / teeth, y0 = PAD, y1 = H - PAD, x0 = left, x1 = left + PW;
  m.beginPath(); m.moveTo(x0, y0 + TOOTH);
  for (let n = 0; n < teeth; n++) { m.lineTo(x0 + (n + 0.5) * tw, y0); m.lineTo(x0 + (n + 1) * tw, y0 + TOOTH); }
  m.lineTo(x1, top);
  m.bezierCurveTo(x1 + BLEED * 1.33, top + PH * 0.2, x1 + BLEED * 1.33, top + PH * 0.8, x1, top + PH);
  m.lineTo(x1, y1 - TOOTH);
  for (let n = teeth; n > 0; n--) { m.lineTo(x0 + (n - 0.5) * tw, y1); m.lineTo(x0 + (n - 1) * tw, y1 - TOOTH); }
  m.lineTo(x0, top + PH);
  m.bezierCurveTo(x0 - BLEED * 1.33, top + PH * 0.8, x0 - BLEED * 1.33, top + PH * 0.2, x0, top);
  m.closePath(); m.fill();
  p.globalCompositeOperation = 'destination-in'; p.drawImage(mask, 0, 0);

  // Scene
  const CW = 1500, CH = 1800, HORIZON = 1340, c = canvas(CW, CH), ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const fill = (y, h, from, to) => {
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, from); g.addColorStop(1, to);
    ctx.fillStyle = g; ctx.fillRect(0, y, CW, h);
  };
  fill(0, HORIZON, '#e6f3fb', '#c4dff0');
  fill(HORIZON, CH - HORIZON, '#a9cbe2', '#c9e1f1');
  const sachet = (cx, cy, scale, tilt, dim) => {
    const place = () => { ctx.translate(cx, cy); ctx.rotate(tilt); ctx.scale(scale, scale); };
    // contact shadow along the lowest edge
    const half = H / 2 - PAD, bx = cx - Math.sin(tilt) * half * scale, by = cy + Math.cos(tilt) * half * scale;
    for (const [blur, ry, alpha, dy] of [[34, 40, 0.34, 8], [8, 9, 0.45, 2]]) {
      ctx.save(); ctx.translate(bx, by + dy); ctx.rotate(tilt); ctx.filter = `blur(${blur}px)`;
      ctx.fillStyle = `rgba(30, 62, 96, ${alpha})`; ctx.beginPath(); ctx.ellipse(0, 0, PW * scale * 0.54, ry, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.shadowColor = 'rgba(30, 62, 96, 0.3)'; ctx.shadowBlur = 48; ctx.shadowOffsetX = 26; ctx.shadowOffsetY = 18;
    place(); ctx.drawImage(pack, -W / 2, -H / 2); ctx.restore();
    if (dim) { // push the rear packet back a touch
      const shade = canvas(W, H), s = shade.getContext('2d');
      s.drawImage(pack, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = `rgba(24, 40, 80, ${dim})`; s.fillRect(0, 0, W, H);
      ctx.save(); place(); ctx.drawImage(shade, -W / 2, -H / 2); ctx.restore();
    }
  };
  sachet(975, 880, 0.87, 0.14, 0.12);
  sachet(635, 925, 1, -0.05, 0);
  return c.toDataURL('image/png');
};

(async () => {
  if (!board || !output) throw new Error('Usage: node mockup-packet.cjs <board name> <output.png>');
  const browser = await playwright().chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(path.join(__dirname, '..', 'boards', `${board}.html`)).href);
  await page.evaluate(() => document.fonts.ready);
  const png = await page.locator('body > div').first().screenshot();
  const rays = await page.evaluate(() => {
    const box = document.querySelector('body > div'), shape = box.querySelector(':scope > svg path');
    return shape && { d: shape.getAttribute('d'), fill: getComputedStyle(shape).fill, base: getComputedStyle(box).backgroundColor, width: box.offsetWidth };
  });
  const url = await page.evaluate(draw, { src: `data:image/png;base64,${png.toString('base64')}`, rays });
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, Buffer.from(url.split(',')[1], 'base64'));
  await browser.close();
  console.log(`Saved ${output}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
