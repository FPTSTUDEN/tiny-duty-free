// Print a board on the front of a standing cardboard box and save a PNG.
//   node mockup-box.cjs 04-anime-chocolate ../mockups/chocolate-box.png
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { playwright } = require('./browser.cjs');
const [board, output] = process.argv.slice(2);

const draw = async ({ src, bg, ink, edge }) => {
  const img = new Image(); img.src = src; await img.decode();
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const rgb = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number);
  const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  const css = (c, a = 1) => `rgba(${c.map(Math.round)}, ${a})`;
  const base = rgb(edge || bg), dark = rgb(ink), white = [255, 255, 255];

  // Box size in texture pixels. The front is the board itself, so its aspect ratio is exact.
  const W = img.naturalWidth, H = img.naturalHeight, tall = H >= W;
  const D = Math.round(Math.min(W, H) * (tall ? 0.17 : 0.24)); // slim upright box, or shallow wide tray
  const yaw = (tall ? 24 : 20) * Math.PI / 180, dist = 3.6 * Math.max(W, H);
  const pitch = Math.atan(H / 2 / dist) + 10 * Math.PI / 180; // always 10 degrees above the top edge, so the lid shows

  // Plain side and top panels: a darker shade of the board, one inset rule and a fold line.
  const panel = (w, h, tone, fold) => {
    const c = canvas(w, h), x = c.getContext('2d'), m = D * 0.16;
    x.fillStyle = css(tone); x.fillRect(0, 0, w, h);
    x.strokeStyle = css(mix(tone, white, 0.45), 0.8); x.lineWidth = D * 0.028;
    x.beginPath(); x.roundRect(m, m, w - 2 * m, h - 2 * m, D * 0.08); x.stroke();
    fold(x);
    return c;
  };
  const crease = (x, x1, y1, x2, y2) => { // a score line: dark groove with a light lip
    const t = D * 0.02; // thick enough not to break up on a foreshortened face
    for (const [o, col] of [[0, 'rgba(0,0,0,0.16)'], [t, 'rgba(255,255,255,0.2)']]) {
      x.strokeStyle = col; x.lineWidth = t; x.beginPath(); x.moveTo(x1 + o, y1 + o); x.lineTo(x2 + o, y2 + o); x.stroke();
    }
  };
  const tone = mix(base, dark, 0.2);
  const side = panel(D, H, tone, (x) => crease(x, D * 0.91, 0, D * 0.91, H)); // glue seam
  const top = panel(W, D, tone, (x) => crease(x, 0, D * 0.91, W, D * 0.91)); // tuck flap

  // 3D: x right, y up, z towards the viewer. Turn the box, look down a little, project.
  const project = ([x, y, z]) => {
    const x1 = x * Math.cos(yaw) - z * Math.sin(yaw), z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
    const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch), z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
    return [x1 * dist / (dist - z2), -y2 * dist / (dist - z2)];
  };
  const X = W / 2, Y = H / 2, Z = D / 2, corners = [-X, X].flatMap((x) => [-Y, Y].flatMap((y) => [-Z, Z].map((z) => project([x, y, z]))));
  const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
  const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
  // canvas: 1500px on the short side, with margins around the whole box
  const CW = Math.round(tall ? 1500 : 1500 * Math.max(1, 0.93 * bw / bh));
  const CH = Math.round(tall ? 1500 * Math.min(1.34, bh / bw) : 1500);
  const scale = Math.min(CW * 0.84 / bw, CH * 0.82 / bh);
  const ox = CW / 2 - (Math.min(...xs) + bw / 2) * scale, oy = CH * 0.485 - (Math.min(...ys) + bh / 2) * scale;
  const screen = (p) => { const [x, y] = project(p); return [ox + x * scale, oy + y * scale]; };

  // Each face: texture, its corners (top left, top right, bottom right, bottom left) and lighting.
  const faces = [
    { tex: img, q: [[-X, Y, Z], [X, Y, Z], [X, -Y, Z], [-X, -Y, Z]], light: (u, v) => 1.0 - 0.05 * u - 0.04 * v * v, gloss: 0.09 },
    { tex: side, q: [[X, Y, Z], [X, Y, -Z], [X, -Y, -Z], [X, -Y, Z]], light: (u, v) => 0.84 - 0.08 * u - 0.07 * v, gloss: 0.02 },
    { tex: top, q: [[-X, Y, -Z], [X, Y, -Z], [X, Y, Z], [-X, Y, Z]], light: (u) => 1.13 - 0.07 * u, gloss: 0.08 },
  ].map((f) => {
    const p = f.q.map(screen);
    // homography from the unit square to the projected quad, then inverted (screen -> u, v)
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p;
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
    const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, c = x0, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3, k = y0;
    const inv = [e - k * h, c * h - b, b * k - c * e, k * g - d, a - c * g, c * d - a * k, d * h - e * g, b * g - a * h, a * e - b * d];
    const t = canvas(f.tex.width || W, f.tex.height || H), tx = t.getContext('2d'); tx.drawImage(f.tex, 0, 0);
    return { ...f, p, inv, w: t.width, h: t.height, data: tx.getImageData(0, 0, t.width, t.height).data };
  });

  const out = canvas(CW, CH), ctx = out.getContext('2d');
  // two-tone backdrop in the board's colour
  const wall = mix(base, dark, 0.1), floor = mix(base, dark, 0.3), horizon = CH * 0.72, shade = mix(floor, [0, 0, 0], 0.6);
  for (const [y, h, from, to] of [[0, horizon, mix(wall, white, 0.45), wall], [horizon, CH - horizon, floor, mix(floor, white, 0.25)]]) {
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(from)); g.addColorStop(1, css(to));
    ctx.fillStyle = g; ctx.fillRect(0, y, CW, h);
  }
  // shadows: a wide soft one cast to the right, and a tight one along the bottom edges
  const foot = [[-X, -Y, Z], [X, -Y, Z], [X, -Y, -Z], [-X, -Y, -Z]].map(screen);
  for (const [blur, alpha, dx, dy] of [[45, 0.34, 55, 14], [14, 0.36, 12, 9], [4, 0.45, 1, 3]]) {
    ctx.save(); ctx.filter = `blur(${blur}px)`; ctx.fillStyle = css(shade, alpha);
    ctx.beginPath(); foot.forEach(([x, y]) => ctx.lineTo(x + dx, y + dy)); ctx.fill(); ctx.restore();
  }

  // Rasterise all faces in one pass, 3x3 samples a pixel, so shared edges leave no seams.
  const layer = canvas(CW, CH), lx = layer.getContext('2d'), pixels = lx.createImageData(CW, CH), q = pixels.data;
  const all = faces.flatMap((f) => f.p), N = 3;
  const x0 = Math.floor(Math.min(...all.map((p) => p[0]))), x1 = Math.ceil(Math.max(...all.map((p) => p[0])));
  const y0 = Math.floor(Math.min(...all.map((p) => p[1]))), y1 = Math.ceil(Math.max(...all.map((p) => p[1])));
  for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
    let r = 0, g = 0, b = 0, hits = 0;
    for (let s = 0; s < N * N; s++) {
      const x = px + (s % N + 0.5) / N, y = py + (Math.floor(s / N) + 0.5) / N;
      for (const f of faces) {
        const m = f.inv, z = m[6] * x + m[7] * y + m[8];
        const u = (m[0] * x + m[1] * y + m[2]) / z, v = (m[3] * x + m[4] * y + m[5]) / z;
        if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        // bilinear sample
        const tu = Math.min(f.w - 1.001, Math.max(0, u * f.w - 0.5)), tv = Math.min(f.h - 1.001, Math.max(0, v * f.h - 0.5));
        const fu = tu % 1, fv = tv % 1, i = (Math.floor(tv) * f.w + Math.floor(tu)) * 4, j = i + f.w * 4;
        const lit = f.light(u, v), gloss = f.gloss * Math.exp(-(((u * 0.8 + v * 0.5 - 0.32) / 0.14) ** 2));
        const at = (k) => {
          const c = Math.min(255, lit * ((f.data[i + k] * (1 - fu) + f.data[i + 4 + k] * fu) * (1 - fv) + (f.data[j + k] * (1 - fu) + f.data[j + 4 + k] * fu) * fv));
          return c + (255 - c) * gloss;
        };
        r += at(0); g += at(1); b += at(2); hits++;
        break;
      }
    }
    if (hits) q.set([r / hits, g / hits, b / hits, 255 * hits / (N * N)], (py * CW + px) * 4);
  }
  lx.putImageData(pixels, 0, 0); ctx.drawImage(layer, 0, 0);

  // Card edges: a thin highlight on each fold, a faint dark line round the outline.
  const [front, right, lid] = faces.map((f) => f.p);
  const line = (points, colour, width) => {
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
  };
  line([front[0], lid[0], lid[1], right[1], right[2], front[2], front[3], front[0]], css(shade, 0.3), 1.2);
  line([front[3], front[0], front[1]], 'rgba(255,255,255,0.75)', 2.5);
  line([front[1], front[2]], 'rgba(255,255,255,0.55)', 3);
  line([front[1], right[1]], 'rgba(255,255,255,0.5)', 2);
  return out.toDataURL('image/png');
};

(async () => {
  if (!board || !output) throw new Error('Usage: node mockup-box.cjs <board name> <output.png>');
  const browser = await playwright().chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 3 });
  await page.goto(pathToFileURL(path.join(__dirname, '..', 'boards', `${board}.html`)).href);
  await page.evaluate(() => document.fonts.ready);
  const png = await page.locator('body > div').first().screenshot();
  const colours = await page.locator('body > div').first().evaluate((el) => {
    const s = getComputedStyle(el); // a framed board takes its box colour from the frame
    return { bg: s.backgroundColor, ink: s.color, edge: parseFloat(s.borderTopWidth) ? s.borderTopColor : null };
  });
  const url = await page.evaluate(draw, { src: `data:image/png;base64,${png.toString('base64')}`, ...colours });
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, Buffer.from(url.split(',')[1], 'base64'));
  await browser.close();
  console.log(`Saved ${output}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
