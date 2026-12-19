/* Geometry Dash waves in the sky background.
   They travel only left -> right or right -> left, zigzagging at 45 degrees, and sit in the background layer
   (#sky). Scrolling the page moves them up with parallax, so they read as being far behind the page. */
(() => {
  'use strict';
  const sky = document.getElementById('sky');
  if (!sky || matchMedia('(prefers-reduced-motion:reduce)').matches) return;

  const SPEED = 1.32;                       // time scale: 1.32x the original pace
  const PARALLAX = .4;                      // wave layer scrolls at 40% of the page speed
  const BASE = new URL('./', document.currentScript ? document.currentScript.src : location.href).href;
  const sprite = new Image();
  sprite.src = BASE + 'assets/wave.png';

  const cv = document.createElement('canvas');
  cv.id = 'gdwave';
  cv.setAttribute('aria-hidden', 'true');
  /* 100lvh: stays the same size when the mobile address bar slides in and out while scrolling */
  cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100vh;height:100lvh;pointer-events:none';
  sky.appendChild(cv);
  const cx = cv.getContext('2d');

  let W = 0, H = 0, S = 1;
  function fit() {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h || (w === W && h === H)) return;
    const d = Math.min(devicePixelRatio || 1, 2);
    W = w; H = h; S = Math.min(1.15, Math.max(.7, Math.min(W, H) / 800));
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    cx.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener('resize', fit); addEventListener('orientationchange', fit); fit();

  const rnd = (a, b) => a + Math.random() * (b - a);
  const Q = Math.SQRT1_2;                   // cos/sin of 45 degrees
  const MARGIN = 70;
  const waves = [];
  const scroll = () => (window.scrollY || document.documentElement.scrollTop || 0) * PARALLAX;

  /* y values are in "layer" coordinates; the layer is drawn shifted up by the scroll offset */
  function spawn() {
    const dir = Math.random() < .5 ? 1 : -1;
    const bh = rnd(.1, .3) * H, cy = scroll() + rnd(.02, 1.0) * H, x = dir > 0 ? -MARGIN : W + MARGIN;
    waves.push({
      dir, sign: Math.random() < .5 ? -1 : 1, x, y: cy + rnd(-bh, bh) * .5,
      cy, bh, drift: rnd(-25, 25),
      speed: Math.min(620, Math.max(250, W / rnd(2.4, 3.8))) * (.85 + S * .15),
      flipIn: rnd(.2, .8), done: false,
      len: Math.min(W, H) * rnd(.7, 1.1) + 120,
      v: [{ x, y: 0 }, { x, y: 0 }],
    });
    const w = waves[waves.length - 1]; w.v[0].y = w.v[1].y = w.y;
  }

  function pathLen(v) { let s = 0; for (let i = 1; i < v.length; i++) s += Math.hypot(v[i].x - v[i - 1].x, v[i].y - v[i - 1].y); return s; }
  function trim(v, cut) {
    while (v.length > 1 && cut > 0) {
      const a = v[0], b = v[1], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l <= cut) { cut -= l; v.shift(); }
      else { const k = cut / l; a.x += (b.x - a.x) * k; a.y += (b.y - a.y) * k; cut = 0; }
    }
  }

  function update(w, dt) {
    dt *= SPEED;
    if (w.done) { trim(w.v, w.speed * dt); return; }
    w.flipIn -= dt; w.cy += w.drift * dt;
    let flip = w.flipIn <= 0;
    /* stay inside this wave's own band, like hitting a ceiling and floor */
    if ((w.sign < 0 && w.y < w.cy - w.bh) || (w.sign > 0 && w.y > w.cy + w.bh)) flip = true;
    if (flip) { w.sign = -w.sign; w.flipIn = rnd(.2, .85); w.v.push({ x: w.x, y: w.y }); }
    w.x += w.dir * Q * w.speed * dt; w.y += w.sign * Q * w.speed * dt;
    const hd = w.v[w.v.length - 1]; hd.x = w.x; hd.y = w.y;
    if ((w.dir > 0 && w.x > W + MARGIN) || (w.dir < 0 && w.x < -MARGIN)) w.done = true;
    const over = pathLen(w.v) - w.len; if (over > 0) trim(w.v, over);
  }

  function line(v) { cx.beginPath(); cx.moveTo(v[0].x, v[0].y); for (let i = 1; i < v.length; i++) cx.lineTo(v[i].x, v[i].y); cx.stroke(); }

  function render(w) {
    if (w.v.length < 2) return;
    cx.lineJoin = 'miter'; cx.miterLimit = 6; cx.lineCap = 'butt';
    cx.lineWidth = 10 * S; cx.strokeStyle = '#ffd21f'; line(w.v);
    cx.lineWidth = 4.5 * S; cx.strokeStyle = '#fff'; line(w.v);
    if (!w.done && sprite.complete && sprite.naturalWidth) {
      const sw = 44 * S, sh = sw * sprite.naturalHeight / sprite.naturalWidth;
      cx.save(); cx.translate(w.x, w.y); cx.rotate(Math.atan2(w.sign, w.dir));
      cx.drawImage(sprite, -sw * .62, -sh / 2, sw, sh);
      cx.restore();
    }
  }

  let last = 0, nextSpawn = 0, started = false, dirty = false;
  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
    if (!started) {
      if (!document.body.classList.contains('live')) return;   // wait for the intro to finish
      started = true; nextSpawn = ts + 600;
    }
    if (document.hidden) return;
    if (ts >= nextSpawn && waves.length < 4) { spawn(); nextSpawn = ts + rnd(1100, 2800); }
    if (!waves.length) { if (dirty) { cx.clearRect(0, 0, W, H); dirty = false; } return; }
    cx.clearRect(0, 0, W, H); dirty = true;
    const off = scroll();
    cx.save(); cx.translate(0, -off);
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i]; update(w, dt);
      if (w.done && w.v.length < 2) { waves.splice(i, 1); continue; }
      if (w.y - off > -120 && w.y - off < H + 120 || w.v.some(p => p.y - off > -60 && p.y - off < H + 60)) render(w);
    }
    cx.restore();
  }
  requestAnimationFrame(frame);
})();
