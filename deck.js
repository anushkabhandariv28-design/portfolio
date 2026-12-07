/* Stacked deck — a scroll-driven pile of cards.

   The scroller holds a tall track; inside it a sticky stage stays pinned while the visitor scrolls.
   Scroll distance is turned into a position `t` in the deck (0 = first card in front, N-1 = last).
   While t moves from k to k+1, card k is lifted off the top of the pile, tipped back, carried over
   it and slid down underneath, while the cards behind each move one place forward. Nothing fades in
   or out in view: a card only disappears once it is completely covered by the pile.

   Deck.create({
     scroller,          element that scrolls (overflow-y:auto)
     track,             tall element inside it; its height is set here
     stage,             position:sticky child of track; its height is set here
     cards,             empty element inside stage that receives the cards
     above, below,      optional chrome overlaid on the stage; the pile keeps clear of them
     aspect,            width / height of the images (all pages share it)
     onChange(i),       front card changed
     onOpen(i)          front card clicked
   })  ->  { load(pages), goTo(i, behavior), layout(), pinned(), index, count }

   pages: [{ src, srcset, alt }]   images are only requested as they get close to the front.
   No dependencies. Writes transforms and opacity only, so the browser can composite it. */
const Deck = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const HOLD = .2;         // share of each scroll step in which the front card simply rests
  const TILT = 60;         // degrees the travelling card tips back (hinged on its lower edge) at the top of its arc
  const SCALE_STEP = .045; // each place further back is this much smaller…
  const SHADE_STEP = .2;   // …and this much darker

  function create(o) {
    const { scroller, track, stage, cards: host, aspect } = o;
    let N = 0, els = [], geo = null, cur = 0, target = 0, raf = 0, last = 0, index = -1, pages = [];

    /* ---------- build ---------- */
    function load(list) {
      pages = list; N = list.length; host.textContent = '';
      els = list.map((pg, j) => {
        const fig = document.createElement('figure'), img = new Image(), shade = document.createElement('i');
        fig.className = 'deck-card'; fig.dataset.i = j;
        img.alt = pg.alt || ''; img.decoding = 'async'; img.draggable = false;
        fig.append(img, shade); host.appendChild(fig);
        return { fig, img, shade, loaded: false };
      });
      cur = target = 0; index = -1; layout();
    }
    function need(j) { // request an image shortly before its card is needed
      const e = els[((j % N) + N) % N]; if (!e || e.loaded) return;
      e.loaded = true; const pg = pages[+e.fig.dataset.i];
      if (pg.srcset) { e.img.sizes = Math.round(geo.W) + 'px'; e.img.srcset = pg.srcset; }
      e.img.src = pg.src;
    }

    /* ---------- measure (resize only) ---------- */
    function layout() {
      if (!N) return;
      const sh = scroller.clientHeight, sw = scroller.clientWidth; if (!sh || !sw) return;
      stage.style.height = sh + 'px';
      const top = o.above ? o.above.offsetHeight : 0, bot = o.below ? o.below.offsetHeight : 0, room = sh - top - bot;
      const frame = parseFloat(getComputedStyle(els[0].fig).paddingTop) || 0, small = sw < 700, short = sh < 520, depth = small || short ? 2 : 3;
      let W = Math.min(sw * (small ? .94 : .92), 1640), H = (W - 2 * frame) / aspect + 2 * frame;
      const maxH = room * (short ? .84 : small ? .6 : .68);
      if (H > maxH) { H = maxH; W = (H - 2 * frame) * aspect + 2 * frame; }
      const peek = clamp(H * .034, 6, 16), cy = Math.min(top + room * .58, sh - bot - 8 - H / 2);
      geo = {
        W, H, depth, peek, cy, slot: peek + H * SCALE_STEP / 2, step: clamp(sh * .6, 300, 620),
        // high enough for the card's lower edge to clear the top of the pile before it passes behind
        lift: H + depth * peek + 12
      };
      host.style.perspectiveOrigin = `50% ${cy}px`;
      els.forEach(e => {
        e.fig.style.width = W + 'px'; e.fig.style.left = (sw - W) / 2 + 'px'; e.fig.style.top = cy - H / 2 + 'px';
        if (e.loaded && e.img.srcset) e.img.sizes = Math.round(W) + 'px';
      });
      track.style.height = sh + (N - 1) * geo.step + 'px';
      read(); cur = target; index = -1; render(cur);
    }

    /* ---------- scroll -> position ---------- */
    const read = () => { target = clamp((scroller.scrollTop - track.offsetTop) / geo.step, 0, N - 1); };
    function onScroll() { if (!geo) return; const y = scroller.scrollTop; if (y !== lastY) dir = y > lastY ? 1 : -1; lastY = y; read(); settleSoon(); if (!raf && cur !== target) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    // when scrolling stops between two boards, finish the move in the direction the visitor was going —
    // one wheel notch or a short flick deals exactly one board, and a card is never left in mid-air
    let idle = 0, touching = false, lastY = 0, dir = 1;
    function settleSoon() { clearTimeout(idle); if (!reduce) idle = setTimeout(settle, 170); }
    function settle() {
      if (touching || !pinned()) return; const t = (scroller.scrollTop - track.offsetTop) / geo.step, f = t - Math.floor(t);
      const near = dir > 0 ? (f > HOLD / 2 ? Math.ceil(t) : Math.floor(t)) : (f < 1 - HOLD / 2 ? Math.floor(t) : Math.ceil(t));
      if (Math.abs(t - near) > .012 && near >= 0 && near <= N - 1) scroller.scrollTo({ top: track.offsetTop + near * geo.step, behavior: 'smooth' });
    }
    scroller.addEventListener('touchstart', () => { touching = true; clearTimeout(idle); }, { passive: true });
    scroller.addEventListener('touchend', () => { touching = false; settleSoon(); }, { passive: true });
    function tick(now) { // ease towards the scroll position so wheel steps read as one continuous move
      const dt = Math.min(64, now - last), diff = target - cur; last = now;
      cur = reduce || Math.abs(diff) < .0006 ? target : cur + diff * (1 - Math.exp(-dt / 60));
      render(cur); raf = cur === target ? 0 : requestAnimationFrame(tick);
    }

    /* ---------- position -> transforms ---------- */
    const back = d => Math.min(d, geo.depth);
    function put(e, y, scale, tilt, roll, shade, opacity, z) {
      const s = e.fig.style, h = geo.H / 2;
      if (opacity < .01) { if (!e.hidden) { e.hidden = true; s.visibility = 'hidden'; } return; }
      if (e.hidden) { e.hidden = false; s.visibility = ''; }
      s.transform = tilt // tip around the lower edge, so the card never swells towards the viewer
        ? `translate3d(0,${(y + h).toFixed(2)}px,0) rotateX(${tilt.toFixed(2)}deg) rotateZ(${roll.toFixed(2)}deg) translate3d(0,${(-h).toFixed(2)}px,0) scale(${scale.toFixed(4)})`
        : `translate3d(0,${y.toFixed(2)}px,0) scale(${scale.toFixed(4)})`;
      s.zIndex = z; s.opacity = opacity.toFixed(3); e.shade.style.opacity = shade.toFixed(3);
    }
    function render(t) {
      const k = Math.min(Math.floor(t), N - 1);
      const p = clamp((t - k - HOLD / 2) / (1 - HOLD), 0, 1); // progress of card k's journey to the back
      const s = ease(p), arc = Math.sin(Math.PI * s);        // arc: 0 → 1 at the top of the lift → 0
      const under = s > .5 ? ease((s - .5) * 2) : 0;          // second half: sliding down behind the pile
      const adv = ease(clamp((p - .1) / .8, 0, 1));           // the rest of the pile stepping forward
      for (let j = 0; j < N; j++) {
        const e = els[j];
        if (j === k && p > 0) {
          const d = back(N - 1);
          if (reduce) put(e, -24 * s, 1, 0, 0, 0, 1 - s, 3000);
          else put(e, -geo.lift * arc - d * geo.slot * under, lerp(1, 1 - d * SCALE_STEP, under), TILT * arc, (j % 2 ? 1.2 : -1.2) * arc,
            Math.min(.6, d * SHADE_STEP) * under, 1, s < .5 ? 3000 : 1);
        } else {
          const depth = j >= k ? j - k - (j > k ? adv : 0) : j - k + N - adv, d = back(depth);
          put(e, -d * geo.slot, 1 - d * SCALE_STEP, 0, 0, Math.min(.6, d * SHADE_STEP), clamp(1 - (depth - geo.depth), 0, 1), 2000 - Math.round(depth * 20));
        }
      }
      const i = Math.round(t);
      if (i !== index) {
        index = i;
        els.forEach((e, j) => e.fig.classList.toggle('front', j === i));
        for (let m = -1; m <= geo.depth + 1; m++) need(i + m);
        o.onChange && o.onChange(i);
      }
    }

    /* ---------- controls ---------- */
    function goTo(i, behavior = 'smooth') {
      if (!geo) return;
      scroller.scrollTo({ top: track.offsetTop + clamp(i, 0, N - 1) * geo.step, behavior: reduce ? 'auto' : behavior });
      if (behavior === 'auto' || reduce) { read(); cur = target; render(cur); }
    }
    /** true while the stage is still pinned, i.e. the visitor is inside the deck */
    const pinned = () => !!geo && scroller.scrollTop <= track.offsetTop + (N - 1) * geo.step + 2;

    host.addEventListener('click', e => {
      const fig = e.target.closest('.deck-card'); if (!fig) return;
      const j = +fig.dataset.i; j === index ? o.onOpen && o.onOpen(j) : goTo(j);
    });
    scroller.addEventListener('scroll', onScroll, { passive: true });
    let rz = 0; const relayout = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(layout); };
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(scroller); else addEventListener('resize', relayout);

    return { load, goTo, layout, pinned, get index() { return Math.max(0, index); }, get count() { return N; } };
  }
  return { create };
})();
