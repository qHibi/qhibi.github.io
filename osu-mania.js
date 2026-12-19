/* osu!mania widget: 7K autoplay of assets/yume.chart.json, synced to the page audio.

   Smoothness: audio.currentTime only advances in coarse, uneven steps, so notes driven straight from it
   stutter. The widget runs its own clock off the frame timestamp and only nudges it toward the audio time.
   Effects are drawn from pre-rendered sprites (no gradients are built per frame). */
(() => {
  'use strict';
  const slot = document.getElementById('mania-slot');
  const au = window.AUDIO;
  if (!slot || !au) return;

  const BASE = new URL('./', document.currentScript ? document.currentScript.src : location.href).href;
  const APPROACH = 800;                                   // ms a note is visible before it is hit
  /* white blue white yellow white blue white */
  const RGB = { w: '255,255,255', b: '77,163,255', y: '255,210,31' };
  const SEQ = ['w', 'b', 'w', 'y', 'w', 'b', 'w'];
  let KEYS = 7;
  const ck = l => (KEYS === 7 ? SEQ[l] : l % 2 ? 'b' : 'w');
  const solid = k => 'rgb(' + RGB[k] + ')';
  const alpha = (k, a) => 'rgba(' + RGB[k] + ',' + a + ')';

  slot.innerHTML = '<canvas class="mania-cv" role="img" aria-label="osu!mania: 7K autoplay of Yume wo Tabanete"></canvas>';
  const cv = slot.firstChild, cx = cv.getContext('2d', { alpha: false });

  let T = [], L = [], E = [], BR = [], maxLen = 0, ready = false, failed = false;
  fetch(BASE + 'assets/yume.chart.json').then(r => r.json()).then(c => {
    KEYS = c.keys || 7;
    const ns = c.notes.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    T = ns.map(n => n[0]); L = ns.map(n => n[1]); E = ns.map(n => n[2] || 0);
    BR = (c.breaks || []).filter(b => b[1] > b[0]);
    maxLen = E.reduce((m, e, i) => Math.max(m, e ? e - T[i] : 0), 0);
    ready = true; build(); dirty = true;
  }).catch(() => { failed = true; dirty = true; });

  const lb = x => { let lo = 0, hi = T.length; while (lo < hi) { const m = (lo + hi) >> 1; if (T[m] < x) lo = m + 1; else hi = m; } return lo; };

  /* ---------- layout + sprites ---------- */
  let W = 0, H = 0, D = 1, dirty = true;
  let px, pw, lw, hitY, spd, R;
  const sprites = {};
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * D)); c.height = Math.max(1, Math.ceil(h * D)); const g = c.getContext('2d'); g.scale(D, D); return [c, g]; };

  function build() {
    if (!W || !ready) return;
    px = W * .04; pw = W - px * 2; lw = pw / KEYS; hitY = H - lw * .75; spd = (hitY + lw) / APPROACH; R = lw * .42;
    const gh = H * .55;
    for (const k of ['w', 'b', 'y']) {
      const gt = gh + R;                                     // column light: brightest at the receptor, fading both ways
      let [c, g] = mk(lw, gt);
      let gr = g.createLinearGradient(0, 0, 0, gt); gr.addColorStop(0, alpha(k, 0)); gr.addColorStop(gh / gt, alpha(k, .6)); gr.addColorStop(1, alpha(k, 0));
      g.fillStyle = gr; g.fillRect(0, 0, lw, gt);
      sprites['col' + k] = [c, lw, gt];
      [c, g] = mk(R * 4, R * 4);                             // round halo
      gr = g.createRadialGradient(R * 2, R * 2, R * .4, R * 2, R * 2, R * 2); gr.addColorStop(0, alpha(k, .75)); gr.addColorStop(1, alpha(k, 0));
      g.fillStyle = gr; g.fillRect(0, 0, R * 4, R * 4);
      sprites['halo' + k] = [c, R * 4, R * 4];
    }
  }

  function fit() {
    D = Math.min(devicePixelRatio || 1, 2);
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height || (r.width === W && r.height === H)) return;
    W = r.width; H = r.height; cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    cx.setTransform(D, 0, 0, D, 0, 0); build(); dirty = true;
  }
  new ResizeObserver(fit).observe(cv); fit();

  let visible = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(cv);

  /* ---------- smooth clock ---------- */
  let clk = 0, lastTs = 0, lastA = -1;
  function clock(ts) {
    const a = au.currentTime * 1000, dt = lastTs ? ts - lastTs : 0; lastTs = ts;
    if (au.paused) { clk = a; lastA = a; return clk; }
    clk += dt * au.playbackRate;
    if (a !== lastA) {                                       // audio reported a new position
      lastA = a;
      const err = a - clk;
      if (Math.abs(err) > 120) clk = a; else clk += err * .12;
    }
    return clk;
  }

  /* ---------- effects state ---------- */
  const flash = new Float64Array(16).fill(-1e9);
  let rings = [], prevIdx = 0, bump = -1e9, lastKey = '';

  function circle(x, y, r, fill) { cx.beginPath(); cx.arc(x, y, r, 0, 6.2832); cx.fillStyle = fill; cx.fill(); }

  function draw(ts) {
    requestAnimationFrame(draw);
    if (!visible || !W) { lastTs = 0; return; }
    const t = clock(ts);
    const idxNow = ready ? lb(t + 1) : 0;                    // notes whose time has been reached
    const key = ((t * 10) | 0) + ':' + idxNow;
    if (!dirty && au.paused && key === lastKey) return;      // nothing changed
    lastKey = key; dirty = false;

    cx.fillStyle = '#06080b'; cx.fillRect(0, 0, W, H);

    if (!ready) {
      cx.fillStyle = 'rgba(255,255,255,.7)'; cx.font = '700 15px Gatilca,sans-serif'; cx.textAlign = 'center';
      cx.fillText(failed ? 'chart failed to load' : 'loading chart…', W / 2, H / 2);
      return;
    }

    /* hits: only count a normal forward step; a seek just resets the pointer */
    if (idxNow < prevIdx || idxNow - prevIdx > 40) prevIdx = idxNow;
    if (idxNow > prevIdx) {
      for (let i = prevIdx; i < idxNow; i++) { flash[L[i]] = t; rings.push(L[i], t); }
      bump = t; prevIdx = idxNow;
    }

    /* which lanes are held right now */
    const lim = t + APPROACH + 60, i0 = lb(t - maxLen - 60);
    let held = 0;
    for (let i = i0; i < T.length && T[i] <= t; i++) if (E[i] > t) held |= 1 << L[i];

    cx.fillStyle = 'rgba(255,255,255,.12)';
    for (let i = 0; i <= KEYS; i++) cx.fillRect(px + i * lw - .5, 0, 1, H);

    /* column light */
    for (let l = 0; l < KEYS; l++) {
      const a = held >> l & 1 ? .85 : Math.max(0, 1 - (t - flash[l]) / 200);
      if (a <= .01) continue;
      const s = sprites['col' + ck(l)]; cx.globalAlpha = a; cx.drawImage(s[0], px + l * lw, hitY - (s[2] - R), s[1], s[2]);
    }
    cx.globalAlpha = 1;

    /* receptors */
    cx.lineWidth = 2;
    for (let l = 0; l < KEYS; l++) {
      const x = px + l * lw + lw / 2, k = ck(l), on = held >> l & 1 ? 1 : Math.max(0, 1 - (t - flash[l]) / 160);
      const rr = R * (1 + .08 * on);
      if (on > .01) { cx.beginPath(); cx.arc(x, hitY, rr, 0, 6.2832); cx.fillStyle = alpha(k, .35 * on); cx.fill(); }
      cx.beginPath(); cx.arc(x, hitY, rr, 0, 6.2832); cx.strokeStyle = on > .01 ? alpha(k, .5 + .5 * on) : 'rgba(255,255,255,.4)'; cx.stroke();
    }

    /* notes */
    const bw = lw * .46;
    for (let i = i0; i < T.length && T[i] <= lim; i++) {
      const l = L[i], x = px + l * lw + lw / 2, k = ck(l);
      if (E[i]) {
        if (E[i] < t) continue;
        const isHeld = T[i] <= t, yh = isHeld ? hitY : hitY - (T[i] - t) * spd, yt = hitY - (E[i] - t) * spd, top = Math.max(yt, -R);
        cx.fillStyle = alpha(k, isHeld ? .8 : .55); cx.fillRect(x - bw / 2, top, bw, yh - top);
        if (yt > -R) circle(x, yt, bw * .6, alpha(k, isHeld ? .9 : .7));
        circle(x, yh, R, solid(k));
      } else if (T[i] >= t) {
        circle(x, hitY - (T[i] - t) * spd, R, solid(k));
      }
    }

    /* halo on held heads + expanding rings on hits */
    for (let l = 0; l < KEYS; l++) if (held >> l & 1) { const s = sprites['halo' + ck(l)]; cx.drawImage(s[0], px + l * lw + lw / 2 - s[1] / 2, hitY - s[2] / 2, s[1], s[2]); }
    if (rings.length) {
      const keep = [];
      for (let i = 0; i < rings.length; i += 2) {
        const k = (t - rings[i + 1]) / 320;
        if (k < 0 || k >= 1) continue;
        keep.push(rings[i], rings[i + 1]);
        cx.lineWidth = 3 * (1 - k) + 1; cx.strokeStyle = alpha(ck(rings[i]), (1 - k) * .9);
        cx.beginPath(); cx.arc(px + rings[i] * lw + lw / 2, hitY, R * (1 + k * .75), 0, 6.2832); cx.stroke();
      }
      rings = keep;
    }

    /* break */
    let brk = 0, bs = 0, be = 0;
    for (const b of BR) if (t >= b[0] && t <= b[1]) { bs = b[0]; be = b[1]; brk = Math.min(1, (t - bs) / 400, (be - t) / 400); break; }
    if (brk > 0) {
      cx.fillStyle = 'rgba(0,0,0,' + .4 * brk + ')'; cx.fillRect(0, 0, W, H);
      cx.globalAlpha = brk; cx.textAlign = 'center';
      cx.fillStyle = '#ffd21f'; cx.font = `700 ${Math.round(lw * .62)}px 'Space Grotesk',Gatilca,sans-serif`; cx.fillText('BREAK', W / 2, H * .36);
      cx.fillStyle = '#fff'; cx.font = `700 ${Math.round(lw * .4)}px 'Space Grotesk',Gatilca,sans-serif`; cx.fillText(Math.ceil((be - t) / 1000) + 's', W / 2, H * .36 + lw * .6);
      const bw2 = pw * .6, bx = W / 2 - bw2 / 2, by = H * .36 + lw * .85;
      cx.fillStyle = 'rgba(255,255,255,.2)'; cx.fillRect(bx, by, bw2, 4);
      cx.fillStyle = '#ffd21f'; cx.fillRect(bx, by, bw2 * Math.max(0, (be - t) / (be - bs)), 4);
      cx.globalAlpha = 1;
    } else if (idxNow > 0) {
      const s = 1 + .22 * Math.max(0, 1 - (t - bump) / 140);
      cx.save(); cx.translate(W / 2, H * .3); cx.scale(s, s);
      cx.textAlign = 'center'; cx.fillStyle = 'rgba(255,255,255,.55)';
      cx.font = `700 ${Math.round(lw * .62)}px 'Space Grotesk',Gatilca,sans-serif`; cx.fillText(idxNow + 'x', 0, 0);
      cx.restore();
    }
  }
  requestAnimationFrame(draw);
})();
