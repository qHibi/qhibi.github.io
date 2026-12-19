/* osu!mania widget: 7K autoplay of assets/yume.chart.json, synced to the page audio.
   Deliberately plain (circles + combo) so it stays cheap to draw. */
(() => {
  'use strict';
  const slot = document.getElementById('mania-slot');
  const au = window.AUDIO;
  if (!slot || !au) return;

  const BASE = new URL('./', document.currentScript ? document.currentScript.src : location.href).href;
  const APPROACH = 800;                                   // ms a note is visible before it is hit
  /* white blue white yellow white blue white */
  const COL = ['#ffffff', '#4da3ff', '#ffffff', '#ffd21f', '#ffffff', '#4da3ff', '#ffffff'];
  const COLA = ['rgba(255,255,255,.6)', 'rgba(77,163,255,.6)', 'rgba(255,255,255,.6)', 'rgba(255,210,31,.6)',
                'rgba(255,255,255,.6)', 'rgba(77,163,255,.6)', 'rgba(255,255,255,.6)'];
  let KEYS = 7;

  slot.innerHTML = '<canvas class="mania-cv" role="img" aria-label="osu!mania: 7K autoplay of Yume wo Tabanete"></canvas>';
  const cv = slot.firstChild, cx = cv.getContext('2d', { alpha: false });

  let T = [], L = [], E = [], maxLen = 0, ready = false, failed = false;
  fetch(BASE + 'assets/yume.chart.json').then(r => r.json()).then(c => {
    KEYS = c.keys || 7;
    const ns = c.notes.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    T = ns.map(n => n[0]); L = ns.map(n => n[1]); E = ns.map(n => n[2] || 0);
    maxLen = E.reduce((m, e, i) => Math.max(m, e ? e - T[i] : 0), 0);
    ready = true; lastKey = '';
  }).catch(() => { failed = true; lastKey = ''; });

  const lb = x => { let lo = 0, hi = T.length; while (lo < hi) { const m = (lo + hi) >> 1; if (T[m] < x) lo = m + 1; else hi = m; } return lo; };
  const col = l => COL[KEYS === 7 ? l : l % 2 ? 1 : 0] || '#fff';
  const cola = l => COLA[KEYS === 7 ? l : l % 2 ? 1 : 0] || COLA[0];

  let W = 0, H = 0, lastKey = '';
  function fit() {
    const d = Math.min(devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
    W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    cx.setTransform(d, 0, 0, d, 0, 0); lastKey = '';
  }
  new ResizeObserver(fit).observe(cv); fit();

  let visible = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(cv);

  function circle(x, y, r, fill) { cx.beginPath(); cx.arc(x, y, r, 0, 6.2832); cx.fillStyle = fill; cx.fill(); }

  function draw() {
    requestAnimationFrame(draw);
    if (!visible || !W) return;
    const t = au.currentTime * 1000, key = (t | 0) + ':' + (ready ? 1 : 0);
    if (key === lastKey && au.paused) return;              // nothing changed, skip the repaint
    lastKey = key;

    cx.fillStyle = '#06080b'; cx.fillRect(0, 0, W, H);
    const px = W * .04, pw = W - px * 2, lw = pw / KEYS, hitY = H - lw * .75, spd = (hitY + lw) / APPROACH;
    cx.fillStyle = 'rgba(255,255,255,.12)';
    for (let i = 0; i <= KEYS; i++) cx.fillRect(px + i * lw - .5, 0, 1, H);

    if (!ready) {
      cx.fillStyle = 'rgba(255,255,255,.7)'; cx.font = '700 15px Gatilca,sans-serif'; cx.textAlign = 'center';
      cx.fillText(failed ? 'chart failed to load' : 'loading chart…', W / 2, H / 2);
      return;
    }

    const r = lw * .42, bw = lw * .46;
    cx.lineWidth = 2; cx.strokeStyle = 'rgba(255,255,255,.4)';
    for (let l = 0; l < KEYS; l++) { cx.beginPath(); cx.arc(px + l * lw + lw / 2, hitY, r, 0, 6.2832); cx.stroke(); }

    const lim = t + APPROACH + 60, i0 = lb(t - maxLen - 60);
    for (let i = i0; i < T.length && T[i] <= lim; i++) {
      const l = L[i], x = px + l * lw + lw / 2;
      if (E[i]) {
        if (E[i] < t) continue;
        const yh = T[i] <= t ? hitY : hitY - (T[i] - t) * spd, yt = hitY - (E[i] - t) * spd;
        const top = Math.max(yt, -r);
        cx.fillStyle = cola(l); cx.fillRect(x - bw / 2, top, bw, yh - top);
        circle(x, yh, r, col(l));
      } else if (T[i] >= t) {
        circle(x, hitY - (T[i] - t) * spd, r, col(l));
      }
    }

    const combo = lb(t + .5);
    if (combo > 0) {
      cx.textAlign = 'center'; cx.fillStyle = 'rgba(255,255,255,.5)';
      cx.font = `700 ${Math.round(lw * .62)}px 'Space Grotesk',Gatilca,sans-serif`;
      cx.fillText(combo + 'x', W / 2, H * .3);
    }
  }
  requestAnimationFrame(draw);
})();
