/* Scroll parallax — small, dependency-free, attribute driven.

   Mark the scrolling container with [data-scroller] and any element inside it with:
     data-parallax="0.12"          depth. >0 lags behind the page (reads as further away),
                                   <0 runs ahead of it (reads as closer).
     data-parallax-axis="x"        drift sideways instead of vertically (default "y")
     data-parallax-origin="top"    zero offset when the page is at the top (use for first-screen
                                   elements). Default "center": zero offset when the element is
                                   mid-viewport.
     data-parallax-max="80"        clamp, in px (default 80)

   Only one scroller is live at a time (Parallax.use). Positions are measured once and cached, each
   frame only reads scrollTop and writes transforms, and everything is skipped for visitors who
   prefer reduced motion. Elements must not carry a CSS transform of their own. */
const Parallax = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scroller = null, items = [], raf = 0, viewH = 0, timer = 0;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function measure() {
    if (!scroller) return;
    const sr = scroller.getBoundingClientRect(), top = scroller.scrollTop;
    const damp = innerWidth < 700 ? .6 : 1; // calmer on small screens
    viewH = scroller.clientHeight;
    items = [...scroller.querySelectorAll('[data-parallax]')].map(el => {
      const d = el.dataset, r = el.getBoundingClientRect(), it = el._plx || (el._plx = { x: 0, y: 0 });
      it.el = el; it.speed = (parseFloat(d.parallax) || 0) * damp; it.axis = d.parallaxAxis === 'x' ? 'x' : 'y';
      it.top = d.parallaxOrigin === 'top'; it.max = parseFloat(d.parallaxMax) || 80;
      it.mid = r.top - sr.top + top - it.y + r.height / 2; // natural centre, in scroll coordinates
      return it;
    });
    apply();
  }
  function apply() {
    raf = 0; if (!scroller) return;
    const top = scroller.scrollTop;
    for (const it of items) {
      const v = clamp((it.top ? top : top + viewH / 2 - it.mid) * it.speed, -it.max, it.max);
      const x = it.axis === 'x' ? v : 0, y = it.axis === 'y' ? v : 0;
      if (Math.abs(x - it.x) < .1 && Math.abs(y - it.y) < .1) continue;
      it.x = x; it.y = y; it.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    }
  }
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(apply); };
  const refresh = () => { clearTimeout(timer); timer = setTimeout(measure, 80); };

  /** Make `el` the live scroller (or pass null to switch parallax off). */
  function use(el) {
    if (reduce) return;
    if (scroller) { scroller.removeEventListener('scroll', onScroll); scroller.removeEventListener('load', refresh, true); }
    scroller = el || null; items = [];
    if (!scroller) return;
    scroller.addEventListener('scroll', onScroll, { passive: true });
    scroller.addEventListener('load', refresh, true); // late images change the layout
    measure(); refresh();
  }
  addEventListener('resize', refresh);
  return { use, refresh };
})();
