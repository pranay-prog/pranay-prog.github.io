(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;

  /* ---------- Radial bursts ---------- */
  $$('.burst').forEach(svg => {
    let dots = '';
    for (let ring = 0; ring < 9; ring++)
      for (let i = 0; i < 32; i++) {
        const a = (i + (ring % 2) / 2) / 32 * TAU, r = 10 + ring * 4.6;
        dots += `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${(1.15 - ring * 0.1).toFixed(2)}"/>`;
      }
    svg.innerHTML = `<g fill="currentColor">${dots}</g>`;
  });

  /* ---------- Opening: cards slide out from behind the centre one ---------- */
  function intro() {
    if (!root.classList.contains('intro')) return;
    const frame = $('.home').getBoundingClientRect();
    const cx = frame.left + frame.width / 2;
    const cy = Math.min(frame.top + frame.height / 2, innerHeight / 2);
    $$('.home > .card').forEach(card => {
      const r = card.getBoundingClientRect();
      const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      const at = (k, s) => `translate(${dx * k}px, ${dy * k}px) scale(${s})`;
      const frames = card.classList.contains('net')
        ? [
            { opacity: 0, transform: at(1, .55), easing: 'cubic-bezier(.2,.8,.2,1)' },
            { opacity: 1, transform: at(1, .7), offset: .3, easing: 'ease-in-out' },
            { opacity: 1, transform: at(1, .75), offset: .45, easing: 'cubic-bezier(.6,0,.1,1)' },
            { opacity: 1, transform: 'none' }
          ]
        : [
            { opacity: 0, transform: at(1, .15), offset: 0 },
            { opacity: 0, transform: at(1, .15), offset: .42 },
            { opacity: 1, transform: at(.85, .3), offset: .48, easing: 'cubic-bezier(.3,.6,.3,1)' },
            { opacity: 1, transform: at(.22, .66), offset: .72, easing: 'cubic-bezier(.5,0,.1,1)' },
            { opacity: 1, transform: 'none' }
          ];
      card.animate(frames, { duration: 1900, fill: 'backwards' });
    });
    setTimeout(() => root.classList.remove('intro'), 1650);
  }

  /* ---------- Canvas visuals (all generated, illustrative only) ---------- */
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const scatter = (n, seed) => { const r = rng(seed); return Array.from({ length: n }, () => [r(), r(), r()]); };
  const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const line = (c, x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

  // Synthetic scan, rendered once: a clean copy and a noisy copy.
  const scan = (() => {
    const N = 220, ellipses = [
      [0, 0, .95, .72, 0, .34], [0, 0, .88, .65, 0, -.2], [-.4, -.02, .33, .46, .12, -.12], [.4, -.02, .33, .46, -.12, -.12],
      [0, .42, .13, .14, 0, .6], [.06, -.12, .2, .24, .4, .4], [-.42, .12, .07, .06, 0, .3], [-.3, -.18, .04, .04, 0, .28], [.46, .1, .05, .07, 0, .25], [.38, -.22, .03, .03, 0, .3]
    ];
    const rand = rng(7), make = noise => {
      const cv = document.createElement('canvas'); cv.width = cv.height = N;
      const g = cv.getContext('2d'), img = g.createImageData(N, N);
      for (let i = 0; i < N * N; i++) {
        const x = (i % N) / N * 2 - 1, y = Math.floor(i / N) / N * 2 - 1;
        let v = 0;
        for (const [ex, ey, a, b, t, d] of ellipses) {
          const X = (x - ex) * Math.cos(t) + (y - ey) * Math.sin(t), Y = (y - ey) * Math.cos(t) - (x - ex) * Math.sin(t);
          const q = (X / a) ** 2 + (Y / b) ** 2;
          v += d * Math.min(1, Math.max(0, (1 - q) * 14));
        }
        v = Math.max(0, v) + (noise ? (rand() + rand() - 1) * .55 : 0);
        img.data.set([255, 255, 255, Math.max(0, Math.min(1, v)) * 255], i * 4);
      }
      g.putImageData(img, 0, 0);
      return cv;
    };
    return { clean: make(false), noisy: make(true) };
  })();

  const ragPoints = scatter(70, 11), fraudPoints = scatter(120, 23);
  const layers = [4, 6, 8, 6, 3];

  const draw = {
    network(c, w, h, t, ink, p) {
      const pos = layers.map((n, l) => Array.from({ length: n }, (_, i) => {
        const x = w * (.5 + (n === 1 ? 0 : (i / (n - 1) - .5) * (.34 + n * .055)));
        const y = h * (.88 - l * .19);
        return [x + Math.sin(t * .6 + i * 2 + l) * 4, y + Math.cos(t * .5 + i + l * 2) * 5];
      }));
      const wave = (t * .75) % (layers.length + 1.2);
      const near = (x, y) => p ? Math.max(0, 1 - Math.hypot(x - p[0], y - p[1]) / (w * .42)) : 0;
      c.lineWidth = 1;
      for (let l = 0; l < layers.length - 1; l++)
        pos[l].forEach(([x1, y1], i) => pos[l + 1].forEach(([x2, y2], j) => {
          const strong = (i * 7 + j * 5 + l * 3) % 4 === 0;
          const k = near((x1 + x2) / 2, (y1 + y2) / 2);
          c.globalAlpha = (strong ? .26 : .08) + k * .4;
          line(c, x1, y1, x2, y2);
          const f = wave - l;
          if (strong && f > 0 && f < 1) { c.globalAlpha = Math.sin(f * Math.PI); dot(c, x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, 1.8); }
        }));
      pos.forEach((layer, l) => layer.forEach(([x, y], i) => {
        const fire = Math.max(0, 1 - Math.abs(wave - l) * 2.2) * ((i * 5 + l) % 3 ? 1 : .35), k = Math.max(fire, near(x, y));
        c.globalAlpha = .12 * k; dot(c, x, y, 10 + 10 * k);
        c.globalAlpha = .55 + .45 * k; dot(c, x, y, 3.5 + 3 * k);
      }));
    },
    denoise(c, w, h, t, ink) {
      const split = w * (.5 + Math.sin(t * .7) * .3);
      [[scan.noisy, 0, split], [scan.clean, split, w]].forEach(([img, a, b]) => {
        c.save(); c.beginPath(); c.rect(a, 0, b - a, h); c.clip(); c.drawImage(img, 0, h * -.1, w, h * 1.2); c.restore();
      });
      c.lineWidth = 1.5; line(c, split, 0, split, h); dot(c, split, h / 2, 5);
    },
    autoscale(c, w, h, t) {
      const n = 22, g = w * .86 / n, rows = 8, unit = h * .74 / rows;
      for (let i = 0; i < n; i++) {
        const q = i + t * 1.6, load = 3.6 + Math.sin(q * .42) * 2 + Math.sin(q * .95) * 1.1;
        for (let r = 0; r < rows; r++) {
          c.globalAlpha = r < load ? .9 - r * .05 : .1;
          box(c, w * .07 + i * g, h * .87 - (r + 1) * unit, g * .72, unit * .74, 2); c.fill();
        }
      }
    },
    lora(c, w, h, t) {
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .36;
      c.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) { const f = (t * .22 + i / 4) % 1; c.globalAlpha = (1 - f) * .5; c.beginPath(); c.arc(cx, cy, f * w * .55, 0, TAU); c.stroke(); }
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU + t * .1, x = cx + Math.cos(a) * R * 1.35, y = cy + Math.sin(a) * R, f = (t * .5 + i * .37) % 1;
        c.globalAlpha = .35; line(c, cx, cy, x, y);
        c.globalAlpha = 1; dot(c, x, y, 7); dot(c, x + (cx - x) * f, y + (cy - y) * f, 2.5);
      }
      dot(c, cx, cy, 12);
    },
    rag(c, w, h, t) {
      const qx = w * (.5 + Math.cos(t * .35) * .24), qy = h * (.5 + Math.sin(t * .5) * .24);
      const pts = ragPoints.map(([a, b]) => { const x = w * (.05 + a * .9), y = h * (.07 + b * .86); return [x, y, Math.hypot(x - qx, y - qy)]; }).sort((a, b) => a[2] - b[2]);
      c.lineWidth = 1.2;
      pts.forEach(([x, y], i) => {
        if (i < 5) { c.globalAlpha = .75; line(c, qx, qy, x, y); }
        c.globalAlpha = i < 5 ? 1 : .32; box(c, x - 6, y - 4, 12, 8, 2); c.fill();
      });
      c.globalAlpha = 1; dot(c, qx, qy, 8); c.globalAlpha = .3; c.beginPath(); c.arc(qx, qy, 15 + Math.sin(t * 2) * 2, 0, TAU); c.stroke();
    },
    fraud(c, w, h, t) {
      fraudPoints.forEach(([a, b, r], i) => {
        const odd = i % 20 === 0;
        const x = w * (odd ? .64 + a * .28 : .08 + a * .62), y = h * (odd ? .12 + b * .3 : .9 - b * .5 - a * .12) + Math.sin(t + i) * 2;
        c.globalAlpha = odd ? 1 : .2 + r * .25; dot(c, x, y, odd ? 4.5 : 3);
        if (odd) { c.globalAlpha = .6; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, 10 + Math.sin(t * 2 + i) * 2, 0, TAU); c.stroke(); }
      });
      c.globalAlpha = .55; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(w * .42, 0); c.quadraticCurveTo(w * .56, h * .52, w, h * .62); c.stroke(); c.setLineDash([]);
    },
    invoice(c, w, h, t) {
      const n = 5, bw = w * .3, bh = h * .105, to = [1, 0, 2, 4, null], live = (t * .7) % (n + 1);
      const Y = i => h * (.13 + i * .185);
      c.lineWidth = 1.6;
      for (let i = 0; i < n; i++) {
        c.globalAlpha = .85; box(c, w * .08, Y(i) - bh / 2, bw, bh, 4); c.fill();
        c.globalAlpha = i === 3 ? .2 : .85; box(c, w * .62, Y(i) - bh / 2, bw, bh, 4); c.fill();
        const on = Math.max(0, 1 - Math.abs(live - i));
        c.globalAlpha = .35 + on * .65;
        const x1 = w * .08 + bw, x2 = w * .62, y1 = Y(i);
        if (to[i] === null) { c.setLineDash([4, 5]); line(c, x1 + 4, y1, x1 + w * .1, y1); c.setLineDash([]); c.beginPath(); c.arc(x1 + w * .1 + 7, y1, 5, 0, TAU); c.stroke(); }
        else { const y2 = Y(to[i]), m = (x1 + x2) / 2; c.beginPath(); c.moveTo(x1 + 4, y1); c.bezierCurveTo(m, y1, m, y2, x2 - 4, y2); c.stroke(); }
      }
    },
    // Speech arrives along the top; some chunks trigger a retrieval from the store below.
    stream(c, w, h, t) {
      const y = h * .3, gap = w * .15, off = (t * 26) % (gap * 8), docs = 9;
      c.lineWidth = 1.4;
      c.globalAlpha = .3; line(c, 0, y, w, y);
      for (let i = 0; i < docs; i++) { c.globalAlpha = .28; box(c, w * (.1 + i * .09), h * .74, w * .06, h * .13, 3); c.fill(); }
      for (let i = -9; i < 10; i++) {
        const x = w * 1.1 + i * gap - off, kind = ((i % 8) + 8) % 8, hit = kind === 2 || kind === 5 || kind === 6;
        if (x < -gap || x > w + gap) continue;
        const bw = gap * (.45 + (kind % 3) * .15);
        c.globalAlpha = hit ? 1 : .45; box(c, x - bw / 2, y - 10, bw, 20, 10); c.fill();
        const k = hit ? Math.max(0, 1 - Math.abs(x - w * .5) / (w * .24)) : 0;
        if (k) [0, 3, 6].forEach(d => {
          const j = (kind + d) % docs, dx = w * (.13 + j * .09);
          c.globalAlpha = k * .9; c.beginPath(); c.moveTo(x, y + 10); c.bezierCurveTo(x, h * .55, dx, h * .5, dx, h * .74); c.stroke();
          box(c, w * (.1 + j * .09), h * .74, w * .06, h * .13, 3); c.fill();
        });
      }
    },
    // Decision tree with one path lit at a time.
    tree(c, w, h, t) {
      const P = (d, i) => [w * (i + .5) / 2 ** d, h * (.16 + d * .23)], leaf = [5, 2, 7, 0][Math.floor(t / 2) % 4], f = Math.min(1, (t % 2) / 1.1) * 3;
      for (let d = 1; d < 4; d++) for (let i = 0; i < 2 ** d; i++) {
        const [x, y] = P(d, i), [px, py] = P(d - 1, i >> 1), on = leaf >> (3 - d) === i;
        c.lineWidth = 1.3; c.globalAlpha = .28; line(c, px, py, x, y);
        const k = on ? Math.max(0, Math.min(1, f - d + 1)) : 0;
        if (k) { c.lineWidth = 2.4; c.globalAlpha = 1; line(c, px, py, px + (x - px) * k, py + (y - py) * k); }
        c.globalAlpha = k === 1 ? 1 : .42;
        if (d === 3) { box(c, x - 8, y - 6, 16, 12, 3); c.fill(); } else dot(c, x, y, 6);
      }
      c.globalAlpha = 1; dot(c, ...P(0, 0), 8);
    },
    // Pages on the left become table rows on the right.
    scrape(c, w, h, t) {
      for (let i = 2; i >= 0; i--) {
        const x = w * (.1 + i * .035), y = h * (.24 - i * .05);
        c.globalAlpha = 1; c.save(); c.globalCompositeOperation = 'destination-out'; box(c, x - 3, y - 3, w * .26 + 6, h * .6 + 6, 7); c.fill(); c.restore();
        c.globalAlpha = i ? .25 : .9; box(c, x, y, w * .26, h * .6, 5); c.fill();
      }
      c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = .75;
      for (let r = 0; r < 5; r++) { box(c, w * .13, h * (.31 + r * .1), w * (r % 2 ? .13 : .19), h * .035, 2); c.fill(); }
      c.restore();
      const n = 6, live = (t * 1.1) % (n + 2);
      for (let r = 0; r < n; r++) {
        const y = h * (.19 + r * .115), k = Math.max(0, Math.min(1, live - r));
        [0, .13, .23].forEach((o, j) => { const bw = w * [.11, .08, .1][j]; c.globalAlpha = .14; box(c, w * (.58 + o), y, bw, h * .065, 3); c.fill(); c.globalAlpha = .9 * k; if (k) { box(c, w * (.58 + o), y, bw * k, h * .065, 3); c.fill(); } });
        if (k > 0 && k < 1) { c.globalAlpha = 1; dot(c, w * (.38 + .18 * k), h * .5 + (y + h * .03 - h * .5) * k, 3.5); }
      }
    },
    // Form fields fill in turn; the one it skips is outlined.
    form(c, w, h, t) {
      const n = 4, live = (t * .9) % (n + 1.5), bw = w * .64, x = w * .18;
      for (let i = 0; i < n; i++) {
        const y = h * (.12 + i * .205), k = Math.max(0, Math.min(1, live - i));
        c.globalAlpha = .5; box(c, x, y, bw * [.3, .42, .26, .36][i], h * .03, 2); c.fill();
        c.lineWidth = 1.4;
        if (i === 2) { c.globalAlpha = .35 + k * .65; c.setLineDash([5, 5]); box(c, x, y + h * .055, bw, h * .095, 4); c.stroke(); c.setLineDash([]); continue; }
        c.globalAlpha = .14; box(c, x, y + h * .055, bw, h * .095, 4); c.fill();
        if (k) { c.globalAlpha = .9; box(c, x, y + h * .055, bw * [.8, .62, 0, .9][i] * k, h * .095, 4); c.fill(); }
      }
    },
    sunrise(c, w, h, t) {
      const hz = h * .64, R = Math.min(w, h) * .2, cy = hz - R * (.35 + Math.sin(t * .35) * .3);
      c.save(); c.beginPath(); c.rect(0, 0, w, hz); c.clip();
      for (let i = 5; i > 0; i--) { c.globalAlpha = .07; dot(c, w / 2, cy, R * (1 + i * .42) + Math.sin(t + i) * 2); }
      c.globalAlpha = 1; dot(c, w / 2, cy, R); c.restore();
      c.lineWidth = 1.4; c.globalAlpha = .8; line(c, 0, hz, w, hz);
      for (let i = 0; i < 8; i++) {
        const y = hz + (h - hz) * ((i + .7) / 8.2), l = R * (1.05 - i * .07) + Math.sin(t * 1.3 + i * 1.7) * R * .28, x = w / 2 + Math.sin(t * .8 + i * 2.3) * 7;
        c.globalAlpha = .8 - i * .08; box(c, x - l, y, l * 2, 2.5, 1); c.fill();
      }
    }
  };

  const views = $$('canvas[data-vis]').map(el => ({ el, c: el.getContext('2d'), seen: false, ink: '', p: null }));
  function paint(v, t) {
    const w = v.el.clientWidth, h = v.el.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (!w || !h) return;
    if (v.el.width !== Math.round(w * d) || v.el.height !== Math.round(h * d)) { v.el.width = Math.round(w * d); v.el.height = Math.round(h * d); }
    v.c.setTransform(d, 0, 0, d, 0, 0);
    v.c.clearRect(0, 0, w, h);
    v.c.globalAlpha = 1;
    v.c.fillStyle = v.c.strokeStyle = v.ink;
    draw[v.el.dataset.vis](v.c, w, h, t, v.ink, v.p);
  }
  const paintStill = () => { if (still) views.forEach(v => paint(v, 2.4)); };
  const ink = getComputedStyle(root).getPropertyValue('--media-ink').trim();
  views.forEach(v => { v.ink = ink; });

  if (still) new ResizeObserver(paintStill).observe(document.body);
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { views.find(v => v.el === e.target).seen = e.isIntersecting; }));
    views.forEach(v => io.observe(v.el));
    const loop = ms => { views.forEach(v => v.seen && paint(v, ms / 1000)); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    const net = views.find(v => v.el.dataset.vis === 'network');
    net.el.addEventListener('pointermove', e => { net.p = [e.offsetX, e.offsetY]; });
    net.el.addEventListener('pointerleave', () => { net.p = null; });
  }

  /* ---------- Selected work list changes the visual above it ---------- */
  const rows = $$('[data-show]');
  rows.forEach(a => ['pointerenter', 'focus'].forEach(ev => a.addEventListener(ev, () => {
    rows.forEach(r => r.classList.toggle('on', r === a));
    $('#work-vis').dataset.vis = a.dataset.show;
    paintStill();
  })));

  intro();
})();
