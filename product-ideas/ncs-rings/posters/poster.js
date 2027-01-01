// Draws the rippling rings and swaps the stand-in for assets/<song>.png when that file exists.
(() => {
  const poster = document.querySelector('.poster');

  const img = poster.querySelector('.pic img');
  const show = () => poster.classList.toggle('has-pic', img.naturalWidth > 0);
  img.addEventListener('load', show);
  if (img.complete) show();

  // data-ring="cx cy radius height points style", style: wave (closed outline) or bars (radial strokes).
  const rings = [...poster.querySelectorAll('[data-ring]')].map(el => {
    const [cx, cy, r, amp, n, style] = el.dataset.ring.split(' ');
    return { el, cx: +cx, cy: +cy, r: +r, amp: +amp, n: +n, style, lag: +(el.dataset.lag || 0) };
  });
  // data-pulse="cx cy amount": the whole group breathes around that point.
  const pulses = [...poster.querySelectorAll('[data-pulse]')].map(el => {
    const [cx, cy, by] = el.dataset.pulse.split(' ').map(Number);
    return { el, cx, cy, by };
  });
  const period = 120 / (+poster.dataset.bpm || 120); // one soft swell every two beats

  const swell = t => Math.exp(-2.6 * ((t / period) % 1)) * (1 - Math.exp(-22 * ((t / period) % 1)));
  // A made-up spectrum, mirrored left and right like a visualizer. a runs 0 (top) to 1 (bottom).
  const level = (a, t) => {
    const s = Math.sin(a * 21 + t * 1.3) * .5 + Math.sin(a * 47 - t * 1.9) * .32 + Math.sin(a * 83 + t * 2.3) * .18;
    return (.18 + Math.abs(s)) * (.5 + .5 * Math.sin(a * 5 + 1 + t * .4) ** 2);
  };

  function draw(t) {
    for (const { el, cx, cy, r, amp, n, style, lag } of rings) {
      const k = amp * (.62 + .7 * swell(t + 9 - lag));
      const pts = [];
      for (let i = 0; i < n; i++) {
        const turn = i / n, a = turn * 2 * Math.PI;
        const h = k * level(1 - Math.abs(1 - 2 * turn), t - lag);
        pts.push([Math.sin(a), -Math.cos(a), h]);
      }
      const at = ([x, y], d) => (cx + x * d).toFixed(1) + ' ' + (cy + y * d).toFixed(1);
      if (style === 'bars') {
        el.setAttribute('d', pts.map(p => `M${at(p, r)}L${at(p, r + p[2] + 1)}`).join(''));
      } else {
        const xy = pts.map(p => [cx + p[0] * (r + p[2]), cy + p[1] * (r + p[2])]);
        const mid = (p, q) => ((p[0] + q[0]) / 2).toFixed(1) + ' ' + ((p[1] + q[1]) / 2).toFixed(1);
        el.setAttribute('d', 'M' + mid(xy[n - 1], xy[0]) + xy.map((p, i) =>
          `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, xy[(i + 1) % n])}`).join('') + 'Z');
      }
    }
    for (const { el, cx, cy, by } of pulses) {
      const s = 1 + by * swell(t + 9);
      el.setAttribute('transform', `translate(${cx} ${cy}) scale(${s.toFixed(4)}) translate(${-cx} ${-cy})`);
    }
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let last = 0, frame = 0;
  const tick = now => {
    if (now - last > 38) { last = now; draw(now / 1000); }
    frame = requestAnimationFrame(tick);
  };
  const start = () => {
    cancelAnimationFrame(frame);
    draw(.2);
    if (!still.matches) frame = requestAnimationFrame(tick);
  };
  still.addEventListener('change', start);
  start();
})();
