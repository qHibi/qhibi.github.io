/* osu!mania widget: 4K, white circle skin, autoplays assets/yume.chart.json in sync with the page's audio. */
(() => {
  'use strict';
  const slot = document.getElementById('mania-slot');
  const au = window.AUDIO;
  if (!slot || !au) return;

  const BASE = new URL('./', document.currentScript ? document.currentScript.src : location.href).href;
  const KEYS = 4, APPROACH = 780;           // ms a note is visible before it is hit

  slot.innerHTML = '<canvas class="mania-cv" role="img" aria-label="osu!mania: autoplay of Yume wo Tabanete, 4 keys"></canvas>';
  const cv = slot.firstChild, cx = cv.getContext('2d');

  let T = [], L = [], E = [], maxLen = 0, ready = false, failed = false;
  fetch(BASE + 'assets/yume.chart.json').then(r => r.json()).then(c => {
    const ns = c.notes.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    T = ns.map(n => n[0]); L = ns.map(n => n[1]); E = ns.map(n => n[2] || 0);
    maxLen = E.reduce((m, e, i) => Math.max(m, e ? e - T[i] : 0), 0);
    ready = true;
  }).catch(() => { failed = true; });

  const lb = x => { let lo = 0, hi = T.length; while (lo < hi) { const m = (lo + hi) >> 1; if (T[m] < x) lo = m + 1; else hi = m; } return lo; };

  let W = 0, H = 0;
  function fit() {
    const d = Math.min(devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
    W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    cx.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener('resize', fit); new ResizeObserver(fit).observe(cv); fit();

  let visible = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(cv);

  const flash = new Float32Array(KEYS).fill(-1e9);   // last tap time per lane
  let fx = [], lastT = 0;

  function circle(x, y, r, fill, stroke, lw) {
    cx.beginPath(); cx.arc(x, y, r, 0, 6.2832);
    if (fill) { cx.fillStyle = fill; cx.fill(); }
    if (stroke) { cx.lineWidth = lw || 2; cx.strokeStyle = stroke; cx.stroke(); }
  }

  function draw() {
    requestAnimationFrame(draw);
    if (!visible || !W) return;
    const t = au.currentTime * 1000;
    cx.clearRect(0, 0, W, H);

    /* playfield */
    const px = W * .06, pw = W - px * 2, lw = pw / KEYS, hitY = H - lw * .78, spd = (hitY + lw) / APPROACH;
    cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillRect(px, 0, pw, H);
    cx.fillStyle = 'rgba(255,255,255,.14)';
    for (let i = 0; i <= KEYS; i++) cx.fillRect(px + i * lw - 1, 0, 2, H);

    if (!ready) {
      cx.fillStyle = 'rgba(255,255,255,.7)'; cx.font = '700 15px Gatilca,sans-serif'; cx.textAlign = 'center';
      cx.fillText(failed ? 'chart failed to load' : 'loading chart…', W / 2, H / 2);
      return;
    }

    const r = lw * .42, bw = lw * .5;
    const yOf = tt => hitY - (tt - t) * spd;
    const i0 = lb(t - maxLen - 60);

    /* what is being held right now / what was just tapped */
    const down = [false, false, false, false];
    const fwd = t - lastT;
    if (fwd < 0 || fwd > 160) fx = [];                       // seeked: drop effects, no burst
    for (let i = i0; i < T.length && T[i] <= t; i++) {
      if (E[i] && E[i] > t) down[L[i]] = true;
      if (fwd > 0 && fwd <= 160 && T[i] > lastT) { flash[L[i]] = t; fx.push({ l: L[i], t }); }
    }
    lastT = t;

    /* lane glow while a key is "down" */
    for (let l = 0; l < KEYS; l++) {
      const a = down[l] ? .5 : Math.max(0, 1 - (t - flash[l]) / 140) * .5;
      if (a <= .01) continue;
      const g = cx.createLinearGradient(0, hitY, 0, hitY - H * .55);
      g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = g; cx.fillRect(px + l * lw, hitY - H * .55, lw, H * .55 + r);
    }

    /* receptors */
    for (let l = 0; l < KEYS; l++) {
      const x = px + l * lw + lw / 2, on = down[l] || t - flash[l] < 110;
      circle(x, hitY, r, on ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.08)', 'rgba(255,255,255,.75)', 3);
    }

    /* notes */
    const lim = t + APPROACH + 80;
    for (let i = i0; i < T.length && T[i] <= lim; i++) {
      const l = L[i], x = px + l * lw + lw / 2;
      if (E[i]) {
        if (E[i] < t) continue;
        const held = T[i] <= t, yh = held ? hitY : yOf(T[i]), yt = yOf(E[i]);
        if (yt > H + r) continue;
        cx.fillStyle = held ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.72)';
        const top = Math.max(yt, -r), rad = bw / 2;
        cx.beginPath(); cx.roundRect(x - rad, top, bw, yh - top, rad); cx.fill();
        if (yt > -r) circle(x, yt, bw * .62, '#fff');                      // tail cap
        circle(x, yh, r, '#fff', 'rgba(150,200,255,.9)', 2);               // head
      } else {
        if (T[i] < t) continue;
        const y = yOf(T[i]); if (y > H + r) continue;
        circle(x, y, r, '#fff', 'rgba(150,200,255,.9)', 2);
      }
    }

    /* hit rings */
    fx = fx.filter(f => t - f.t < 300);
    for (const f of fx) {
      const k = (t - f.t) / 300, x = px + f.l * lw + lw / 2;
      circle(x, hitY, r * (1 + k * .7), null, `rgba(255,255,255,${(1 - k) * .9})`, 3 * (1 - k) + 1);
    }

    /* combo + label */
    const combo = lb(t + .5);
    if (combo > 1 && t > 0) {
      cx.textAlign = 'center'; cx.fillStyle = 'rgba(255,255,255,.55)';
      cx.font = `700 ${Math.round(lw * .5)}px 'Space Grotesk',Gatilca,sans-serif`;
      cx.fillText(combo + 'x', W / 2, H * .42);
    }
    cx.textAlign = 'left'; cx.fillStyle = 'rgba(255,255,255,.6)'; cx.font = '700 12px Gatilca,sans-serif';
    cx.fillText('AUTO · 4K', px + 8, 18);
  }
  requestAnimationFrame(draw);
})();
