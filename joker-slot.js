(() => {
  'use strict';

  const SCRIPT = document.currentScript;
  const BASE = new URL('./', SCRIPT ? SCRIPT.src : location.href).href;

  const JOKERS = [
    {
      name: 'Hitori Gotoh',
      img: 'assets/jokers/hitori.png',
      text: 'Gain <r>+3 discards</r> when <o>blind</o> is selected.',
      footer: 'Bocchi likes to hide in trash bins.',
    },
    {
      name: 'Nijika Ijichi',
      img: 'assets/jokers/nijika.png',
      text: 'Gain <b>+2 hands</b> when <o>blind</o> is selected.',
      footer: 'PACHI!!! PACHI PACHI!!!',
    },
    {
      name: 'Kita Ikuyo',
      img: 'assets/jokers/kita.png',
      text: '<g>1 in 10 chance</g> to turn the highest played card to <p>polychrome</p>.',
      footer: 'Her aura can leak into the cards.',
    },
    {
      name: 'Ryo Yamada',
      img: 'assets/jokers/ryo.png',
      text: 'Earns <y>$5</y> in interest, but there\u2019s a <g>1 in 5 chance</g> to lose <y>$3</y> dollars every hand played.',
      footer: 'Money\'s tight nowadays.'
    },
  ];

  const ASPECT = 465 / 345;

  const CSS = `
@font-face{font-family:"m6x11plus";src:url("${BASE}assets/fonts/m6x11plus.ttf") format("truetype");font-display:swap}

.jslot{
  --js-ink:#2e3b40;
  --js-panel:#3c494d;
  --js-panel-edge:#c4ccd0;
  --js-title:#55666b;
  --js-paper:#f4f6f6;
  --js-footer:#8b979c;
  position:relative;width:100%;max-width:760px;margin:0 auto;
  font-family:"m6x11plus",ui-monospace,monospace;
  -webkit-font-smoothing:none;
  user-select:none;-webkit-user-select:none;
}
.jslot *{box-sizing:border-box}

.jslot .js-tray{
  position:relative;padding:20px 16px;border-radius:16px;
  background:rgba(14,22,24,.55);
  border:3px solid rgba(255,255,255,.10);
  box-shadow:inset 0 4px 0 rgba(0,0,0,.25);
}
.jslot .js-row{position:relative;width:100%}
.jslot .js-slot{
  position:absolute;top:0;left:0;border-radius:8px;
  border:2px dashed rgba(255,255,255,.14);
}

.jslot .js-card{
  position:absolute;top:0;left:0;cursor:grab;outline:none;
  touch-action:none;will-change:transform;
  -webkit-tap-highlight-color:transparent;
}
.jslot .js-card.grabbing{cursor:grabbing}
.jslot .js-shadow{
  position:absolute;inset:0;border-radius:7% / 5.2%;
  background:rgba(0,0,0,.38);pointer-events:none;will-change:transform;
}
.jslot .js-face{
  position:relative;width:100%;height:100%;border-radius:7% / 5.2%;
  will-change:transform;
}
.jslot .js-face img{
  display:block;width:100%;height:100%;
  image-rendering:pixelated;image-rendering:crisp-edges;
  pointer-events:none;-webkit-user-drag:none;
}
.jslot .js-shine{
  position:absolute;inset:0;border-radius:7% / 5.2%;pointer-events:none;
  mix-blend-mode:soft-light;opacity:0;
  background:radial-gradient(circle at var(--sx,50%) var(--sy,50%),
    rgba(255,255,255,.95) 0%,rgba(255,255,255,0) 60%);
}
.jslot .js-card:focus-visible .js-face{outline:3px solid #ff9a00;outline-offset:3px}

/* tooltip */
.jslot .js-pop{
  position:absolute;top:0;left:0;z-index:2;
  border:3px solid var(--js-panel-edge);border-radius:12px;
  background:var(--js-panel);padding:5px;
  box-shadow:0 6px 0 rgba(0,0,0,.28);
  opacity:0;visibility:hidden;pointer-events:none;
  transition:opacity .12s,visibility 0s .12s;
}
.jslot .js-pop.on{opacity:1;visibility:visible;transition:opacity .12s}
.jslot .js-pop::before{ /* arrow */
  content:"";position:absolute;top:-9px;left:var(--ax,50%);
  width:14px;height:14px;margin-left:-7px;transform:rotate(45deg);
  background:var(--js-panel-edge);border-radius:2px;
}
.jslot .js-name{
  position:relative;background:var(--js-title);color:#fff;
  font-size:27px;line-height:1;text-align:center;
  padding:7px 8px 6px;border-radius:8px;
  text-shadow:0 2px 0 rgba(0,0,0,.28);
}
.jslot .js-desc{
  position:relative;margin-top:5px;background:var(--js-paper);
  color:var(--js-ink);border-radius:8px;padding:9px 12px 10px;
  font-size:18px;line-height:1.25;text-align:center;
}
.jslot .js-foot{
  margin-top:8px;font-size:14px;line-height:1.25;color:var(--js-footer);
}
.jslot .js-foot:empty{display:none}
.jslot .c-r{color:#fe5f55}
.jslot .c-b{color:#0a9dff}
.jslot .c-o{color:#ff9800}
.jslot .c-g{color:#2fb987}
.jslot .c-y{color:#e8a900}
.jslot .c-r,.jslot .c-b,.jslot .c-o,.jslot .c-g,.jslot .c-y,.jslot .c-p{text-shadow:0 1px 0 rgba(0,0,0,.14)}
.jslot .c-p{
  background:linear-gradient(90deg,#ff4f9a,#ffaf3d,#e6d800,#2fcf7a,#2aa8ff,#a86cff,#ff4f9a);
  background-size:300% 100%;-webkit-background-clip:text;background-clip:text;
  color:transparent;animation:js-poly 3s linear infinite;
}
@keyframes js-poly{to{background-position:300% 0}}

.jslot .js-hint{
  position:absolute;left:0;right:0;text-align:center;
  font-size:18px;opacity:.6;pointer-events:none;transition:opacity .15s;
}
.jslot .js-hint.off{opacity:0}

@media (max-width:520px){
  .jslot .js-tray{padding:14px 8px}
  .jslot .js-name{font-size:24px}
}
@media (prefers-reduced-motion:reduce){
  .jslot .c-p{animation:none}
}
`;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function injectCSS() {
    if (document.getElementById('jslot-css')) return;
    const s = document.createElement('style');
    s.id = 'jslot-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function init(root) {
    root.classList.add('jslot');
    root.innerHTML = `
      <div class="js-tray"><div class="js-row"></div></div>
      <div class="js-hint">Tap a joker to inspect it. Drag to rearrange.</div>
      <div class="js-pop" role="tooltip">
        <div class="js-name"></div>
        <div class="js-desc"><div class="js-text"></div><div class="js-foot"></div></div>
      </div>`;

    const tray = root.querySelector('.js-tray');
    const row = root.querySelector('.js-row');
    const hint = root.querySelector('.js-hint');
    const pop = root.querySelector('.js-pop');
    const popName = pop.querySelector('.js-name');
    const popText = pop.querySelector('.js-text');
    const popFoot = pop.querySelector('.js-foot');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---- build cards ---- */
    const cards = JOKERS.map((data, i) => {
      const slot = document.createElement('div');
      slot.className = 'js-slot';
      row.appendChild(slot);

      const el = document.createElement('div');
      el.className = 'js-card';
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', data.name + ' joker');
      el.innerHTML = `
        <div class="js-shadow"></div>
        <div class="js-face"><img alt="${data.name}" draggable="false" src="${BASE}${data.img}"><div class="js-shine"></div></div>`;
      row.appendChild(el);

      return {
        data, el, slot,
        face: el.querySelector('.js-face'),
        shadow: el.querySelector('.js-shadow'),
        shine: el.querySelector('.js-shine'),
        x: 0, y: 0, vx: 0, vy: 0,
        rx: 0, ry: 0, rz: 0, s: 1,
        bump: 0, bumpV: 0, active: 0,
        phase: i * 1.7, hover: false, placed: false,
      };
    });

    let order = cards.slice();           // left-to-right order
    let cw = 140, ch = cw * ASPECT, gap = 14, startX = 0, rowW = 0;
    let selected = null, press = null, drag = null;
    const pointer = { x: 0, y: 0 };
    let rowRect = row.getBoundingClientRect();
    let popH = 0;

    function fillPop(card) {
      popName.textContent = card.data.name;
      popText.innerHTML = card.data.text.replace(/<(r|b|o|g|y|p)>/g, '<span class="c-$1">').replace(/<\/(r|b|o|g|y|p)>/g, '</span>');
      popFoot.textContent = card.data.footer;
    }

    function slotX(i) { return startX + i * (cw + gap); }

    function layout() {
      rowW = row.clientWidth;
      if (!rowW) return;
      gap = clamp(rowW * 0.025, 8, 20);
      cw = Math.min(150, (rowW - gap * 3) / 4);
      ch = cw * ASPECT;
      startX = (rowW - (cw * 4 + gap * 3)) / 2;
      row.style.height = ch + 'px';
      cards.forEach((c, i) => {
        c.el.style.width = cw + 'px';
        c.el.style.height = ch + 'px';
        c.slot.style.width = cw + 'px';
        c.slot.style.height = ch + 'px';
        c.slot.style.transform = `translate(${slotX(i)}px,0)`;
      });

      // popup width + reserved height (tallest tooltip)
      const pw = Math.min(290, root.clientWidth - 8);
      pop.style.width = pw + 'px';
      const keep = selected;
      let maxH = 0;
      pop.style.visibility = 'hidden';
      cards.forEach(c => { fillPop(c); maxH = Math.max(maxH, pop.offsetHeight); });
      pop.style.visibility = '';
      if (keep) fillPop(keep);
      popH = maxH;

      const trayH = tray.offsetHeight;
      pop.style.top = trayH + 16 + 'px';
      hint.style.top = trayH + 16 + 'px';
      root.style.paddingBottom = (maxH + 28) + 'px';
      rowRect = row.getBoundingClientRect();

      // first layout: snap cards into place without animating
      cards.forEach(c => {
        if (!c.placed) {
          const i = order.indexOf(c);
          c.x = slotX(i); c.y = 0; c.placed = true;
        }
      });
    }

    /* ---- selection / tooltip ---- */
    function select(card) {
      selected = card;
      if (card) {
        fillPop(card);
        pop.classList.add('on');
        hint.classList.add('off');
        if (!reduced) pop.animate(
          [{ transform: 'translateY(-8px) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 170, easing: 'cubic-bezier(.2,.9,.3,1.3)' });
      } else {
        pop.classList.remove('on');
        hint.classList.remove('off');
      }
    }

    function placePop() {
      if (!selected) return;
      const pw = pop.offsetWidth;
      const cx = selected.x + cw / 2;
      // card x is relative to the row; row is inset by tray padding
      const rowOffset = rowRect.left - root.getBoundingClientRect().left;
      const leftAbs = clamp(rowOffset + cx - pw / 2, 0, Math.max(0, root.clientWidth - pw));
      pop.style.left = leftAbs + 'px';
      pop.style.setProperty('--ax', clamp(rowOffset + cx - leftAbs, 18, pw - 18) + 'px');
    }

    /* ---- pointer handling ---- */
    cards.forEach(card => {
      const el = card.el;
      el.addEventListener('pointerenter', () => { card.hover = true; });
      el.addEventListener('pointerleave', () => { if (!press || press.card !== card) card.hover = false; });
      el.addEventListener('pointerdown', e => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        rowRect = row.getBoundingClientRect();
        pointer.x = e.clientX; pointer.y = e.clientY;
        card.hover = true;
        press = {
          card, id: e.pointerId, moved: false,
          sx: e.clientX, sy: e.clientY,
          gx: e.clientX - (rowRect.left + card.x),
          gy: e.clientY - (rowRect.top + card.y),
        };
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        e.preventDefault();
      });
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(card); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          const i = order.indexOf(card), j = i + (e.key === 'ArrowLeft' ? -1 : 1);
          if (j >= 0 && j < order.length) { order.splice(i, 1); order.splice(j, 0, card); e.preventDefault(); }
        }
      });
    });

    function toggle(card) {
      card.bumpV = 1.8;
      select(selected === card ? null : card);
    }

    window.addEventListener('pointermove', e => {
      pointer.x = e.clientX; pointer.y = e.clientY;
      if (!press || e.pointerId !== press.id) return;
      if (!press.moved && Math.hypot(e.clientX - press.sx, e.clientY - press.sy) > 6) {
        press.moved = true;
        drag = press.card;
        drag.el.classList.add('grabbing');
        rowRect = row.getBoundingClientRect();
      }
    });

    function release(e, cancelled) {
      if (!press || e.pointerId !== press.id) return;
      const { card, moved } = press;
      press = null;
      card.el.classList.remove('grabbing');
      if (drag === card) drag = null;
      if (e.pointerType !== 'mouse') card.hover = false;
      if (!moved && !cancelled) toggle(card);
    }
    window.addEventListener('pointerup', e => release(e, false));
    window.addEventListener('pointercancel', e => release(e, true));

    // click outside closes the tooltip
    document.addEventListener('pointerdown', e => {
      if (selected && !root.contains(e.target)) select(null);
      else if (selected && !e.target.closest('.js-card') && !e.target.closest('.js-pop')) select(null);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') select(null); });
    window.addEventListener('scroll', () => { rowRect = row.getBoundingClientRect(); }, { passive: true });

    /* ---- animation loop ---- */
    let last = performance.now(), onScreen = true, rafId = 0;
    function tick(now) {
      rafId = requestAnimationFrame(tick);
      if (!onScreen || !rowW) { last = now; return; }
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      rowRect = row.getBoundingClientRect();

      // reorder while dragging
      if (drag) {
        const centre = drag.x + cw / 2;
        const idx = clamp(Math.round((centre - startX - cw / 2) / (cw + gap)), 0, order.length - 1);
        const cur = order.indexOf(drag);
        if (idx !== cur) { order.splice(cur, 1); order.splice(idx, 0, drag); }
      }

      const rootRect = root.getBoundingClientRect();
      const minX = rootRect.left - rowRect.left, maxX = rootRect.right - rowRect.left - cw;
      const minY = rootRect.top - rowRect.top, maxY = rootRect.bottom - rowRect.top - ch;

      for (const c of cards) {
        const i = order.indexOf(c);
        const isDrag = c === drag;
        let tx = slotX(i), ty = 0;
        if (isDrag) {
          tx = clamp(pointer.x - rowRect.left - press.gx, minX, maxX);
          ty = clamp(pointer.y - rowRect.top - press.gy, minY, maxY);
        }

        // spring toward the target
        const k = isDrag ? 520 : 240, d = isDrag ? 34 : 21;
        c.vx += (k * (tx - c.x) - d * c.vx) * dt;
        c.vy += (k * (ty - c.y) - d * c.vy) * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;

        // face the pointer
        const live = isDrag || c.hover;
        c.active += ((live ? 1 : 0) - c.active) * (1 - Math.exp(-dt * 10));
        const ccx = rowRect.left + c.x + cw / 2, ccy = rowRect.top + c.y + ch / 2;
        const nx = clamp((pointer.x - ccx) / (cw / 2), -1, 1);
        const ny = clamp((pointer.y - ccy) / (ch / 2), -1, 1);
        const max = isDrag ? 24 : 17;

        let tRY = live ? nx * max : 0;
        let tRX = live ? -ny * max : 0;
        let tRZ = clamp(c.vx * 0.012, -14, 14);
        let bob = 0;
        if (!reduced) {
          const idle = 1 - c.active;
          tRX += Math.sin(t * 1.1 + c.phase) * 3.2 * idle;
          tRY += Math.cos(t * 0.8 + c.phase) * 4.2 * idle;
          tRZ += Math.sin(t * 0.9 + c.phase * 1.3) * 1.2 * idle;
          bob = Math.sin(t * 1.4 + c.phase) * 3 * idle;
        }
        const f = 1 - Math.exp(-dt * 14);
        c.rx += (tRX - c.rx) * f;
        c.ry += (tRY - c.ry) * f;
        c.rz += (tRZ - c.rz) * f;

        const tS = isDrag ? 1.16 : c.hover ? 1.08 : c === selected ? 1.05 : 1;
        c.s += (tS - c.s) * (1 - Math.exp(-dt * 16));
        c.bumpV += (-300 * c.bump - 14 * c.bumpV) * dt;
        c.bump += c.bumpV * dt;
        const S = c.s + c.bump;

        c.el.style.transform = `translate3d(${c.x.toFixed(2)}px,${(c.y + bob).toFixed(2)}px,0)`;
        c.face.style.transform =
          `perspective(650px) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) rotateZ(${c.rz.toFixed(2)}deg) scale(${S.toFixed(3)})`;

        // shadow stays flat on the table and drifts away from the tilt
        const lift = (S - 1) * 70 + c.active * 6;
        c.shadow.style.transform =
          `translate(${(-c.ry * 0.5).toFixed(1)}px,${(7 + lift + c.rx * 0.3).toFixed(1)}px) scale(${(S * 0.98).toFixed(3)})`;

        c.shine.style.setProperty('--sx', ((nx * 0.5 + 0.5) * 100).toFixed(0) + '%');
        c.shine.style.setProperty('--sy', ((ny * 0.5 + 0.5) * 100).toFixed(0) + '%');
        c.shine.style.opacity = (c.active * 0.55).toFixed(2);

        const settling = Math.abs(tx - c.x) > 3 || Math.abs(c.vx) > 8;
        c.el.style.zIndex = isDrag ? 30 : settling ? 20 : c.hover ? 5 : 1;
      }
      placePop();
    }

    /* ---- wiring ---- */
    new ResizeObserver(layout).observe(root);
    new IntersectionObserver(es => { onScreen = es[0].isIntersecting; }).observe(root);
    document.fonts && document.fonts.ready.then(layout);
    layout();
    rafId = requestAnimationFrame(tick);
  }

  function joker_boot() {
    setTimeout(()=>{
      injectCSS();
      document.querySelectorAll('#joker-slot, .joker-slot').forEach(init);
    }, 600)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', joker_boot);
  else joker_boot();
})();
