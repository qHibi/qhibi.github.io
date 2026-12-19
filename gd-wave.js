/* Geometry Dash waves zigzagging across the sky (#sky). Self-contained: draws on its own canvas. */
(() => {
  'use strict';
  const sky = document.getElementById('sky');
  if (!sky || matchMedia('(prefers-reduced-motion:reduce)').matches) return;

  const BASE = new URL('./', document.currentScript ? document.currentScript.src : location.href).href;
  const sprite = new Image();
  sprite.src = BASE + 'assets/wave.png';

  const cv = document.createElement('canvas');
  cv.id = 'gdwave';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  sky.appendChild(cv);
  const cx = cv.getContext('2d');

  let W = 0, H = 0, S = 1;
  function fit() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    S = Math.min(1.15, Math.max(.7, Math.min(W, H) / 800));
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    cx.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener('resize', fit); addEventListener('orientationchange', fit); fit();

  const rnd = (a, b) => a + Math.random() * (b - a);
  const QUARTER = Math.PI / 4;
  const waves = [];

  /* A wave flies along one axis (right, left, down or up) and moves at 45 degrees either side of it,
     flipping like a held / released click. */
  function spawn() {
    const horizontal = Math.random() < .72;
    const axis = horizontal ? (Math.random() < .5 ? 0 : Math.PI) : (Math.random() < .5 ? Math.PI / 2 : -Math.PI / 2);
    const m = 70;
    let x, y;
    if (horizontal) { x = axis === 0 ? -m : W + m; y = rnd(.08, .92) * H; }
    else { y = axis > 0 ? -m : H + m; x = rnd(.05, .95) * W; }
    const travel = horizontal ? W : H;
    const speed = Math.min(620, Math.max(250, travel / rnd(2.4, 3.8))) * (.85 + S * .15);
    const w = {
      axis, horizontal, speed, sign: Math.random() < .5 ? -1 : 1,
      x, y, flipIn: rnd(.2, .8), done: false,
      len: Math.min(W, H) * rnd(.7, 1.1) + 120, hue: 0,
      v: [{ x, y }, { x, y }],
    };
    waves.push(w);
  }

  const dir = w => w.axis + w.sign * QUARTER;

  function update(w, dt) {
    if (w.done) { trim(w.v, w.speed * dt); return; }
    w.flipIn -= dt;
    const a = dir(w), vx = Math.cos(a), vy = Math.sin(a), edge = 36 * S;
    /* bounce off the screen edges so it keeps zigzagging inside the sky */
    let flip = w.flipIn <= 0;
    if (w.horizontal) { if ((vy > 0 && w.y > H - edge) || (vy < 0 && w.y < edge)) flip = true; }
    else { if ((vx > 0 && w.x > W - edge) || (vx < 0 && w.x < edge)) flip = true; }
    if (flip) { w.sign = -w.sign; w.flipIn = rnd(.2, .85); w.v.push({ x: w.x, y: w.y }); }
    const a2 = dir(w);
    w.x += Math.cos(a2) * w.speed * dt; w.y += Math.sin(a2) * w.speed * dt;
    const hd = w.v[w.v.length - 1]; hd.x = w.x; hd.y = w.y;
    const o = 90;
    if (w.x < -o || w.x > W + o || w.y < -o || w.y > H + o) w.done = true;
    const over = pathLen(w.v) - w.len; if (over > 0) trim(w.v, over);
  }

  function pathLen(v) { let s = 0; for (let i = 1; i < v.length; i++) s += Math.hypot(v[i].x - v[i - 1].x, v[i].y - v[i - 1].y); return s; }
  function trim(v, cut) {
    while (v.length > 1 && cut > 0) {
      const a = v[0], b = v[1], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l <= cut) { cut -= l; v.shift(); }
      else { const k = cut / l; a.x += (b.x - a.x) * k; a.y += (b.y - a.y) * k; cut = 0; }
    }
  }

  /* each straight piece gets its own gradient so the tail fades out along the path */
  function stroke(w, width, rgb, alphaMax) {
    const v = w.v, total = pathLen(v), fade = Math.max(60, total * .55);
    let d = 0;
    cx.lineCap = 'square';
    for (let i = 1; i < v.length; i++) {
      const a = v[i - 1], b = v[i], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l < .01) continue;
      const g = cx.createLinearGradient(a.x, a.y, b.x, b.y);
      g.addColorStop(0, `rgba(${rgb},${alphaMax * Math.min(1, (total - (total - d)) / fade)})`);
      g.addColorStop(1, `rgba(${rgb},${alphaMax * Math.min(1, (d + l) / fade)})`);
      cx.strokeStyle = g; cx.lineWidth = width;
      cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
      d += l;
    }
  }

  function render(w) {
    if (w.v.length < 2) return;
    const tw = 7 * S;
    stroke(w, tw * 3.4, '255,225,80', .2);   // glow
    stroke(w, tw * 1.5, '255,214,31', 1);    // body (site yellow)
    stroke(w, tw * .7, '255,255,255', 1);    // white core
    if (!w.done && sprite.complete && sprite.naturalWidth) {
      const a = dir(w), sw = 44 * S, sh = sw * sprite.naturalHeight / sprite.naturalWidth;
      cx.save(); cx.translate(w.x, w.y); cx.rotate(a);
      cx.drawImage(sprite, -sw * .62, -sh / 2, sw, sh);
      cx.restore();
    }
  }

  let last = 0, nextSpawn = 0, started = false;
  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
    if (!started) {
      if (!document.body.classList.contains('live')) return;   // wait for the intro to finish
      started = true; nextSpawn = ts + 700;
    }
    if (ts >= nextSpawn && waves.length < 3) { spawn(); nextSpawn = ts + rnd(1500, 3800); }
    if (!waves.length) return;
    cx.clearRect(0, 0, W, H);
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i]; update(w, dt);
      if (w.done && w.v.length < 2) { waves.splice(i, 1); continue; }
      render(w);
    }
    if (!waves.length) cx.clearRect(0, 0, W, H);
  }
  requestAnimationFrame(frame);
})();
