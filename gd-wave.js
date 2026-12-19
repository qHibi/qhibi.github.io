/* Geometry Dash waves that zigzag across the whole screen, in every direction.
   Fixed to the viewport (own canvas above the page, below the nav), so scrolling never moves them. */
(() => {
  'use strict';
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;

  const SPEED = 1.32;                       // overall speed multiplier
  const BASE = new URL('./', document.currentScript ? document.currentScript.src : location.href).href;
  const sprite = new Image();
  sprite.src = BASE + 'assets/wave.png';

  const cv = document.createElement('canvas');
  cv.id = 'gdwave';
  cv.setAttribute('aria-hidden', 'true');
  /* 100lvh keeps the size constant when the mobile address bar slides in and out while scrolling */
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100vh;height:100lvh;z-index:10;pointer-events:none';
  document.body.appendChild(cv);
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
  const Q = Math.PI / 4;
  const waves = [];
  const MARGIN = 70;

  /* start just outside a random edge, aimed at a random point on screen, so travel goes any direction */
  function spawn() {
    const per = 2 * (W + H), p = Math.random() * per;
    let x, y;
    if (p < W) { x = p; y = -MARGIN; }
    else if (p < W + H) { x = W + MARGIN; y = p - W; }
    else if (p < 2 * W + H) { x = p - W - H; y = H + MARGIN; }
    else { x = -MARGIN; y = p - 2 * W - H; }
    const tx = rnd(.15, .85) * W, ty = rnd(.15, .85) * H;
    const axis = Math.atan2(ty - y, tx - x);
    waves.push({
      axis, sign: Math.random() < .5 ? -1 : 1, x, y,
      speed: rnd(300, 520) * (.85 + S * .15),
      flipIn: rnd(.2, .8), life: rnd(6, 11), age: 0,
      entered: false, leaving: false, done: false,
      len: Math.min(W, H) * rnd(.7, 1.1) + 120,
      v: [{ x, y }, { x, y }],
    });
  }

  const heading = w => w.axis + w.sign * Q;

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
    w.age += dt; w.flipIn -= dt;
    if (w.age > w.life) w.leaving = true;
    const inside = w.x > 0 && w.x < W && w.y > 0 && w.y < H;
    if (inside) w.entered = true;

    const a = heading(w), vx = Math.cos(a), vy = Math.sin(a), edge = 30 * S;
    let turned = false;
    if (w.entered && !w.leaving) {
      /* reflect off the screen edges so it keeps zigzagging inside */
      if ((w.x < edge && vx < 0) || (w.x > W - edge && vx > 0)) { w.axis = Math.PI - w.axis; w.sign = -w.sign; turned = true; }
      else if ((w.y < edge && vy < 0) || (w.y > H - edge && vy > 0)) { w.axis = -w.axis; w.sign = -w.sign; turned = true; }
    }
    if (!turned && w.flipIn <= 0) {         // a click: flip between the two diagonals, drifting the axis a little
      w.sign = -w.sign; w.axis += rnd(-.3, .3); w.flipIn = rnd(.2, .85); turned = true;
    }
    if (turned) w.v.push({ x: w.x, y: w.y });

    const h = heading(w);
    w.x += Math.cos(h) * w.speed * dt; w.y += Math.sin(h) * w.speed * dt;
    const hd = w.v[w.v.length - 1]; hd.x = w.x; hd.y = w.y;

    const o = MARGIN + 20;
    if ((w.x < -o || w.x > W + o || w.y < -o || w.y > H + o) && (w.entered || w.age > 4)) w.done = true;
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
      cx.save(); cx.translate(w.x, w.y); cx.rotate(heading(w));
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
    if (ts >= nextSpawn && waves.length < 3) { spawn(); nextSpawn = ts + rnd(1200, 3000); }
    if (!waves.length) { if (dirty) { cx.clearRect(0, 0, W, H); dirty = false; } return; }
    cx.clearRect(0, 0, W, H); dirty = true;
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i]; update(w, dt);
      if (w.done && w.v.length < 2) { waves.splice(i, 1); continue; }
      render(w);
    }
  }
  requestAnimationFrame(frame);
})();
