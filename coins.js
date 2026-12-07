/* Footer coins — betting chips as physical objects.

   A small purpose-built physics step for discs only (gravity, disc-disc and wall collisions, rolling
   spin, restitution, sleeping), so no physics library is needed. Coins are plain <img> elements moved
   with transforms. They can be grabbed, dragged and thrown with mouse or touch.

   Coins.create({ host, images, cap, onHit(strength) })  ->  { add(n), count }
     host     positioned element that is the pit; its box is the world (open at the top)
     images   chip image URLs, cycled
     cap      most coins kept on screen at once; beyond it the oldest is retired, so add() never runs dry
     onHit    called with 0..1 when a coin lands hard enough to hear

   The loop only runs while the pit is on screen and something is still moving. */
const Coins = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = 2600, REST = .32, DT = 1 / 120, SLEEP_V = 14, SLEEP_T = .45;

  function create(o) {
    const host = o.host, bodies = [];
    let resting = 0, made = 0, W = 0, H = 0, R = 30, raf = 0, last = 0, acc = 0, visible = false, drag = null, pending = 0, lastHit = 0;

    function size() {
      W = host.clientWidth; H = host.clientHeight; R = Math.max(17, Math.min(36, W * .026));
      bodies.forEach(b => { b.r = R * b.k; b.el.style.width = b.el.style.height = b.r * 2 + 'px'; b.x = Math.min(W - b.r, Math.max(b.r, b.x)); b.y = Math.min(H - b.r, b.y); b.sleep = 0; b.still = 0; });
      kick();
    }
    function spawn(x) {
      if (bodies.length >= o.cap) { const old = bodies.shift(); old.el.remove(); } // unlimited taps: the oldest chip makes room for the newest
      const i = bodies.length, el = new Image(), k = .86 + Math.random() * .28;
      el.src = o.images[made++ % o.images.length]; el.alt = ''; el.className = 'coin-p'; el.draggable = false; host.appendChild(el);
      const b = { el, k, r: R * k, x: x === undefined ? W * (.2 + Math.random() * .7) : x, y: -R * 2 - Math.random() * 160, vx: (Math.random() - .5) * 260, vy: Math.random() * 120, a: Math.random() * 6.28, va: (Math.random() - .5) * 8, sleep: 0, still: 0 };
      el.style.width = el.style.height = b.r * 2 + 'px';
      if (reduce) { b.y = H - b.r - Math.floor(i / Math.max(1, Math.floor(W / (R * 2.1)))) * R * 1.9; b.x = b.r + (i * R * 2.1) % Math.max(1, W - R * 2); b.vx = b.vy = b.va = 0; }
      bodies.push(b); draw(b);
    }
    /** set n coins down already at rest along the floor: they do not move until someone touches them */
    function rest(n) {
      if (!W) { resting = n; return; }
      for (let i = 0; i < n && bodies.length < o.cap; i++) {
        spawn(W * (.36 + .6 * (i + .5) / n) + (Math.random() - .5) * R * .5); const b = bodies[bodies.length - 1];
        b.y = H - b.r; b.vx = b.vy = b.va = 0; b.sleep = 1; draw(b);
      }
    }
    /** drop n more coins (staggered); queued until the pit is on screen */
    function add(n = 1, x) {
      if (!visible) { pending = Math.min(o.cap, pending + n); return; }
      for (let i = 0; i < n; i++) setTimeout(() => { spawn(x === undefined ? undefined : x + (Math.random() - .5) * R * 3); kick(); }, reduce ? 0 : i * 90);
    }
    const draw = b => { b.el.style.transform = `translate3d(${(b.x - b.r).toFixed(1)}px,${(b.y - b.r).toFixed(1)}px,0) rotate(${b.a.toFixed(3)}rad)`; };
    const wake = b => { b.sleep = 0; b.still = 0; };
    function hit(v) { // one clink per impact, never a pile-up of them
      const now = performance.now(); if (v < 260 || now - lastHit < 55) return; lastHit = now; o.onHit && o.onHit(Math.min(1, v / 1500));
    }

    function step() {
      for (const b of bodies) {
        if (b.sleep || b === (drag && drag.b)) continue;
        b.vy += G * DT; b.vx *= .999; b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.va * DT;
        if (b.y > H - b.r) { hit(b.vy); b.y = H - b.r; b.vy = b.vy > 90 ? -b.vy * REST : 0; b.vx *= .985; b.va = b.vx / b.r; }
        if (b.x < b.r) { hit(-b.vx); b.x = b.r; b.vx = -b.vx * REST; } else if (b.x > W - b.r) { hit(b.vx); b.x = W - b.r; b.vx = -b.vx * REST; }
      }
      for (let it = 0; it < 3; it++) for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j]; if (a.sleep && b.sleep) continue;
        let dx = b.x - a.x, dy = b.y - a.y; const min = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, over = min - d, held = drag && drag.b;
        const ma = a === held ? 0 : a.sleep ? .15 : 1, mb = b === held ? 0 : b.sleep ? .15 : 1, m = ma + mb || 1;
        a.x -= nx * over * ma / m; a.y -= ny * over * ma / m; b.x += nx * over * mb / m; b.y += ny * over * mb / m;
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv >= 0) continue;
        if (it === 0) hit(-rv);
        const jn = -(1 + REST) * rv / 2; if (a !== held) { a.vx -= jn * nx; a.vy -= jn * ny; } if (b !== held) { b.vx += jn * nx; b.vy += jn * ny; }
        if (-rv > 60) { wake(a); wake(b); }
      }
      let awake = 0;
      for (const b of bodies) {
        if (b.y > H - b.r) b.y = H - b.r; if (b.x < b.r) b.x = b.r; else if (b.x > W - b.r) b.x = W - b.r; // nothing is ever pushed out of the tray
        if (b.sleep) continue;
        if (b !== (drag && drag.b) && Math.abs(b.vx) + Math.abs(b.vy) < SLEEP_V && b.y > 0) { b.still += DT; if (b.still > SLEEP_T) { b.sleep = 1; b.vx = b.vy = b.va = 0; continue; } } else b.still = 0;
        awake++;
      }
      return awake;
    }
    function frame(now) {
      raf = 0; if (!visible) return;
      acc = Math.min(.05, acc + (now - last) / 1000); last = now; let awake = 1;
      while (acc >= DT) { if (drag) pull(); awake = step(); acc -= DT; }
      for (const b of bodies) if (!b.sleep || b === (drag && drag.b)) draw(b);
      if (awake || drag) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && visible && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } else if (reduce) bodies.forEach(draw); }

    // grab, drag, throw
    function pull() { const b = drag.b; b.vx = (drag.x - b.x) * 22; b.vy = (drag.y - b.y) * 22; b.x += b.vx * DT; b.y += b.vy * DT; b.va = b.vx / b.r * .4; b.a += b.va * DT; }
    const local = e => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    host.addEventListener('pointerdown', e => {
      const el = e.target.closest('.coin-p'); if (!el || reduce) return; const b = bodies.find(q => q.el === el); if (!b) return;
      e.preventDefault(); const [x, y] = local(e); drag = { b, x, y, id: e.pointerId, moved: 0, x0: x, y0: y }; wake(b); el.setPointerCapture(e.pointerId); el.classList.add('held'); kick();
    });
    host.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const [x, y] = local(e); drag.x = x; drag.y = y; drag.moved = Math.max(drag.moved, Math.hypot(x - drag.x0, y - drag.y0)); });
    const up = e => {
      if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; d.b.el.classList.remove('held');
      const sp = Math.hypot(d.b.vx, d.b.vy); if (sp > 2600) { d.b.vx *= 2600 / sp; d.b.vy *= 2600 / sp; }
      if (d.moved < 6) { d.b.vy = -620; d.b.vx = (Math.random() - .5) * 240; o.onTap && o.onTap(); } // a tap flips the coin up; nothing else is disturbed
      kick();
    };
    host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);

    if (window.IntersectionObserver) new IntersectionObserver(es => {
      visible = es[0].isIntersecting; if (!visible) return;
      const first = !W; if (first || host.clientWidth !== W || host.clientHeight !== H) size(); if (resting) { const n = resting; resting = 0; rest(n); }
      if (pending) { const n = pending; pending = 0; add(n); } kick();
    }, { threshold: .05 }).observe(host); else visible = true;
    if (window.ResizeObserver) new ResizeObserver(() => { if (visible && (host.clientWidth !== W || host.clientHeight !== H)) size(); }).observe(host);
    return { add, rest, get count() { return bodies.length + pending; } };
  }
  return { create };
})();
