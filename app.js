/* MAKE YOUR NEXT BET — Anushka Bhandari, Knitwear Design Portfolio 2026 */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let RUN = 0; // bumped on every reset: cancels all async sequences
const sleep = (ms, tok = RUN) => new Promise(r => setTimeout(() => r(tok === RUN), ms));
const tween = (ms, fn, ease = easeIO, tok = RUN) => new Promise(res => {
  const t0 = performance.now();
  (function f(now) {
    if (tok !== RUN) return res(false);
    const t = clamp((now - t0) / ms, 0, 1); fn(ease(t), t);
    t < 1 ? requestAnimationFrame(f) : res(true);
  })(t0);
});
const BEHANCE = 'https://www.behance.net/anushkabhandarii', EMAIL = 'anushka.bhandariv28@gmail.com';

/* ---------- data ---------- */
const PROJ = [
  null,
  { id: 1, zone: "Gaia's Second Skin", zsub: 'Hand knitted garment', title: "Gaia's Second Skin", sub: 'Hand knitted garment · Becoming one again', pages: [5, 6, 7, 8, 9, 10, 11, 12] },
  { id: 2, zone: "Where's the Rave At", zsub: 'Styling', title: "Where's the Rave At?", sub: 'Styling project', pages: [13, 14, 15, 16, 17, 18, 19] },
  { id: 3, zone: 'What Stirs You?', zsub: 'Print design project', title: 'What Stirs You?', sub: "Print design project · An ode to India through Steve McCurry's lens · A/W 27", pages: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29] },
  { id: 4, zone: 'A Song Apart', zsub: 'Intimates garment', title: 'A Song Apart', sub: 'Intimates garment · An intimates collection', pages: [30, 31, 32, 33, 34, 35, 36] },
  { id: 5, zone: 'Advance Knitting', zsub: 'Computerised knitting', title: 'Out of Scale', sub: 'Advance knitting · Computerised knitting', pages: [37, 38, 39, 40, 41, 42] },
];
const pad = n => String(n).padStart(2, '0');
const big = p => `img/boards/b${pad(p)}.webp`, small = p => `img/boards/s${pad(p)}.webp`, chipImg = n => `img/ui/chip${n}.webp`;
const visited = new Set();
const DENOM = [0, 5, 10, 50, 100, 500]; // face value printed on each chip
const G = { spins: 0, won: 0 };          // the running game, shown on the game-over card

/* ---------- scenes ---------- */
const curtain = $('#curtain');
let scene = 'landing';
function go(name) {
  if (name !== 'viewer') closeInspect(true);
  scene = name; document.body.dataset.scene = name; Snd.focus(name === 'over'); // on the game-over slip the room goes quiet and the slip's own sounds come forward
  $$('.scene').forEach(s => s.classList.toggle('active', s.id === 's-' + name));
  if (name === 'landing') landStage();
  if (name === 'card') cardReset();
  if (name === 'about') $('#s-about').scrollTop = 0;
  if (name === 'table') { layoutWheel(); renderCoins(); tableEnter(); }
  if (name === 'over') overStage();
  if (name === 'cash') { $('#s-cash').scrollTop = 0; }
  mountFooter(name); setHash(hashFor(name)); updateHud();
}
async function fadeGo(name, fn) { // page change: the outgoing and incoming scenes simply cross-fade (see .scene in the stylesheet)
  const tok = RUN; await sleep(20, tok); if (tok !== RUN) return;
  go(name); fn && fn();
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2300); }

/* ---------- HUD ---------- */
function buildHud() {
  const drop = $('#hudProjects'), sw = $('#deckSwitch'), fp = $('#footProjects');
  drop.innerHTML = sw.innerHTML = fp.innerHTML = '';
  for (let p = 1; p <= 5; p++) {
    const P = PROJ[p], href = '#project-' + p;
    drop.insertAdjacentHTML('beforeend', `<a class="np" data-p="${p}" href="${href}"><img src="${chipImg(p)}" alt=""><span><b>${P.title}</b><small>${P.zsub}</small></span></a>`);
    sw.insertAdjacentHTML('beforeend', `<a class="hp" data-p="${p}" href="${href}" title="${P.title}" aria-label="Open ${P.title}"><img src="${chipImg(p)}" alt=""></a>`);
    fp.insertAdjacentHTML('beforeend', `<a class="fp" data-p="${p}" href="${href}"><i>${pad(p)}</i>${P.title}</a>`);
  }
  drop.insertAdjacentHTML('beforeend', '<a class="np all" href="#work"><span><b>The roulette table</b><small>Place a bet and let the wheel choose</small></span><i aria-hidden="true">→</i></a>');
}
function updateHud() {
  $$('.np[data-p],.hp,.fp').forEach(b => { const p = +b.dataset.p; b.classList.toggle('seen', visited.has(p)); b.classList.toggle('cur', scene === 'viewer' && p === view.p); });
  $$('.nl').forEach(a => a.dataset.scenes.split(' ').includes(scene) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
function setSoundUi(on) { const b = $('#btnSound'); b.setAttribute('aria-pressed', on); b.title = on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-label', on ? 'Sound is on. Turn sound off' : 'Sound is off. Turn sound on'); $('#soundLabel').textContent = on ? 'Sound on' : 'Sound off'; }
$('#btnSound').onclick = () => {
  const on = !Snd.on; Snd.init(); Snd.setOn(on);
  setSoundUi(on);
  if (on) Snd.ui();
};
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => Snd.init(), { once: true, passive: true }));

/* ---------- QR (matrix is pre-verified to decode to the Behance URL) ---------- */
const QR = ["11111110000010001001101111111", "10000010011010010000101000001", "10111010110110111010101011101", "10111010101011110110001011101", "10111010101110101111101011101", "10000010110101010100001000001", "11111110101010101010101111111", "00000000110010001001100000000", "10111110000111100101001111100", "10010001101001001011111110001", "11100111001000011010010000000", "00000100000110110001111101010", "01110111100101110101000001100", "01001000101101001111011010001", "11111110011100010100100101100", "11010100100110110010100110010", "00001110111110000100000101100", "10111000001001001001111110101", "10100011101101110000111100100", "10100100100101000001010110010", "10000110011010110100111110111", "00000000111000001000100011111", "11111110001010011111101011100", "10000010110000110001100010010", "10111010111000010100111110111", "10111010100011101110100101111", "10111010100010111011111111110", "10000010010111100010110101010", "11111110100000000101000111100"].map(r => [...r].map(Number));
function drawQR(cv, fg) {
  const N = QR.length, q = 3, s = 8; cv.width = cv.height = (N + q * 2) * s;
  const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = fg;
  for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) if (QR[r][k]) c.fillRect((k + q) * s, (r + q) * s, s, s);
}
$$('.qr').forEach((cv, i) => drawQR(cv, i ? '#17140f' : '#10104a'));

/* ---------- 1. landing ---------- */
const landBg = $('#landBg'), landEl = $('#s-landing');
function landStage() { // the art eases into place out of the dark, then the invitation appears
  landEl.classList.remove('lit', 'seated'); void landEl.offsetWidth;
  setTimeout(() => { if (scene === 'landing') { landEl.classList.add('lit'); } }, reduce ? 0 : 200);
}
landEl.addEventListener('pointermove', e => { // the table shifts a little under the visitor's hand
  if (reduce) return; const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
  landBg.style.transform = `translate3d(${Math.round(-x * 26)}px,${Math.round(-y * 18)}px,0)`; // whole pixels only: half-pixel shifts soften the art
});
$('#btnEnter').onclick = async () => { // pull up a chair: the room lights come up and the camera leans in
  if (landEl.classList.contains('seated')) return; const tok = RUN;
  Snd.init(); Snd.welcome(); Snd.sitDown(); landEl.classList.add('seated');
  if (await sleep(reduce ? 0 : 780, tok)) fadeGo('card');
};

/* ---------- 2. red card: swipe + flip ---------- */
const card = $('#card'), cShadow = $('#cardShadow');
const cs = { p: 0, dir: 1, drag: false, done: false, busy: false, x0: 0, y0: 0, dy: 0, vx: 0, lx: 0, lt: 0 };
function applyCard(p, dir, dy = 0, extra = 'scale(1)') { // always ends in a scale() so the final zoom interpolates cleanly
  const s = Math.sin(p * Math.PI), vw = innerWidth;
  card.classList.toggle('flipped', p > .5); // show exactly one face; do not leave it to the browser's back-face test
  const x = RD.ok ? 0 : dir * s * Math.min(vw * .26, 250), z = s * (RD.ok ? 60 : 150);
  card.style.transform = `translate3d(${x}px,${dy * .35}px,${z}px) rotateX(${s * 7}deg) rotateY(${dir * p * 179.9}deg) rotateZ(${-dir * s * 8 + dy * .02}deg) ${extra}`;
  cShadow.style.transform = `translate(-50%,-46%) translate(${x * .9}px,${s * 46 + 10}px) scale(${1 - s * .12}) rotate(${-dir * s * 4}deg)`;
  cShadow.style.opacity = .42 - s * .16; cShadow.style.filter = `blur(${26 + s * 26}px)`;
}
function cardReset() {
  readerReset();
  cs.p = 0; cs.dir = 1; cs.done = false; cs.busy = false; cs.drag = false;
  card.style.transition = 'none'; card.style.opacity = 1; applyCard(0, 1); void card.offsetWidth; card.style.transition = '';
}
async function cardComplete(dir) {
  if (cs.busy || cs.done) return; cs.busy = true; cs.dir = dir; const tok = RUN;
  const p0 = cs.p; Snd.cardFlip(1);
  const ok = await tween(lerp(520, 1050, 1 - p0), t => { cs.p = lerp(p0, 1, t); applyCard(cs.p, dir, cs.dy * (1 - t)); }, t => 1 - Math.pow(1 - t, 2.4), tok);
  if (!ok) return; cs.done = true; cs.busy = false;
  await sleep(380, tok); if (tok !== RUN) return;
  // the card opens into the About page
  if (!await sleep(reduce ? 0 : 900, tok)) return; // hold on the Meet Jack side, whole and readable, then open the About page
  $('#s-about').scrollTop = 0; go('about');
}
async function cardBack() {
  cs.busy = true; const p0 = cs.p, tok = RUN;
  await tween(380, t => { cs.p = lerp(p0, 0, t); applyCard(cs.p, cs.dir, cs.dy * (1 - t)); }, t => 1 - Math.pow(1 - t, 3), tok); cs.busy = false;
}
const stage = $('#cardStage');
stage.addEventListener('pointerdown', e => {
  if (!RD.ok || RD.busy || cs.busy || cs.done) return; cs.drag = true; cs.x0 = e.clientX; cs.y0 = e.clientY; cs.lx = e.clientX; cs.lt = performance.now(); cs.vx = 0;
  card.classList.add('drag'); stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', e => {
  if (!cs.drag) return; const dx = e.clientX - cs.x0; cs.dy = clamp(e.clientY - cs.y0, -160, 160);
  if (Math.abs(dx) > 4) cs.dir = dx < 0 ? -1 : 1;
  const now = performance.now(); cs.vx = (e.clientX - cs.lx) / Math.max(1, now - cs.lt); cs.lx = e.clientX; cs.lt = now;
  cs.p = clamp(Math.abs(dx) / (innerWidth * .4 + 120), 0, .97); applyCard(cs.p, cs.dir, cs.dy);
});
const cardUp = e => {
  if (!cs.drag) return; cs.drag = false; card.classList.remove('drag');
  const fast = Math.abs(cs.vx) > .55 && cs.p > .08;
  (cs.p > .38 || fast) ? cardComplete(cs.dir) : cs.p < .02 ? null : cardBack();
};
stage.addEventListener('pointerup', cardUp); stage.addEventListener('pointercancel', cardUp);
const autoFlip = d => { if (RD.ok && !RD.busy && !cs.busy && !cs.done) { cs.p = 0; cardComplete(d || -1); } };
$('#btnFlip').onclick = () => readerApprove(true);

/* ---------- 2a. card reader: the visitor swipes the card themselves ----------
   The swipe is judged on three things: did it travel the whole slot, how long it took, and how far the
   pointer strayed from the slot line. Anything but a clean read snaps the card back for another go. */
const rig = $('#cardRig'), rdFront = $('#rdFront'), rdBack = $('.rd-back'), lcd = $('#rdLcd');
const RD = { ok: false, busy: false, fails: 0, g: null, drag: null, key: null, x: 0, tx: 0, wob: 0, twob: 0, raf: 0, slide: 0, lcdT: 0 };
const backOut = t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2); // arrive, overshoot a touch, settle
function readerLayout() {
  const sw = stage.clientWidth, sh = stage.clientHeight, cw = card.offsetWidth, ch = card.offsetHeight; if (!sw || !cw) return;
  const tw = Math.min(sw * .9, Math.max(900, sw * .56)), w = clamp(tw * .3, 120, 330), sc = w / ch, h = cw * sc, slotY = sh * (sh < 420 ? .46 : .5) + h * .22; // the card lies on its long edge
  RD.g = { sc, x0: -tw / 2 + w / 2 + 12, x1: tw / 2 - w / 2 - 12, dy: slotY - h * .34 - sh / 2 }; // most of the face stays in view; only the magnetic stripe runs in the slot
  rdFront.style.width = rdBack.style.width = tw + 'px'; rdFront.style.top = slotY + 'px'; rdBack.style.top = slotY - 16 + 'px';
}
const chev = $$('#rdGuide i'); let chevN = -1;
function rigDraw() {
  const g = RD.g; if (!g || RD.ok) return;
  const lean = clamp((RD.tx - RD.x) * .09, -9, 9), p = (RD.x - g.x0) / (g.x1 - g.x0); // it tips into the direction of travel
  rig.style.transform = `translate3d(${RD.x.toFixed(1)}px,${(g.dy + RD.wob).toFixed(1)}px,0) rotate(${(-90 + RD.wob * .35 + lean).toFixed(2)}deg) scale(${g.sc.toFixed(4)})`;
  card.style.setProperty('--sh', clamp(p, 0, 1).toFixed(3));
  const n = Math.round(clamp(p, 0, 1) * chev.length); if (n !== chevN) { chevN = n; chev.forEach((c, i) => c.classList.toggle('hit', i < n)); if ((RD.drag || RD.key) && n) { lcd.textContent = 'READ ' + '='.repeat(n) + '-'.repeat(chev.length - n); Snd.tick(); } }
}
function setLcd(t, cls) { lcd.textContent = t; rdFront.className = 'rd-front' + (cls ? ' ' + cls : ''); }
function readerReset() {
  RD.ok = RD.busy = false; RD.fails = 0; RD.drag = RD.key = null; RD.wob = RD.twob = 0; clearTimeout(RD.lcdT);
  $('#s-card').classList.remove('done'); stage.classList.remove('approved'); $('#btnFlip').hidden = true; $('#cHint').textContent = 'Drag the card through the reader'; setLcd('SWIPE CARD');
  readerLayout(); if (RD.g) RD.x = RD.tx = RD.g.x0; chevN = -1; rigDraw();
  clearInterval(RD.nudge); RD.nudge = setInterval(() => { // left alone, the card gives a small hop towards the slot to show the way
    if (scene !== 'card' || RD.ok) return clearInterval(RD.nudge);
    if (RD.drag || RD.key || RD.busy || reduce) return; RD.tx = RD.g.x0 + 34; rdKick(); setTimeout(() => { if (!RD.drag && !RD.key && !RD.busy && !RD.ok) { RD.tx = RD.g.x0; rdKick(); } }, 240);
  }, 3000);
}
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
function rdLoop(now) {
  RD.raf = 0; const g = RD.g; if (!g || RD.ok) return;
  if (RD.key) { RD.tx = lerp(g.x0, g.x1, clamp((now - RD.key.t0) / 780, 0, 1)); if (RD.tx >= g.x1 - .5) return judge(true); }
  RD.x += (RD.tx - RD.x) * .42; RD.wob += (RD.twob - RD.wob) * .3; rigDraw(); // the card trails the hand slightly: resistance in the slot
  if (RD.drag || RD.key || Math.abs(RD.tx - RD.x) > .4 || Math.abs(RD.twob - RD.wob) > .2) RD.raf = requestAnimationFrame(rdLoop);
}
const rdKick = () => { if (!RD.raf) RD.raf = requestAnimationFrame(rdLoop); };
rig.addEventListener('pointerdown', e => {
  if (RD.ok || RD.busy || RD.key || scene !== 'card') return; e.preventDefault(); Snd.init(); rig.setPointerCapture(e.pointerId);
  RD.drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x: RD.x, t0: 0, dev: 0 }; rig.classList.add('grab'); clearTimeout(RD.lcdT); setLcd('READING', 'busy'); rdKick();
});
rig.addEventListener('pointermove', e => {
  const d = RD.drag, g = RD.g; if (!d || e.pointerId !== d.id) return; const now = performance.now(), dx = e.clientX - d.px, dy = e.clientY - d.py;
  if (!d.t0 && dx > 6) d.t0 = now; d.dev = Math.max(d.dev, Math.abs(dy));
  const tx = clamp(d.x + dx, g.x0 - 10, g.x1); if (now - RD.slide > 70 && Math.abs(tx - RD.tx) > 3) { Snd.cardSlide(clamp(Math.abs(tx - RD.tx) / 60, .1, 1)); RD.slide = now; }
  RD.tx = tx; RD.twob = clamp(dy * .28, -18, 18);
  if (d.t0 && tx >= g.x1 - .5) judge(true);
});
const rdUp = e => { if (RD.drag && e.pointerId === RD.drag.id) judge(false); };
rig.addEventListener('pointerup', rdUp); rig.addEventListener('pointercancel', rdUp);
function judge(full) {
  const d = RD.drag || { t0: RD.key ? RD.key.t0 : 0, dev: 0 }, g = RD.g, T = d.t0 ? performance.now() - d.t0 : 0, prog = (RD.tx - g.x0) / (g.x1 - g.x0);
  RD.drag = RD.key = null; RD.twob = 0; rig.classList.remove('grab');
  if (!full && prog < .05) { RD.tx = g.x0; setLcd('SWIPE CARD'); return rdKick(); } // only touched it
  const msg = !full ? (prog < .55 ? "DIDN'T READ" : 'ALMOST THERE')
    : d.dev > 84 ? 'SWIPE STRAIGHT' : T < 150 ? 'TOO FAST' : T > 2600 ? "DIDN'T READ"
    : d.dev > 56 || T > 1900 || T < 210 ? 'ALMOST THERE' : 'APPROVED';
  msg === 'APPROVED' ? readerApprove() : readerFail(msg);
}
async function readerFail(msg) {
  const tok = RUN, from = RD.x, g = RD.g; RD.busy = true; RD.fails++; setLcd(msg, 'err'); Snd.readerErr(); buzz([30, 50, 30]);
  await tween(reduce ? 1 : 460, e => { RD.x = RD.tx = lerp(from, g.x0, e); RD.wob = 0; rigDraw(); }, backOut, tok); if (tok !== RUN) return; // snap back to the start of the slot
  Snd.chipClack(.5);
  RD.busy = false; $('#cHint').textContent = { 'TOO FAST': 'Easy, high roller.', "DIDN'T READ": 'The reader blinked. Once more.', 'SWIPE STRAIGHT': 'Straight, like a flush.', 'ALMOST THERE': 'So close the dealer flinched.' }[msg];
  if (RD.fails >= 3) $('#btnFlip').hidden = false;
  RD.lcdT = setTimeout(() => { if (!RD.ok && !RD.drag && !RD.key) setLcd('SWIPE CARD'); }, 1500);
}
async function readerApprove(skipped) {
  if (RD.ok) return; const tok = RUN, g = RD.g, from = RD.x; RD.ok = RD.busy = true; RD.drag = RD.key = null; clearTimeout(RD.lcdT);
  $('#s-card').classList.add('done'); // the swipe hint has done its job
  setLcd(skipped ? 'OVERRIDE' : 'APPROVED', 'ok'); Snd.readerOk(); buzz(70); $('#btnFlip').hidden = true; chev.forEach(c => c.classList.add('hit'));
  if (!await sleep(skipped ? 260 : 620, tok)) return;
  stage.classList.add('approved'); // the reader drops away; the card comes up to the table
  Snd.cardFlip(.5); // it is lifted out of the slot, still lying on its side, and grows as it comes to the table
  const big = Math.min(stage.clientWidth * (stage.clientWidth < 700 ? .96 : .86), stage.clientHeight * .84 * 1.4, 1100) / card.offsetHeight; // as large as fits; on a narrow phone it takes nearly the full width
  await tween(reduce ? 1 : 820, e => { rig.style.transform = `translate3d(${(from * (1 - e)).toFixed(1)}px,${(g.dy * (1 - e)).toFixed(1)}px,0) rotate(-90deg) scale(${lerp(g.sc, big, e).toFixed(4)})`; }, backOut, tok);
  if (tok !== RUN) return; rig.style.transform = `rotate(-90deg) scale(${big.toFixed(4)})`; RD.busy = false; cardComplete(-1); // then it turns over to the About side
}
// keyboard: hold Space (or →) to pull the card through; let go early and it does not read
card.addEventListener('keydown', e => {
  if (![' ', 'ArrowRight', 'Enter'].includes(e.key)) return; e.preventDefault();
  if (RD.ok || RD.busy || RD.drag || RD.key || e.repeat) return; Snd.init(); RD.key = { t0: performance.now(), k: e.key }; setLcd('READING', 'busy'); rdKick();
});
card.addEventListener('keyup', e => { if (RD.key && e.key === RD.key.k) judge(false); });
addEventListener('resize', () => { if (scene === 'card' && !RD.ok) { readerLayout(); RD.x = RD.tx = RD.g.x0; rigDraw(); } });
$('#btnToTable').onclick = () => { Snd.ui(); fadeGo('table'); };

/* ---------- 3. roulette wheel ---------- */
const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const NP = 37, PA = TAU / NP, TOP = -Math.PI / 2;
const projOf = i => (i % 5) + 1;
const pocketAng = i => TOP + i * PA; // centre of pocket i in the wheel frame
const wheel = $('#wheel'), wctx = wheel.getContext('2d');
const wheelWrap = $('#wheelWrap');
let WS = 0, DPR = 1, baseL, rotorL, glossL;
const GOLD = ['#f7e3a1', '#d9b25a', '#8f6a22'];
const chipColor = ['', '#d9412f', '#25a05b', '#4a3f9a', '#1f1f23', '#9a3b86'];

function arcText(c, txt, r, mid, size, flip) {
  c.save(); c.font = `700 ${size}px Candara,"Alegreya Sans",sans-serif`; c.fillStyle = '#e8c872'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const sp = size * .2, widths = [...txt].map(ch => c.measureText(ch).width + sp), total = widths.reduce((a, b) => a + b, 0);
  let a = mid - total / r / 2;
  [...txt].forEach((ch, i) => { const w = widths[i], aa = a + w / r / 2; c.save(); c.rotate(aa); c.translate(0, -r); c.fillText(ch, 0, 0); c.restore(); a += w / r; });
  c.restore();
}
function mk() { const c = document.createElement('canvas'); c.width = c.height = WS * DPR; return c; }
function buildLayers() {
  const S = WS * DPR, R = S / 2;
  baseL = mk(); rotorL = mk(); glossL = mk();
  // --- static bowl ---
  let c = baseL.getContext('2d'); c.translate(R, R);
  let g = c.createRadialGradient(0, 0, R * .5, 0, 0, R); g.addColorStop(0, '#6d2619'); g.addColorStop(.7, '#4a150d'); g.addColorStop(1, '#1d0705');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * .995, 0, TAU); c.fill();
  for (let r = .9; r < .99; r += .006) { c.strokeStyle = `rgba(0,0,0,${.08 + Math.random() * .1})`; c.lineWidth = R * .003; c.beginPath(); c.arc(0, 0, R * r, 0, TAU); c.stroke(); }
  c.strokeStyle = 'rgba(217,178,90,.9)'; c.lineWidth = R * .008; c.beginPath(); c.arc(0, 0, R * .985, 0, TAU); c.stroke();
  c.lineWidth = R * .012; c.beginPath(); c.arc(0, 0, R * .895, 0, TAU); c.stroke();
  arcText(c, 'ANUSHKA BHANDARI', R * .935, -Math.PI / 2 + Math.PI, R * .05);
  arcText(c, 'MAKE YOUR NEXT BET', R * .935, -Math.PI / 2, R * .036);
  // ball track slope
  g = c.createRadialGradient(0, 0, R * .73, 0, 0, R * .89); g.addColorStop(0, '#2f0d07'); g.addColorStop(.55, '#7a2c1d'); g.addColorStop(1, '#4c170f');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * .89, 0, TAU); c.arc(0, 0, R * .73, 0, TAU, true); c.fill();
  // deflectors
  for (let k = 0; k < 8; k++) {
    c.save(); c.rotate(k * Math.PI / 4 + Math.PI / 8); c.translate(0, -R * .81);
    const w = R * .018, h = R * .05; c.beginPath(); c.moveTo(0, -h); c.lineTo(w, 0); c.lineTo(0, h); c.lineTo(-w, 0); c.closePath();
    const gg = c.createLinearGradient(-w, 0, w, 0); gg.addColorStop(0, GOLD[2]); gg.addColorStop(.5, GOLD[0]); gg.addColorStop(1, GOLD[1]);
    c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = R * .01; c.shadowOffsetY = R * .006; c.fillStyle = gg; c.fill(); c.restore();
  }
  try { // lacquer reflection on the bowl
    const cg = c.createConicGradient(-.7, 0, 0);
    cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(.06, 'rgba(255,235,210,.28)'); cg.addColorStop(.12, 'rgba(255,255,255,0)');
    cg.addColorStop(.5, 'rgba(255,255,255,0)'); cg.addColorStop(.56, 'rgba(255,235,210,.16)'); cg.addColorStop(.62, 'rgba(255,255,255,0)');
    c.fillStyle = cg; c.beginPath(); c.arc(0, 0, R * .985, 0, TAU); c.arc(0, 0, R * .73, 0, TAU, true); c.fill();
  } catch (e) {}
  c.strokeStyle = GOLD[1]; c.lineWidth = R * .01; c.beginPath(); c.arc(0, 0, R * .735, 0, TAU); c.stroke();

  // --- rotor ---
  c = rotorL.getContext('2d'); c.translate(R, R);
  const r0 = R * .735, r1 = R * .515;
  for (let i = 0; i < NP; i++) {
    const n = ORDER[i], a0 = pocketAng(i) - PA / 2, a1 = a0 + PA;
    c.beginPath(); c.arc(0, 0, r0, a0, a1); c.arc(0, 0, r1, a1, a0, true); c.closePath();
    c.fillStyle = n === 0 ? '#12703a' : REDS.has(n) ? '#b3191f' : '#141416'; c.fill();
    const pg = c.createRadialGradient(0, 0, r1, 0, 0, r0); pg.addColorStop(0, 'rgba(0,0,0,.5)'); pg.addColorStop(.35, 'rgba(0,0,0,0)'); pg.addColorStop(1, 'rgba(255,255,255,.08)');
    c.fillStyle = pg; c.fill();
  }
  c.strokeStyle = GOLD[0]; c.lineWidth = R * .0055;
  for (let i = 0; i < NP; i++) { const a = pocketAng(i) - PA / 2; c.beginPath(); c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); c.stroke(); }
  for (let i = 0; i < NP; i++) { // numbers + project dots
    const a = pocketAng(i); c.save(); c.rotate(a + Math.PI / 2); c.translate(0, -R * .655);
    c.fillStyle = '#fff'; c.font = `700 ${R * .052}px Candara,"Alegreya Sans",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = R * .006;
    c.fillText(String(ORDER[i]), 0, 0); c.shadowBlur = 0;
    c.beginPath(); c.arc(0, R * .1, R * .0125, 0, TAU); c.fillStyle = chipColor[projOf(i)]; c.fill(); c.strokeStyle = '#f2dc9a'; c.lineWidth = R * .003; c.stroke(); c.restore();
  }
  c.strokeStyle = GOLD[1]; c.lineWidth = R * .012; c.beginPath(); c.arc(0, 0, r1, 0, TAU); c.stroke();
  // green ring
  g = c.createRadialGradient(0, 0, R * .39, 0, 0, r1); g.addColorStop(0, '#0a4a26'); g.addColorStop(1, '#17844a');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r1 - R * .006, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(232,200,114,.8)'; c.lineWidth = R * .004; [.49, .445].forEach(r => { c.beginPath(); c.arc(0, 0, R * r, 0, TAU); c.stroke(); });
  for (let i = 0; i < NP; i++) { const a = pocketAng(i) - PA / 2; c.beginPath(); c.moveTo(Math.cos(a) * R * .445, Math.sin(a) * R * .445); c.lineTo(Math.cos(a) * R * .49, Math.sin(a) * R * .49); c.stroke(); }
  c.strokeStyle = GOLD[1]; c.lineWidth = R * .01; c.beginPath(); c.arc(0, 0, R * .39, 0, TAU); c.stroke();
  // wooden cone
  g = c.createRadialGradient(0, 0, R * .05, 0, 0, R * .39); g.addColorStop(0, '#9a3a26'); g.addColorStop(.6, '#5a1c11'); g.addColorStop(1, '#2e0d08');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * .385, 0, TAU); c.fill();
  for (let k = 0; k < 8; k++) { c.save(); c.rotate(k * Math.PI / 4 + Math.PI / 8); c.translate(0, -R * .3); c.beginPath(); c.moveTo(0, -R * .03); c.lineTo(R * .012, 0); c.lineTo(0, R * .03); c.lineTo(-R * .012, 0); c.closePath(); c.fillStyle = GOLD[1]; c.fill(); c.restore(); }
  // turret
  for (let k = 0; k < 4; k++) {
    c.save(); c.rotate(k * Math.PI / 2 + Math.PI / 4);
    const gg = c.createLinearGradient(-R * .02, 0, R * .02, 0); gg.addColorStop(0, GOLD[2]); gg.addColorStop(.5, GOLD[0]); gg.addColorStop(1, GOLD[2]);
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = R * .02; c.shadowOffsetY = R * .012; c.fillStyle = gg;
    c.beginPath(); c.moveTo(-R * .018, 0); c.lineTo(-R * .012, -R * .2); c.lineTo(R * .012, -R * .2); c.lineTo(R * .018, 0); c.fill();
    c.beginPath(); c.arc(0, -R * .205, R * .026, 0, TAU); c.fill(); c.restore();
  }
  g = c.createRadialGradient(-R * .02, -R * .02, R * .005, 0, 0, R * .1); g.addColorStop(0, '#fff6cf'); g.addColorStop(.4, GOLD[0]); g.addColorStop(1, '#7a5718');
  c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = R * .03; c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * .1, 0, TAU); c.fill(); c.shadowBlur = 0;
  c.fillStyle = '#7d0d12'; c.beginPath(); c.arc(0, 0, R * .028, 0, TAU); c.fill();

  // --- gloss (static, above everything) ---
  c = glossL.getContext('2d'); c.translate(R, R);
  g = c.createRadialGradient(-R * .35, -R * .45, R * .02, -R * .2, -R * .3, R * .8); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(.35, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * .985, 0, TAU); c.fill();
  g = c.createRadialGradient(0, 0, R * .8, 0, 0, R); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
}
function layoutWheel() {
  const w = wheelWrap.clientWidth, h = wheelWrap.clientHeight; if (!w || !h) return;
  const S = Math.floor(Math.min(w, h) * .88); DPR = Math.min(devicePixelRatio || 1, 2.5);
  if (S === WS && wheel.width === S * DPR) return;
  WS = S; wheel.style.width = wheel.style.height = S + 'px'; wheel.width = wheel.height = S * DPR; buildLayers();
  const pt = $('#pointer'), top = (h - S) / 2, pw = Math.max(18, S * .052), ph = pw * 40 / 26;
  pt.style.width = pw + 'px'; pt.style.top = (top + S * .5 * (1 - .765) - ph + 2) + 'px';
}
addEventListener('resize', () => { WS = 0; layoutWheel(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { WS = 0; if (scene === 'table') layoutWheel(); }); // redraw the numbers once the face has loaded

// wheel / ball state (angles in radians, clockwise positive)
const W = { th: 0, idle: .16, rest: 0, r: .625, phi: pocketAng(0), t: -1, plan: null, spinning: false, trail: [] };
function drawWheel() {
  if (!baseL) return; const S = WS * DPR, R = S / 2, c = wctx; c.clearRect(0, 0, S, S);
  c.drawImage(baseL, 0, 0);
  c.save(); c.translate(R, R); c.rotate(W.th); c.drawImage(rotorL, -R, -R); c.restore();
  const a = W.th + W.phi, r = W.r * R, bx = R + Math.cos(a) * r, by = R + Math.sin(a) * r, br = R * .026;
  // motion trail
  if (W.trail.length > 1 && W.spinning) {
    for (let i = 1; i < W.trail.length; i++) {
      const p0 = W.trail[i - 1], p1 = W.trail[i]; c.strokeStyle = `rgba(255,248,230,${.22 * i / W.trail.length})`; c.lineWidth = br * 1.1 * i / W.trail.length;
      c.lineCap = 'round'; c.beginPath(); c.moveTo(R + Math.cos(p0.a) * p0.r * R, R + Math.sin(p0.a) * p0.r * R); c.lineTo(R + Math.cos(p1.a) * p1.r * R, R + Math.sin(p1.a) * p1.r * R); c.stroke();
    }
  }
  const lift = W.lift || 0;
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(bx + br * (.5 + lift * 1.5), by + br * (.7 + lift * 2), br * 1.05, br * .8, 0, 0, TAU); c.fill();
  const g = c.createRadialGradient(bx - br * .35, by - br * .4, br * .1, bx, by, br * (1 + lift * .4)); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#ece5d6'); g.addColorStop(1, '#a89f8c');
  c.fillStyle = g; c.beginPath(); c.arc(bx, by, br * (1 + lift * .4), 0, TAU); c.fill();
  c.drawImage(glossL, 0, 0);
}
let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
  if (scene !== 'table' || !baseL) return;
  if (W.spinning) spinStep(now); else if (!W.hold) { W.th += W.idle * dt; }
  drawWheel();
}
requestAnimationFrame(frame);

/* spin plan: wheel and ball integrate independently, then the ball is steered into the chosen pocket,
   and the wheel is timed so that pocket stops under the pointer */
const T_END = 12.6, STEP = 1 / 240;
function planSpin(target) {
  const wi = W.idle, V0 = rnd(13, 15.5), tauB = rnd(3.1, 3.7), Vc = 2.4, TAU_W = 3.3;
  const sW = t => smooth(0, .8, t), taper = t => 1 - smooth(T_END - 3.2, T_END, t);
  const wBase = t => sW(t) * Math.exp(-Math.max(0, t - .8) / TAU_W) * taper(t);
  let A = 0, B = 0; for (let t = 0; t < T_END; t += STEP) { A += wi * (1 - sW(t)) * taper(t) * STEP; B += wBase(t) * STEP; }
  const want = ((-target * PA - W.th) % TAU + TAU) % TAU; // Δ ≡ want (mod 2π): pocket `target` ends under pointer
  let best = null; for (let m = 1; m <= 4; m++) { const d = want + m * TAU, w0 = (d - A) / B; if (!best || Math.abs(w0 - 3.7) < Math.abs(best.w0 - 3.7)) best = { w0, d }; }
  const W0 = best.w0;
  const n = Math.ceil(T_END / STEP) + 2, th = new Float32Array(n); th[0] = W.th;
  for (let i = 1; i < n; i++) { const t = i * STEP; th[i] = th[i - 1] + (wi * (1 - sW(t)) * taper(t) + W0 * wBase(t)) * STEP; }
  const wOmega = t => wi * (1 - sW(t)) * taper(t) + W0 * wBase(t);
  // ball phase 1
  const vb = t => V0 * smooth(0, .45, t) * Math.exp(-t / tauB);
  const T1 = tauB * Math.log(V0 / Vc) + .2;
  const nb = Math.ceil(T1 / STEP) + 2, thb = new Float32Array(nb); thb[0] = W.th + W.phi;
  for (let i = 1; i < nb; i++) thb[i] = thb[i - 1] - vb(i * STEP) * STEP;
  const at = (arr, t) => { const f = clamp(t / STEP, 0, arr.length - 1.001), i = Math.floor(f); return lerp(arr[i], arr[i + 1], f - i); };
  const phiS = at(thb, T1) - at(th, T1), phiT = pocketAng(target), u0 = vb(T1) + wOmega(T1);
  const delta = (((phiS - phiT) % TAU) + TAU) % TAU;
  let k = Math.round((u0 * 1.85 - delta) / TAU); while (delta + k * TAU < 1.6) k++;
  const D = delta + k * TAU, T2 = 2 * D / u0;
  return { th, thb, at, V0, W0, T1, T2, D, u0, phiS, phiT, target, wOmega, vb, lastDef: 0, lastPocket: 0, lastBounce: 0, landed: false };
}
function spinStep(now) {
  const P = W.plan, t = (now - W.t0) / 1000; if (!P) return;
  W.th = P.at(P.th, Math.min(t, T_END));
  const wNorm = clamp(Math.abs(P.wOmega(Math.min(t, T_END))) / P.W0, 0, 1);
  let r, phi, ballV = 0, lift = 0;
  if (t < P.T1) {
    const thb = P.at(P.thb, t); phi = thb - W.th; ballV = P.vb(t) / P.V0;
    r = lerp(.625, .805, smooth(0, .55, t)) + Math.sin(t * 31) * .003 * ballV; lift = smooth(0, .4, t) * (1 - smooth(.4, .9, t)) * .6;
    const idx = Math.floor((thb + .3927) / (Math.PI / 4)); if (idx !== P.lastDef && ballV > .12) { Snd.deflector(clamp(ballV * 1.2, .25, 1)); } P.lastDef = idx;
  } else {
    const s = clamp((t - P.T1) / P.T2, 0, 1);
    phi = P.phiS - P.D * (2 * s - s * s) + .05 * Math.pow(1 - s, 3) * Math.sin(s * 40);
    const bounce = s > .22 ? .034 * Math.pow(1 - s, 2) * Math.abs(Math.sin(s * Math.PI * 8.5)) : 0;
    r = lerp(.805, .625, smooth(.06, .8, s)) + bounce; lift = bounce * 7; ballV = (1 - s) * .3;
    const pk = Math.floor(phi / PA); if (pk !== P.lastPocket) { Snd.pocketTick(clamp(.35 + (1 - s) * .9 * (s > .3 ? 1 : .6), .3, 1)); P.lastPocket = pk; }
    const bk = Math.floor(s * 8.5); if (s > .25 && bk !== P.lastBounce && s < .97) { Snd.pocketTick(.9); } P.lastBounce = bk;
    if (s >= 1 && !P.landed) { P.landed = true; Snd.ballLand(); }
  }
  W.phi = phi; W.r = r; W.lift = lift;
  W.trail.push({ a: W.th + phi, r }); if (W.trail.length > 10) W.trail.shift();
  Snd.spinUpdate(wNorm, ballV, t < P.T1 + P.T2 * .6);
  if (t >= T_END + .1) finishSpin();
}
function finishSpin() {
  const P = W.plan; W.spinning = false; W.hold = true; spinning = false; $('#btnSpin').disabled = false; W.rest = P.target; W.phi = P.phiT; W.r = .625; W.lift = 0; W.trail = [];
  W.th = P.at(P.th, T_END); Snd.spinStop(); showResult(P.target);
}

/* ---------- 4. coins, zones, dealer ---------- */
const coins = [1, 2, 3, 4, 5].map(n => ({ n, z: 0 }));
let dropped = 0, busy = false, spinning = false, autoTimer = 0;
const zonesEl = $('#zones'), rackEl = $('#rack'), hint = $('#hint');
function buildTable() {
  zonesEl.innerHTML = rackEl.innerHTML = '';
  for (let p = 1; p <= 5; p++) {
    const z = document.createElement('div'); z.className = 'zone'; z.dataset.z = p;
    z.innerHTML = `<div class="zn">${PROJ[p].zone}</div><div class="zs">${PROJ[p].zsub}</div><div class="zi">${p}</div><div class="stack"></div><a class="zopen" href="#project-${p}" aria-label="Open ${PROJ[p].title}">Open →</a>`;
    zonesEl.appendChild(z);
    const s = document.createElement('div'); s.className = 'slot'; s.dataset.s = p; rackEl.appendChild(s);
  }
}
const OFF = [[.5, .66], [.72, .6], [.3, .6], [.62, .8], [.4, .82]];
function coinPos(j) { const o = OFF[j % OFF.length]; return { x: o[0], y: o[1] }; }
function renderCoins() {
  $$('.coin').forEach(c => c.remove());
  const cnt = {};
  coins.forEach(co => {
    if (co.z < 0) return;
    const el = document.createElement('div'); el.className = 'coin'; el.dataset.n = co.n; el.setAttribute('aria-label', 'Coin ' + co.n);
    el.innerHTML = `<img src="${chipImg(co.n)}" alt="">`;
    if (co.z === 0) $(`.slot[data-s="${co.n}"]`).appendChild(el);
    else {
      const st = $(`.zone[data-z="${co.z}"] .stack`), j = cnt[co.z] = (cnt[co.z] || 0), pos = coinPos(j + co.n);
      el.style.left = `calc(${pos.x * 100}% - var(--chip)/2)`; el.style.top = `calc(${pos.y * 100}% - var(--chip)/2)`; el.style.transform = `rotate(${(co.n * 53) % 40 - 20}deg)`;
      cnt[co.z]++; st.appendChild(el);
    }
    if (dropped === co.n) { el.classList.add('dropped'); dropped = 0; }
  });
  const placed = coins.filter(c => c.z > 0).length;
  setStake();
  $('#btnSpin').disabled = spinning || busy;
  if (!spinning && !busy && !$('#hint').dataset.keep) setHint(placed ? `${placed} coin${placed > 1 ? 's' : ''} on the table. Spin when you're ready.` : 'Drag a chip onto a project — or let the dealer do the honours.');
}
// the stake counts up or down as chips land on or leave the table
const stakeOf = z => coins.filter(c => z ? c.z === z : c.z > 0).reduce((a, c) => a + DENOM[c.n], 0);
let stakeShown = 0, stakeRaf = 0;
function setStake() {
  const to = stakeOf(), n = coins.filter(c => c.z > 0).length, zs = new Set(coins.filter(c => c.z > 0).map(c => c.z)).size, el = $('#stakeVal');
  $('#stakeNote').textContent = n ? `${n} chip${n > 1 ? 's' : ''} on ${zs} project${zs > 1 ? 's' : ''}` : 'No chips down yet';
  $('#stake').classList.toggle('live', n > 0); if (to === stakeShown && !stakeRaf) return;
  const from = stakeShown, t0 = performance.now(); cancelAnimationFrame(stakeRaf);
  if (to > from) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  (function f(now) { const t = reduce ? 1 : clamp((now - t0) / 420, 0, 1); stakeShown = Math.round(lerp(from, to, easeOut(t))); el.textContent = String(stakeShown).padStart(3, '0'); stakeRaf = t < 1 ? requestAnimationFrame(f) : 0; })(t0);
}
// arriving at the table: the layout is dealt in and the dealer calls for bets
let voiceDue = false;
function tableEnter() {
  const el = $('#s-table'); el.classList.remove('staged'); void el.offsetWidth; el.classList.add('staged');
  voiceDue = true; setTimeout(callBets, reduce ? 0 : 520);
  clearTimeout(tableEnter.t); tableEnter.t = setTimeout(() => el.classList.remove('staged'), 2700); // so re-rendered chips do not replay the entrance
}
function callBets() { if (voiceDue && scene === 'table' && Snd.ready) { voiceDue = false; Snd.voice(); } }
$('#s-table').addEventListener('pointerdown', () => { if (voiceDue) { Snd.init(); callBets(); } }, true); // opened by link with no click yet: call on the first touch
function setHint(t, warn) { hint.textContent = t; hint.classList.toggle('warn', !!warn); }
// manual dragging with a little weight
let drag = null;
$('#s-table').addEventListener('pointerdown', e => {
  const el = e.target.closest('.coin'); if (!el || spinning || busy) return; e.preventDefault();
  const co = coins[+el.dataset.n - 1], r = el.getBoundingClientRect(), g = document.createElement('div'); g.className = 'ghost-coin'; g.innerHTML = `<img src="${chipImg(co.n)}" alt="">`;
  g.style.width = g.style.height = r.width + 'px'; document.body.appendChild(g); el.style.opacity = 0;
  drag = { co, g, id: e.pointerId, size: r.width, tx: e.clientX, ty: e.clientY, x: r.left + r.width / 2, y: r.top + r.height / 2 }; Snd.chipLift();
  if (!$('#s-table').classList.contains('dragging')) { $('#s-table').classList.add('dragging'); (function loop() {
    if (!drag) { $('#s-table').classList.remove('dragging'); return; }
    const dx = drag.tx - drag.x, dy = drag.ty - drag.y; drag.x += dx * .3; drag.y += dy * .3;
    drag.g.style.transform = `translate(${drag.x - drag.size / 2}px,${drag.y - drag.size / 2}px) scale(1.2) rotate(${clamp(dx * .7, -22, 22)}deg)`;
    requestAnimationFrame(loop);
  })(); }
  const z = zoneAt(e.clientX, e.clientY); $$('.zone').forEach(zz => zz.classList.toggle('over', zz === z));
});
function zoneAt(x, y) { const el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('.zone') : null; }
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return; drag.tx = e.clientX; drag.ty = e.clientY;
  const z = zoneAt(e.clientX, e.clientY); $$('.zone').forEach(zz => zz.classList.toggle('over', zz === z));
});
const dragEnd = e => {
  if (!drag || e.pointerId !== drag.id) return; const z = zoneAt(e.clientX, e.clientY), d = drag; drag = null; d.g.remove();
  $$('.zone').forEach(zz => zz.classList.remove('over'));
  d.co.z = z ? +z.dataset.z : 0; dropped = d.co.n; renderCoins(); Snd.chipClack(z ? 1 : .6);
};
addEventListener('pointerup', dragEnd); addEventListener('pointercancel', dragEnd);

function clearTable(quiet) {
  if (spinning || busy) return; hideResult(); coins.forEach(c => { c.z = 0; }); renderCoins(); if (!quiet) { Snd.chipClack(.5); }
}
$('#btnClear').onclick = () => clearTable();
$('#modeSelf').onclick = () => {
  if (spinning || busy) return; Snd.ui(); setMode('self'); rackEl.classList.remove('pulse'); void rackEl.offsetWidth; rackEl.classList.add('pulse');
  setHint('Drag a coin from the rack onto the project you want to explore.');
};
$('#modeDealer').onclick = () => { if (spinning || busy) return; Snd.ui(); setMode('dealer'); dealerPlace(); };
function setMode(m) { $('#modeSelf').classList.toggle('sel', m === 'self'); $('#modeDealer').classList.toggle('sel', m === 'dealer'); }

const dealer = $('#dealer'), PINCH = [63, 396];
const hs = { x: 0, t: 0, lag: 0 }, hFingers = $('.h-fingers', dealer);
function setHand(x, y, rot = 0, op = 1) {
  const now = performance.now(), vx = (x - hs.x) / Math.max(8, now - hs.t); hs.x = x; hs.t = now;
  hs.lag += (clamp(vx * 30, -15, 15) - hs.lag) * .16; // the wrist gets there first; the fingers trail and catch up
  dealer.style.opacity = op; dealer.style.transform = `translate(${x - PINCH[0]}px,${y - PINCH[1]}px) rotate(${(rot + hs.lag * .55).toFixed(2)}deg)`;
  hFingers.style.transform = `rotate(${(-hs.lag * .7).toFixed(2)}deg)`;
}
const grip = open => dealer.classList.toggle('open', open);
const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
async function dealerPlace() {
  if (busy) return; const tok = RUN; busy = true; hint.dataset.keep = 1; hideResult();
  $('#btnSpin').disabled = true; $('#dealerTag').classList.add('on'); setHint('The dealer is placing your coins…');
  if (coins.some(c => c.z)) { coins.forEach(c => c.z = 0); renderCoins(); await sleep(250, tok); }
  const nCoins = 2 + Math.floor(Math.random() * 3), picks = [1, 2, 3, 4, 5].sort(() => Math.random() - .5).slice(0, nCoins);
  const zs = [1, 2, 3, 4, 5].sort(() => Math.random() - .5).slice(0, 1 + Math.floor(Math.random() * 2));
  let first = true, hx, hy;
  for (const n of picks) {
    const slot = $(`.slot[data-s="${n}"]`), [sx, sy] = center(slot);
    if (first) { hx = sx; hy = -80; hs.x = hx; hs.lag = 0; setHand(hx, hy, 8, 1); await sleep(40, tok); first = false; }
    const [fx, fy] = [hx, hy]; grip(true);
    if (!await tween(reduce ? 1 : clamp(Math.hypot(sx - fx, sy - fy) * 1.5, 420, 760), (e) => setHand(lerp(fx, sx, e), lerp(fy, sy, e), lerp(8, -4, e)), backOut, tok)) return abortDealer();
    grip(false);
    const co = coins[n - 1]; co.z = -1; renderCoins();
    const g = document.createElement('div'); g.className = 'ghost-coin'; g.innerHTML = `<img src="${chipImg(n)}" alt="">`; g.style.zIndex = 69; document.body.appendChild(g);
    const sz = g.offsetWidth; Snd.chipLift(); g.style.transform = `translate(${sx - sz / 2}px,${sy - sz / 2}px) scale(1.12)`;
    if (!await sleep(170, tok)) { g.remove(); return abortDealer(); }
    const z = zs[Math.floor(Math.random() * zs.length)], zEl = $(`.zone[data-z="${z}"]`), cnt = coins.filter(c => c.z === z).length, pos = coinPos(cnt + n), zr = zEl.getBoundingClientRect();
    const tx = zr.left + zr.width * pos.x, ty = zr.top + zr.height * pos.y;
    const ok = await tween(reduce ? 1 : clamp(Math.hypot(tx - sx, ty - sy) * 1.9, 560, 1050), (e) => {
      const x = lerp(sx, tx, e), y = lerp(sy, ty, e) - Math.sin(e * Math.PI) * 46, sc = 1.12 + Math.sin(e * Math.PI) * .12;
      setHand(x, y, lerp(-4, (tx - innerWidth / 2) / innerWidth * 22, e)); g.style.transform = `translate(${x - sz / 2}px,${y - sz / 2}px) scale(${sc})`; hx = x; hy = y;
    }, easeIO, tok);
    g.remove(); if (!ok) return abortDealer();
    co.z = z; dropped = n; renderCoins(); Snd.chipClack(1); grip(true);
    const [rx, ry] = [hx, hy]; // let go: the hand springs up off the chip, then hangs for a beat
    if (!await tween(reduce ? 1 : 300, e => { hy = ry - 20 * e; setHand(rx, hy, (tx - innerWidth / 2) / innerWidth * 22); }, backOut, tok)) return abortDealer();
    if (!await tween(reduce ? 1 : 240, (e, t) => setHand(rx + Math.sin(t * Math.PI) * 3, hy + Math.sin(t * Math.PI * 2) * 2, (tx - innerWidth / 2) / innerWidth * 22), t => t, tok)) return abortDealer();
  }
  const [fx, fy] = [hx, hy];
  await tween(reduce ? 1 : 650, e => setHand(fx + e * 60, fy - e * (fy + 260), lerp(0, 14, e), 1 - e), easeIO, tok);
  grip(false); busy = false; delete hint.dataset.keep; $('#dealerTag').classList.remove('on'); dealer.style.opacity = 0; renderCoins();
  setHint('The dealer has placed your coins. Spin when you are ready.');
}
function abortDealer() { grip(false); busy = false; delete hint.dataset.keep; $('#dealerTag').classList.remove('on'); dealer.style.opacity = 0; }

// ---- spin ----
$('#btnSpin').onclick = () => {
  if (spinning || busy) return; Snd.init();
  const placed = coins.filter(c => c.z > 0);
  if (!placed.length) { setHint('Place at least one coin first — or ask the dealer to do it for you.', true); rackEl.classList.remove('shake'); void rackEl.offsetWidth; rackEl.classList.add('shake'); return; }
  // the coins steer the ball: weighted by coin number, so a bet on a project lands on that project
  const wgt = {}; placed.forEach(c => wgt[c.z] = (wgt[c.z] || 0) + c.n);
  let tot = Object.values(wgt).reduce((a, b) => a + b, 0), r = Math.random() * tot, proj = placed[0].z;
  for (const k in wgt) { r -= wgt[k]; if (r <= 0) { proj = +k; break; } }
  const pockets = []; for (let i = 0; i < NP; i++) if (projOf(i) === proj && i !== W.rest) pockets.push(i);
  const target = pockets[Math.floor(Math.random() * pockets.length)];
  G.spins++; G.won += stakeOf(proj) * 5; voiceDue = false;
  hideResult(); cancelAuto(); spinning = true; $('#btnSpin').disabled = true; setHint('No more bets…');
  W.hold = false; W.plan = planSpin(target); W.t0 = performance.now(); W.spinning = true; W.trail = []; Snd.spinStart();
};
function showResult(pocket) {
  const p = projOf(pocket), num = ORDER[pocket], res = $('#result');
  $('img', res).src = chipImg(p); $('b', res).textContent = `${num} — ${PROJ[p].zone}`; $('small', res).textContent = 'Opening project…  tap to open now';
  res.classList.add('on'); res.dataset.p = p; $$('.zone').forEach(z => z.classList.toggle('win', +z.dataset.z === p));
  Snd.win(); setHint(`The ball lands on ${num}. Called it.`);
  autoTimer = setTimeout(() => { openProject(p, 0); }, 3600);
}
function hideResult() { $('#result').classList.remove('on'); $$('.zone').forEach(z => z.classList.remove('win')); }
function cancelAuto() { clearTimeout(autoTimer); autoTimer = 0; }
$('#result').onclick = () => { cancelAuto(); openProject(+$('#result').dataset.p, 0); };

/* ---------- 5. project: stacked deck of boards (js/deck.js) + board zoom ---------- */
const view = { p: 1, i: 0, s: 1, tx: 0, ty: 0, bw: 0, bh: 0, sw: 0, sh: 0, token: 0 };
const board = $('#board'), stageV = $('#stage'), inspect = $('#inspect'), viewerEl = $('#s-viewer'), ASPECT = 3400 / 1202;
let lastDeal = 0;
const deck = Deck.create({
  scroller: viewerEl, track: $('#deck'), stage: $('#deckStage'), cards: $('#deckCards'), above: $('#deckTop'), below: $('#deckCap'), aspect: ASPECT,
  onChange(i) {
    $('#deckNow').textContent = pad(i + 1); viewerEl.classList.toggle('dealt', i > 0);
    $$('#deckPips button').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('past', k < i); });
    if (!inspect.hidden || i === view.i) return;
    view.i = i; const now = performance.now();
    if (scene === 'viewer' && now - lastDeal > 260) { Snd.cardFlip(.25); lastDeal = now; }
  },
  onOpen: i => openInspect(i)
});
function openProject(p, i = 0) {
  cancelAuto(); view.p = p; visited.add(p); updateHud(); setTimeout(() => Snd.shuffle(), 420);
  fadeGo('viewer', () => {
    const P = PROJ[p], n = P.pages.length, next = PROJ[p % 5 + 1];
    $('#vChip').src = $('#iChip').src = chipImg(p); $('#vTitle').textContent = $('#iTitle').textContent = P.title; $('#vSub').textContent = $('#iSub').textContent = P.sub;
    $('#deckGhost').textContent = P.title; $('#deckAll').textContent = pad(n);
    $('#deChip').src = chipImg(next.id); $('#deTitle').textContent = next.title; $('#deSub').textContent = next.sub; $('#deNext').href = '#project-' + next.id;
    const pips = $('#deckPips'), th = $('#thumbs'); pips.innerHTML = th.innerHTML = '';
    P.pages.forEach((pg, k) => {
      const d = document.createElement('button'); d.setAttribute('aria-label', `Go to board ${k + 1} of ${n}`); d.onclick = () => deck.goTo(k); pips.appendChild(d);
      const b = document.createElement('button'); b.innerHTML = `<img loading="lazy" src="${small(pg)}" alt="Board ${k + 1}">`; b.onclick = () => { view.i = k; showBoard(); }; th.appendChild(b);
    });
    viewerEl.classList.remove('dealt'); viewerEl.scrollTop = 0; view.i = clamp(i, 0, n - 1);
    deck.load(P.pages.map((pg, k) => ({ src: small(pg), srcset: `${small(pg)} 1700w, ${big(pg)} 3400w`, alt: `${P.title} — board ${k + 1} of ${n}` })));
    if (view.i) deck.goTo(view.i, 'auto');
    Parallax.refresh(); updateHud();
    if (innerHeight > innerWidth && innerWidth < 800 && !openProject.hinted) { openProject.hinted = 1; toast('Tap a board to zoom in'); }
  });
}
// --- zoom: the pan / pinch / full-screen board viewer, opened on top of the deck ---
function openInspect(i) {
  view.i = clamp(i, 0, PROJ[view.p].pages.length - 1); inspect.hidden = false; showBoard(); Snd.zoom(true); $('#vBack').focus({ preventScroll: true });
}
function closeInspect(quiet) {
  if (inspect.hidden) return; exitFs(); inspect.hidden = true;
  if (scene === 'viewer') deck.goTo(view.i, 'auto'); // the deck picks up on the board that was being read
  if (!quiet) { Snd.zoom(false); $('#btnZoom').focus({ preventScroll: true }); }
}
function fitBoard(keep) {
  if (inspect.hidden) return;
  const sw = stageV.clientWidth, sh = stageV.clientHeight; view.sw = sw; view.sh = sh;
  const bw = Math.min(sw * .985, sh * .985 * ASPECT); view.bw = bw; view.bh = bw / ASPECT;
  board.style.width = bw + 'px'; board.style.height = view.bh + 'px';
  if (!keep) { view.s = 1; }
  setView(view.s, null, null, true);
}
function setView(s, px, py, fresh) {
  s = clamp(s, 1, 8); const sw = view.sw, sh = view.sh; let { tx, ty } = view;
  if (fresh && s === 1) { tx = (sw - view.bw) / 2; ty = (sh - view.bh) / 2; }
  else if (px !== null && px !== undefined) { const k = s / view.s; tx = px - (px - tx) * k; ty = py - (py - ty) * k; }
  else if (s !== view.s) { const px2 = sw / 2, py2 = sh / 2, k = s / view.s; tx = px2 - (px2 - tx) * k; ty = py2 - (py2 - ty) * k; }
  const w = view.bw * s, h = view.bh * s;
  tx = w <= sw ? (sw - w) / 2 : clamp(tx, sw - w, 0); ty = h <= sh ? (sh - h) / 2 : clamp(ty, sh - h, 0);
  view.s = s; view.tx = tx; view.ty = ty; board.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
  $('#zoomLab').textContent = Math.round(s * 100) + '%'; stageV.classList.toggle('zoomed', s > 1.01);
}
function showBoard() {
  const P = PROJ[view.p], pg = P.pages[view.i], tok = ++view.token, last = P.pages.length;
  board.alt = `${P.title} — board ${view.i + 1} of ${last}`; board.src = small(pg);
  const u = new Image(); u.src = big(pg); u.decode().then(() => { if (tok === view.token) board.src = u.src; }).catch(() => {});
  [pg - 1, pg + 1].forEach(q => { if (P.pages.includes(q)) { const i = new Image(); i.src = small(q); } });
  fitBoard(false);
  $('#vCount').textContent = `${pad(view.i + 1)} / ${pad(last)}`;
  $$('#thumbs button').forEach((b, k) => { b.classList.toggle('cur', k === view.i); if (k === view.i) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  $('#vPrev').disabled = view.i === 0; $('#vNext').disabled = view.i === last - 1;
}
function nav(d) { const i = clamp(view.i + d, 0, PROJ[view.p].pages.length - 1); if (i !== view.i) { view.i = i; showBoard(); } }
$('#vPrev').onclick = e => { e.stopPropagation(); nav(-1); }; $('#vNext').onclick = e => { e.stopPropagation(); nav(1); };
$('#vIn').onclick = () => setView(view.s * 1.4); $('#vOut').onclick = () => setView(view.s / 1.4); $('#vReset').onclick = () => fitBoard(false);
$('#vBack').onclick = () => closeInspect(); $('#btnZoom').onclick = () => openInspect(deck.index);
$('#btnFinish').onclick = () => { Snd.ui(); fadeGo('over'); };
function inFs() { return document.fullscreenElement || inspect.classList.contains('immersive'); }
function exitFs() { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); inspect.classList.remove('immersive'); setTimeout(() => fitBoard(true), 60); }
function toggleFs() {
  if (inFs()) return exitFs();
  inspect.classList.add('immersive');
  const rq = inspect.requestFullscreen || inspect.webkitRequestFullscreen;
  if (rq) { try { const pr = rq.call(inspect); pr && pr.then && pr.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {} }
  setTimeout(() => fitBoard(true), 120);
}
$('#vFs').onclick = toggleFs; $('#vexit').onclick = exitFs;
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) inspect.classList.remove('immersive'); setTimeout(() => fitBoard(true), 80); });
addEventListener('resize', () => fitBoard(true));
// gestures
const ptrs = new Map(); let pan = null, pinch = null, lastTap = 0, sw0 = null;
stageV.addEventListener('pointerdown', e => {
  if (e.target.closest('.vnav,.ib')) return; stageV.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: view.s }; pan = null; sw0 = null; }
  else { pan = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty, moved: 0 }; sw0 = { x: e.clientX, y: e.clientY }; }
});
stageV.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); const r = stageV.getBoundingClientRect();
  if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); setView(pinch.s * d / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); }
  else if (pan) { const dx = e.clientX - pan.x, dy = e.clientY - pan.y; pan.moved = Math.max(pan.moved, Math.hypot(dx, dy)); if (view.s > 1.01) { view.tx = pan.tx + dx; view.ty = pan.ty + dy; setView(view.s); stageV.classList.add('panning'); } }
});
const ptrUp = e => {
  if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); stageV.classList.remove('panning');
  if (pinch && ptrs.size < 2) pinch = null;
  if (pan && ptrs.size === 0) {
    const r = stageV.getBoundingClientRect(), now = performance.now();
    if (view.s <= 1.01 && sw0 && e.pointerType !== 'mouse' && Math.abs(e.clientX - sw0.x) > 70 && Math.abs(e.clientY - sw0.y) < 60) nav(e.clientX < sw0.x ? 1 : -1);
    else if (pan.moved < 6) { if (now - lastTap < 320) { view.s > 1.05 ? fitBoard(false) : setView(2.6, e.clientX - r.left, e.clientY - r.top); lastTap = 0; } else lastTap = now; }
    pan = null;
  }
};
stageV.addEventListener('pointerup', ptrUp); stageV.addEventListener('pointercancel', ptrUp);
stageV.addEventListener('wheel', e => { e.preventDefault(); const r = stageV.getBoundingClientRect(); setView(view.s * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
addEventListener('keydown', e => {
  if (e.key === 'Escape' && menuOpen()) return closeMenu();
  if (scene === 'viewer' && !inspect.hidden) { // zoom view
    if (e.key === 'ArrowRight') nav(1); else if (e.key === 'ArrowLeft') nav(-1);
    else if (e.key === '+' || e.key === '=') setView(view.s * 1.3); else if (e.key === '-') setView(view.s / 1.3); else if (e.key === '0') fitBoard(false);
    else if (e.key === 'f' || e.key === 'F') toggleFs(); else if (e.key === 'Escape' && !document.fullscreenElement) { if (inFs()) exitFs(); else closeInspect(); }
  } else if (scene === 'viewer') { // deck: keys deal one board at a time while the deck is pinned
    const onCtl = e.target.closest && e.target.closest('a,button');
    const fwd = ['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !onCtl), bck = ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key);
    if ((fwd || bck) && deck.pinned()) {
      e.preventDefault();
      if (fwd && deck.index === deck.count - 1) viewerEl.scrollTo({ top: $('#deckEnd').offsetTop, behavior: reduce ? 'auto' : 'smooth' });
      else deck.goTo(deck.index + (fwd ? 1 : -1));
    } else if ((e.key === 'z' || e.key === 'Z') && deck.pinned()) openInspect(deck.index);
    else if (e.key === 'Escape') location.hash = '#work';
  }
});

/* ---------- 6. game over: the count, and whether the house or the visitor won ---------- */
const overEl = $('#s-over');
async function overStage() {
  const tok = RUN, seen = visited.size, left = 5 - seen, win = left === 0, missed = [1, 2, 3, 4, 5].filter(p => !visited.has(p));
  overEl.classList.remove('staged', 'win', 'lose'); $('#oBurst').innerHTML = ''; void overEl.offsetWidth;
  $('#oTitle').textContent = win ? 'Full house.' : seen ? `The house keeps ${['', 'one', 'two', 'three', 'four'][left]}.` : 'You never bet.';
  $('#oLine').textContent = win ? 'All five projects seen. The odds were designed in your favour.' : seen ? `${left} project${left > 1 ? 's are' : ' is'} still face down. Turn ${left > 1 ? 'them' : 'it'} over, or cash out now.` : 'Five projects are still face down on the table.';
  $('#oStamp').innerHTML = win ? 'Winner' : 'Game over.<br>Or is it?';
  $('#oChips').innerHTML = [1, 2, 3, 4, 5].map(p => `<a href="#project-${p}" class="${visited.has(p) ? 'seen' : ''}" title="${PROJ[p].title}" aria-label="${PROJ[p].title}${visited.has(p) ? ' (seen)' : ' (not seen yet)'}"><img src="${chipImg(p)}" alt=""></a>`).join('');
  const m = $('#oMissed'); m.hidden = win; if (!win) { m.href = '#project-' + missed[0]; m.textContent = seen ? 'See what you missed' : 'Show me the work'; }
  ['#oSeen', '#oSpins', '#oWon'].forEach(q => $(q).textContent = q === '#oSeen' ? '0 / 5' : '0');
  if (!await sleep(reduce ? 0 : 1500, tok) || scene !== 'over') return;
  overEl.classList.add('staged', win ? 'win' : 'lose'); Snd.cardFlip(.9); setTimeout(() => { if (scene === 'over') Snd.chipClack(1); }, 2500); // the slip slides across; the stamp lands
  if (!await sleep(reduce ? 0 : 700, tok)) return;
  const count = (q, to, fmt) => tween(reduce ? 1 : 300 + Math.min(700, to * 4), e => { const v = Math.round(to * e); if ($(q).textContent !== fmt(v)) { $(q).textContent = fmt(v); Snd.tick(); } }, easeOut, tok);
  if (!await count('#oSeen', seen, v => v + ' / 5')) return; if (!await count('#oSpins', G.spins, String)) return; if (!await count('#oWon', G.won, v => v.toLocaleString('en-IN'))) return;
  if (scene !== 'over') return;
  if (!win) return Snd.lose();
  Snd.jackpot(); if (reduce) return; // a winner gets paid in chips
  $('#oBurst').innerHTML = Array.from({ length: 16 }, (_, i) => `<img src="${chipImg(i % 5 + 1)}" alt="" style="left:${(4 + Math.random() * 92).toFixed(1)}%;--d:${(Math.random() * .9).toFixed(2)}s;--t:${(1.5 + Math.random() * 1.3).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--s:${(.6 + Math.random() * .7).toFixed(2)}">`).join('');
}
$('#btnCash').onclick = () => { Snd.ui(); Snd.chipClack(1); fadeGo('cash', startPrint); };
$('#btnAgain2').onclick = () => playAgain();
overEl.addEventListener('pointermove', e => { if (reduce) return; const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; $('#overBg').style.transform = `translate(${Math.round(-x * 24)}px,${Math.round(-y * 16)}px)`; });

/* ---------- 7. cash-out ticket ---------- */
const tkt = $('#tkt'), body = $('#tktBody'), printer = $('#printer'), tearHint = $('#tearHint');
const T = { printed: false, torn: false, printing: false, down: null, p: 0, sign: 1, lastRip: 0 };
function ticketReset() {
  T.printed = T.torn = T.printing = false; T.down = null; T.p = 0;
  tkt.style.transition = 'none'; tkt.style.transform = 'translateY(-102%)'; body.style.transition = 'none'; body.style.transform = ''; body.classList.remove('free', 'drop'); printer.classList.remove('kick'); printer.style.setProperty('--cut-on', 0); T.notch = -1;
  tearHint.classList.remove('on'); printer.classList.remove('busy'); body.style.touchAction = 'none';
}
async function startPrint() {
  const tok = RUN; ticketReset(); await sleep(500, tok); if (tok !== RUN) return;
  T.printing = true; printer.classList.add('busy'); Snd.printStart();
  const H = tkt.offsetHeight; let y = H;
  while (y > 0) {
    y = Math.max(0, y - rnd(6, 12)); tkt.style.transform = `translateY(${-y * 1.02}px)`; Snd.printStep();
    if (!await sleep(reduce ? 5 : rnd(40, 70), tok)) return;
  }
  tkt.style.transform = 'translateY(0)'; printer.classList.remove('busy'); T.printing = false; T.printed = true;
  await sleep(350, tok); if (tok === RUN) tearHint.classList.add('on');
}
body.addEventListener('pointerdown', e => {
  if (!T.printed || e.target.closest('a,button')) return;
  if (T.torn) { if (e.pointerType === 'mouse') { T.down = { free: true, x: e.clientX, y: e.clientY, ox: T.ox || 0, oy: T.oy || 0 }; body.setPointerCapture(e.pointerId); } return; }
  const r = body.getBoundingClientRect(); T.sign = (e.clientX - r.left) < r.width / 2 ? -1 : 1; body.style.transformOrigin = T.sign < 0 ? '100% 0' : '0 0';
  T.down = { x: e.clientX, y: e.clientY }; T.pt = 0; body.style.transition = 'none'; body.setPointerCapture(e.pointerId); tearHint.classList.remove('on');
});
body.addEventListener('pointermove', e => {
  const d = T.down; if (!d) return;
  if (d.free) { T.ox = clamp(d.ox + e.clientX - d.x, -140, 140); T.oy = clamp(d.oy + e.clientY - d.y, -20, 160); body.classList.remove('drop'); body.style.transform = `translate(${T.ox}px,${T.oy + 34}px) rotate(${T.ox * .03 - 1.2}deg)`; return; }
  T.pt = clamp((Math.max(0, e.clientY - d.y) + .35 * Math.abs(e.clientX - d.x)) / 300, 0, 1); if (!T.raf) T.raf = requestAnimationFrame(tearLoop);
});
function tearLoop() { // the paper gives at its own pace: a slow, even rip along the perforation, never a snap
  T.raf = 0; if (!T.down || T.down.free || T.torn) return;
  const step = clamp(T.pt - T.p, -.03, reduce ? 1 : .0095); T.p += step;
  body.style.transform = `translateY(${(T.p * 24).toFixed(1)}px) rotate(${(T.sign * T.p * 9).toFixed(2)}deg)`;
  printer.style.setProperty('--cut', T.p.toFixed(3)); printer.style.setProperty('--cut-on', T.p > .01 ? 1 : 0); // the blade tracks the pull
  const now = performance.now(); if (step > .002 && now - T.lastRip > 75) { Snd.rip(.3 + T.p * .5); T.lastRip = now; }
  const notch = Math.floor(T.p * 12); if (notch !== T.notch) { T.notch = notch; Snd.ratchet(); }
  if (T.p >= 1) return finishTear();
  if (Math.abs(T.pt - T.p) > .001) T.raf = requestAnimationFrame(tearLoop);
}
const tearUp = () => {
  const d = T.down; T.down = null; if (!d || d.free || T.torn) return;
  body.style.transition = 'transform .5s cubic-bezier(.3,1.7,.5,1)'; body.style.transform = ''; T.p = 0; printer.style.setProperty('--cut-on', 0); tearHint.classList.add('on');
};
body.addEventListener('pointerup', tearUp); body.addEventListener('pointercancel', tearUp);
function finishTear() {
  if (T.torn) return; T.torn = true; T.down = null; T.ox = 0; T.oy = 12; Snd.cutter(); buzz([20, 30, 60]); body.classList.add('free'); body.style.touchAction = 'auto';
  printer.style.setProperty('--cut', 1); printer.classList.remove('kick'); void printer.offsetWidth; printer.classList.add('kick'); // the machine kicks as the blade lands
  body.style.setProperty('--r0', (T.sign * T.p * 9).toFixed(2) + 'deg'); body.style.transition = 'none'; body.classList.add('drop'); // cut free: it drops, swings and settles
  setTimeout(() => { if (T.torn) { body.style.transform = 'translate(0,46px) rotate(-1.2deg)'; body.classList.remove('drop'); printer.style.setProperty('--cut-on', 0); } }, 1200);
  tearHint.classList.remove('on'); toast('Clean cut. It’s yours.');
}
body.addEventListener('keydown', e => { if (e.key === 'Enter' && T.printed && !T.torn && e.target === body) finishTear(); });
$$('[data-copy]').forEach(b => b.onclick = async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); toast('Copied — ' + b.dataset.copy); } catch (e) { toast(b.dataset.copy); } Snd.ui();
});
$$('.js-hire').forEach(a => a.addEventListener('click', () => { Snd.chipClack(1); try { navigator.clipboard.writeText(EMAIL).then(() => toast('Email copied — ' + EMAIL)).catch(() => toast(EMAIL)); } catch (e) { toast(EMAIL); } }));

/* ---------- reset / replay ---------- */
function softReset() { // stop whatever is in flight (spin, dealer, print, zoom) before changing page
  RUN++; cancelAuto(); Snd.stopAll(); W.spinning = false; W.plan = null; W.phi = pocketAng(W.rest); W.r = .625; W.lift = 0; W.trail = [];
  W.hold = false; spinning = busy = false; delete hint.dataset.keep; drag && drag.g.remove(); drag = null; $$('.ghost-coin').forEach(g => g.remove());
  dealer.style.opacity = 0; $('#dealerTag').classList.remove('on'); coins.forEach(c => { if (c.z < 0) c.z = 0; });
  closeInspect(true); curtain.classList.remove('on'); renderCoins();
}
function resetCommon() { softReset(); coins.forEach(c => c.z = 0); hideResult(); setMode('self'); ticketReset(); renderCoins(); }
function returnToCasino() { Snd.ui(); resetCommon(); visited.clear(); G.spins = G.won = 0; landBg.style.transform = ''; fadeGo('landing', () => { updateHud(); }); }
function playAgain() { Snd.ui(); resetCommon(); visited.clear(); G.spins = G.won = 0; fadeGo('table'); }
$('#btnAgain').onclick = playAgain;

/* ---------- navigation: #hash routes, header menu, shared footer ----------
   Every nav link is an ordinary <a href="#about">. The hash is the single source of truth, so the
   back button, bookmarks and shared links all work, on any host and from the file system. */
const HASH = { landing: '#home', about: '#about', table: '#work', cash: '#contact' };
const hashFor = name => name === 'viewer' ? '#project-' + view.p : HASH[name] || null; // card / game-over keep the current hash
const curHash = () => location.hash.length > 1 ? location.hash : '#home';
function setHash(h) { if (h && curHash() !== h) location.hash = h; }
function parseHash(h) {
  const m = /^#project-([1-5])$/.exec(h); if (m) return { scene: 'viewer', p: +m[1] };
  const name = Object.keys(HASH).find(k => HASH[k] === h); return name ? { scene: name } : null;
}
const isCurrent = t => t.scene === scene && (t.scene !== 'viewer' || t.p === view.p);
function navTo(t) {
  closeMenu();
  if (t.scene === 'landing') return returnToCasino();
  softReset(); Snd.ui();
  if (t.scene === 'viewer') openProject(t.p);
  else if (t.scene === 'cash') fadeGo('cash', startPrint);
  else if (t.scene === 'table') fadeGo('table', hideResult);
  else fadeGo(t.scene);
}
addEventListener('hashchange', () => { const t = parseHash(curHash()); if (t && !isCurrent(t)) navTo(t); });
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]'), t = a && parseHash(a.getAttribute('href')); if (!t) return;
  closeMenu(); if (navWork.contains(a)) shutDrop();
  if (curHash() !== a.getAttribute('href')) return; // the browser updates the hash; hashchange routes it
  e.preventDefault(); // already on that address: go there if a game scene is showing, otherwise scroll back up
  if (!isCurrent(t)) navTo(t); else scrollTop();
});

const SCROLLERS = { about: '#s-about', viewer: '#s-viewer', cash: '#s-cash' }, footEl = $('#siteFoot');
const scroller = () => SCROLLERS[scene] ? $(SCROLLERS[scene]) : null;
function scrollTop() { const el = scroller(); el && el.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
function mountFooter(name) { // one footer, moved to the end of whichever scrolling scene is open
  const host = SCROLLERS[name] ? $(SCROLLERS[name]) : null;
  if (host) { if (footEl.parentNode !== host) host.appendChild(footEl); host.focus({ preventScroll: true }); }
  Parallax.use(host); bar.style.transform = 'scaleX(0)'; bar.classList.toggle('on', !!host);
}
$('#btnTop').onclick = () => { Snd.ui(); scrollTop(); };

// live chips in the footer (js/coins.js): every bet adds to the pile, and so does tapping the felt
const pit = Coins.create({ host: $('#pit'), images: [1, 2, 3, 4, 5].map(chipImg), cap: innerWidth < 700 ? 16 : 30, onHit: v => Snd.coinHit(v), onTap: () => Snd.pop() });
pit.rest(innerWidth < 700 ? 5 : 7); // a few chips lying still; they only move when touched
let taps = 0; const QUIPS = { 10: 'Ten taps. Feeling lucky?', 25: 'The house is getting nervous.', 50: 'Security has been notified.', 100: 'Fine. You own the casino.' };
footEl.addEventListener('click', e => { if (e.target.closest('a,button,.coin-p')) return; Snd.init(); Snd.pop(); pit.add(1, e.clientX - $('#pit').getBoundingClientRect().left); if (QUIPS[++taps]) toast(QUIPS[taps]); });
// the tab keeps the table warm while the visitor is away
const TITLE = document.title; document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'Your chips are getting cold…' : TITLE; });

/* scrolling: a mouse wheel moves the page in one eased glide instead of hard notches (trackpads and
   touch already scroll smoothly and are left alone); a thin bar under the header shows how far down you are */
const SW = { el: null, pos: 0, target: 0, raf: 0, last: 0 }, bar = $('#scrollBar');
function wheelGlide(e) {
  if (reduce || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || (e.deltaMode === 0 && Math.abs(e.deltaY) < 50)) return;
  const el = e.currentTarget; e.preventDefault();
  if (SW.el !== el || !SW.raf) { SW.el = el; SW.pos = SW.target = el.scrollTop; }
  SW.target = clamp(SW.target + e.deltaY * (e.deltaMode === 1 ? 34 : 1), 0, el.scrollHeight - el.clientHeight);
  if (!SW.raf) { SW.last = performance.now(); SW.raf = requestAnimationFrame(glide); }
}
function glide(now) {
  const d = SW.target - SW.pos, dt = Math.min(50, now - SW.last); SW.last = now;
  SW.pos = Math.abs(d) < .5 ? SW.target : SW.pos + d * (1 - Math.exp(-dt / 95)); SW.el.scrollTop = SW.pos;
  SW.raf = SW.pos === SW.target ? 0 : requestAnimationFrame(glide);
}
Object.values(SCROLLERS).forEach(q => {
  const el = $(q); el.addEventListener('wheel', wheelGlide, { passive: false });
  el.addEventListener('scroll', () => { if (scroller() === el) bar.style.transform = `scaleX(${(el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)).toFixed(4)})`; }, { passive: true });
});

const head = $('#hud'), btnMenu = $('#btnMenu'), navWork = $('.nav-work');
const menuOpen = () => head.classList.contains('open');
function setMenu(on) { head.classList.toggle('open', on); btnMenu.setAttribute('aria-expanded', on); $('.lbl', btnMenu).textContent = on ? 'Close' : 'Menu'; }
function closeMenu() { if (menuOpen()) setMenu(false); }
btnMenu.onclick = () => { Snd.menu(!menuOpen()); setMenu(!menuOpen()); };
// a faint tick as the pointer crosses anything clickable (mouse only), so the whole page feels wired up
let lastHover = null, hoverT = 0;
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return; const el = e.target.closest && e.target.closest('a,button,.zone,.coin,.deck-card.front'); if (!el || el === lastHover) { if (!el) lastHover = null; return; }
  lastHover = el; const now = performance.now(); if (now - hoverT > 70) { hoverT = now; Snd.hover(); }
});
function shutDrop() { // let the Work dropdown close after a choice, even while the pointer is still over it
  navWork.classList.add('shut'); if (navWork.contains(document.activeElement)) document.activeElement.blur();
}
['pointerleave', 'focusin'].forEach(ev => navWork.addEventListener(ev, () => navWork.classList.remove('shut')));
addEventListener('resize', closeMenu);

/* ---------- boot ---------- */
buildHud(); buildTable(); renderCoins(); cardReset(); $('#s-about').appendChild(footEl); updateHud(); landStage();
setSoundUi(Snd.on);
const first = parseHash(curHash()); // deep link, e.g. index.html#project-3
if (first && first.scene !== 'landing') {
  if (first.scene === 'viewer') openProject(first.p); else if (first.scene === 'cash') { go('cash'); startPrint(); } else go(first.scene);
}
window.__app = { go, openProject, returnToCasino, playAgain, deck, pit, RD, G, state: () => ({ scene, coins, visited: [...visited], torn: T.torn, printed: T.printed, spinning, busy, p: view.p, i: view.i, zoom: !inspect.hidden }), finishTear, planSpin };
})();
