/* Geometry Dash waves in the sky background.
   They travel only left -> right or right -> left, zigzagging at 45 degrees, and sit in the background layer
   (#sky). Scrolling moves them up with parallax so they read as being far behind the page.

   Why the parallax is not done in JS: scrolling runs on the compositor, a script only hears about it a frame
   later, so redrawing the waves from scrollY always trails the page ("delayed" look). Instead the waves live on a
   tall canvas that never redraws because of scrolling, and the canvas is moved by a CSS scroll-driven animation
   (compositor, in sync with the page). Browsers without it fall back to a scroll listener. */
(() => {
  'use strict';
  const sky = document.getElementById('sky');
  if (!sky || matchMedia('(prefers-reduced-motion:reduce)').matches) return;

  const SPEED = 1.32;                       // time scale: 1.32x the original pace
  const PAR = .4;                           // wave layer scrolls at 40% of the page speed
  const BASE = new URL('./', document.currentScript ? document.currentScript.src : location.href).href;
  const sprite = new Image();
  sprite.src = BASE + 'assets/wave.png';

  const native = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline', 'scroll()'));
  const st = document.createElement('style');
  st.textContent = '#sky{overflow:hidden}#gdwave{position:absolute;left:0;top:0;width:100%;pointer-events:none;will-change:transform}'
    + (native ? '@keyframes gdpar{to{transform:translate3d(0,calc(var(--wt,0px)*-1),0)}}#gdwave{animation:gdpar linear both;animation-timeline:scroll(root block)}' : '');
  document.head.appendChild(st);

  const cv = document.createElement('canvas');
  cv.id = 'gdwave';
  cv.setAttribute('aria-hidden', 'true');
  sky.appendChild(cv);
  const cx = cv.getContext('2d');
  /* 100lvh: the tallest viewport, so the size does not change when the mobile address bar slides away */
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);

  let W = 0, H = 0, CH = 0, TRAVEL = 0, K = 0, S = 1;
  function fit() {
    const w = sky.clientWidth || innerWidth, h = probe.clientHeight || innerHeight;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - h);
    const travel = Math.min(PAR * maxScroll, 1.2 * h);          // how far the layer moves over the whole page
    const k = maxScroll ? travel / maxScroll : 0;
    const ch = Math.round(h + travel);
    K = k;
    if (w === W && h === H && Math.abs(ch - CH) < 60) return;   // ignore tiny height changes
    W = w; H = h; CH = ch; TRAVEL = travel; S = Math.min(1.15, Math.max(.7, Math.min(W, H) / 800));
    let d = Math.min(devicePixelRatio || 1, 2);
    while (d > 1 && W * d * CH * d > 8e6) d -= .25;              // keep the buffer a sane size
    cv.style.height = CH + 'px'; cv.style.setProperty('--wt', TRAVEL + 'px');
    cv.width = Math.round(W * d); cv.height = Math.round(CH * d);
    cx.setTransform(d, 0, 0, d, 0, 0);
    shift();
  }
  function shift() { if (!native) cv.style.transform = 'translate3d(0,' + (-(window.scrollY || 0) * K).toFixed(2) + 'px,0)'; }
  if (!native) addEventListener('scroll', shift, { passive: true });
  let ft; const refit = () => { clearTimeout(ft); ft = setTimeout(fit, 150); };
  addEventListener('resize', refit); addEventListener('orientationchange', refit); addEventListener('load', refit);
  if ('ResizeObserver' in window) new ResizeObserver(refit).observe(document.body);
  fit();

  const rnd = (a, b) => a + Math.random() * (b - a);
  const Q = Math.SQRT1_2;                   // cos/sin of 45 degrees
  const MARGIN = 70;
  const waves = [];

  /* y is in layer coordinates: at scroll s the visible window is [K*s, K*s + H] */
  function spawn() {
    const dir = Math.random() < .5 ? 1 : -1;
    const bh = rnd(.1, .3) * H, cy = K * (window.scrollY || 0) + rnd(.02, 1.0) * H, x = dir > 0 ? -MARGIN : W + MARGIN;
    const y = cy + rnd(-bh, bh) * .5;
    waves.push({
      dir, sign: Math.random() < .5 ? -1 : 1, x, y,
      cy, bh, drift: rnd(-25, 25),
      speed: Math.min(620, Math.max(250, W / rnd(2.4, 3.8))) * (.85 + S * .15),
      flipIn: rnd(.2, .8), done: false,
      len: Math.min(W, H) * rnd(.7, 1.1) + 120,
      v: [{ x, y }, { x, y }],
    });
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
    if (!waves.length) { if (dirty) { cx.clearRect(0, 0, W, CH); dirty = false; } return; }
    cx.clearRect(0, 0, W, CH); dirty = true;
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i]; update(w, dt);
      if (w.done && w.v.length < 2) { waves.splice(i, 1); continue; }
      render(w);
    }
  }
  requestAnimationFrame(frame);
})();
