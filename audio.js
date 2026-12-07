/* Synthesised casino sound design (WebAudio). No audio files, nothing plays before a user gesture. */
const Snd = (() => {
  let boost = 1; // >1 while a scene wants its own sounds forward (see focus())
  const AMB_LEVEL = 0.021; // casino-floor background level: kept very low on purpose
  let ctx = null, master = null, noiseBuf = null, on = true, loops = {}, voiceEl = null, voiceOk = true;
  const KEY = 'ab-portfolio-sound'; // the mute choice is remembered between visits
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}
  const rnd = (a, b) => a + Math.random() * (b - a);

  function init() {
    if (ctx) { if (ctx.state === 'suspended' && on) ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = on ? 0.9 : 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = (w * 0.6 + last * 6); }
    noiseBuf = b;
    // iOS unlock
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
    if (ctx.state === 'suspended') ctx.resume();
    if (on) api.ambience(true);
  }
  function setOn(v) {
    on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) {}
    if (voiceEl && !v) voiceEl.pause(); if (api._w && !v) api._w.pause();
    if (!ctx) return;
    api.ambience(v);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.03);
    if (v && ctx.state === 'suspended') ctx.resume();
  }
  const ok = () => ctx && on && ctx.state !== 'closed';
  function noise(loop) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = !!loop; return s; }

  function burst({ t = 0, dur = 0.02, f = 3000, q = 1, type = 'bandpass', gain = 0.3, f2 }) {
    if (!ok()) return;
    const T = ctx.currentTime + t, s = noise(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
    flt.type = type; flt.frequency.setValueAtTime(f, T); if (f2) flt.frequency.exponentialRampToValueAtTime(f2, T + dur); flt.Q.value = q;
    g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(gain * boost, T + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
    s.connect(flt); flt.connect(g); g.connect(master); s.start(T, Math.random() * 1.5, dur + 0.05);
  }
  function ping({ t = 0, f = 2000, dur = 0.06, gain = 0.15, type = 'sine', f2 }) {
    if (!ok()) return;
    const T = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + dur);
    g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(gain * boost, T + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
    o.connect(g); g.connect(master); o.start(T); o.stop(T + dur + 0.02);
  }

  const api = {
    init, setOn, get on() { return on; }, get ready() { return !!ctx; },
    ui() { burst({ f: 1800, dur: 0.03, gain: 0.12, q: 2 }); ping({ f: 900, dur: 0.05, gain: 0.05, type: 'triangle' }); },
    chipLift() { burst({ f: 2400, dur: 0.025, gain: 0.1, q: 3 }); },
    chipClack(v = 1) {
      // ceramic chip landing on felt + another chip
      burst({ f: 2600, dur: 0.03, gain: 0.28 * v, q: 4 });
      ping({ f: rnd(2300, 2700), f2: 1500, dur: 0.07, gain: 0.07 * v, type: 'triangle' });
      burst({ t: 0.045, f: 3400, dur: 0.02, gain: 0.16 * v, q: 5 });
      burst({ f: 220, dur: 0.06, gain: 0.25 * v, type: 'lowpass' });
    },
    cardFlip(p = 1) {
      burst({ f: 700, f2: 3600, dur: 0.28, gain: 0.22 * p, q: 0.8 });
      burst({ t: 0.26, f: 160, dur: 0.1, gain: 0.35 * p, type: 'lowpass' });
      burst({ t: 0.26, f: 3000, dur: 0.03, gain: 0.12 * p, q: 2 });
    },
    // continuous wheel whirr + ball rumble
    spinStart() {
      if (!ok() || loops.spin) return;
      const w = noise(true), wf = ctx.createBiquadFilter(), wg = ctx.createGain();
      wf.type = 'bandpass'; wf.frequency.value = 400; wf.Q.value = 1.2; wg.gain.value = 0;
      w.connect(wf); wf.connect(wg); wg.connect(master); w.start();
      const o = ctx.createOscillator(), og = ctx.createGain(), of = ctx.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 40; of.type = 'lowpass'; of.frequency.value = 300; og.gain.value = 0;
      o.connect(of); of.connect(og); og.connect(master); o.start();
      const b = noise(true), bf = ctx.createBiquadFilter(), bg = ctx.createGain();
      bf.type = 'bandpass'; bf.frequency.value = 2200; bf.Q.value = 0.9; bg.gain.value = 0;
      b.connect(bf); bf.connect(bg); bg.connect(master); b.start();
      loops.spin = { w, wf, wg, o, og, of, b, bf, bg };
    },
    // wheelW: 0..1 (wheel speed), ballV: 0..1 (ball speed), onTrack: ball rolling on rim
    spinUpdate(wheelW, ballV, onTrack) {
      const L = loops.spin; if (!L || !ctx) return; const T = ctx.currentTime;
      L.wg.gain.setTargetAtTime(0.16 * wheelW, T, 0.05); L.wf.frequency.setTargetAtTime(220 + 700 * wheelW, T, 0.05);
      L.og.gain.setTargetAtTime(0.05 * wheelW, T, 0.05); L.o.frequency.setTargetAtTime(38 + 70 * wheelW, T, 0.05);
      L.bg.gain.setTargetAtTime(onTrack ? 0.2 * Math.min(1, ballV * 1.2) : 0, T, 0.06);
      L.bf.frequency.setTargetAtTime(1200 + 2600 * ballV, T, 0.06);
    },
    spinStop() {
      const L = loops.spin; if (!L || !ctx) return; const T = ctx.currentTime;
      [L.wg, L.og, L.bg].forEach(g => g.gain.setTargetAtTime(0, T, 0.25));
      setTimeout(() => { try { L.w.stop(); L.o.stop(); L.b.stop(); } catch (e) {} }, 1600);
      loops.spin = null;
    },
    deflector(v = 1) { burst({ f: 3200, dur: 0.03, gain: 0.2 * v, q: 6 }); ping({ f: rnd(1700, 2100), dur: 0.05, gain: 0.05 * v, type: 'triangle' }); },
    pocketTick(v = 1) {
      burst({ f: rnd(2600, 3600), dur: 0.022, gain: 0.3 * v, q: 6 });
      ping({ f: rnd(1200, 1700), f2: 900, dur: 0.05, gain: 0.08 * v, type: 'square' });
    },
    ballLand() {
      burst({ f: 2800, dur: 0.04, gain: 0.35, q: 5 }); ping({ f: 1500, f2: 1000, dur: 0.12, gain: 0.1, type: 'triangle' });
      burst({ t: 0.05, f: 180, dur: 0.12, gain: 0.3, type: 'lowpass' });
    },
    win() { [0, 0.09, 0.18].forEach((t, i) => ping({ t, f: [660, 880, 1320][i], dur: 0.35, gain: 0.09, type: 'triangle' })); },
    printStep() { burst({ f: rnd(1800, 2600), dur: 0.035, gain: 0.16, q: 1.5 }); ping({ f: rnd(110, 130), dur: 0.04, gain: 0.06, type: 'square' }); },
    printStart() { burst({ f: 300, dur: 0.12, gain: 0.25, type: 'lowpass' }); ping({ f: 1800, dur: 0.12, gain: 0.04, type: 'sine' }); },
    rip(a = 1) { burst({ f: rnd(1500, 3000), dur: 0.05, gain: 0.22 * a, type: 'highpass', q: 0.7 }); },
    tearDone() { burst({ f: 2200, f2: 700, dur: 0.18, gain: 0.35, type: 'highpass' }); burst({ t: 0.1, f: 150, dur: 0.1, gain: 0.2, type: 'lowpass' }); },
    coinHit(v = 1) { burst({ f: rnd(2300, 3100), dur: 0.028, gain: 0.22 * v + 0.04, q: 5 }); ping({ f: rnd(2500, 3300), f2: 1700, dur: 0.06, gain: 0.05 * v + 0.012, type: 'triangle' }); },
    // card reader
    cardSlide(v = 1) { burst({ f: 900 + 2200 * v, dur: 0.05, gain: 0.05 + 0.1 * v, q: 0.9 }); },
    readerErr() { [0, 0.16].forEach(t => ping({ t, f: 196, dur: 0.12, gain: 0.12, type: 'square' })); },
    readerOk() { ping({ f: 880, dur: 0.1, gain: 0.1, type: 'square' }); ping({ t: 0.11, f: 1320, dur: 0.22, gain: 0.1, type: 'square' }); },
    // start screen: lamp switch + a chair pulled up; game over: the outcome
    lampOn() { burst({ f: 3200, dur: 0.02, gain: 0.3, q: 6 }); burst({ t: 0.02, f: 140, dur: 0.18, gain: 0.3, type: 'lowpass' }); ping({ t: 0.03, f: 120, f2: 60, dur: 0.5, gain: 0.06 }); },
    sitDown() { burst({ f: 240, f2: 90, dur: 0.4, gain: 0.35, type: 'lowpass' }); burst({ t: 0.32, f: 120, dur: 0.14, gain: 0.4, type: 'lowpass' }); [0.5, 0.58, 0.69].forEach(t => burst({ t, f: 2700, dur: 0.03, gain: 0.16, q: 5 })); },
    tick() { burst({ f: 2100, dur: 0.018, gain: 0.12, q: 4 }); },
    lose() { [0, 0.22, 0.44].forEach((t, i) => ping({ t, f: [392, 330, 247][i], dur: 0.4, gain: 0.08, type: 'triangle' })); burst({ t: 0.5, f: 110, dur: 0.3, gain: 0.3, type: 'lowpass' }); },
    jackpot() { [0, 0.08, 0.16, 0.24, 0.36].forEach((t, i) => ping({ t, f: [660, 880, 1100, 1320, 1760][i], dur: 0.4, gain: 0.08, type: 'triangle' })); [0.1, 0.2, 0.31, 0.45, 0.6, 0.8].forEach(t => api.coinHit && burst({ t, f: rnd(2400, 3200), dur: 0.03, gain: 0.14, q: 5 })); },
    // soft room tone under everything, so the table never sits in dead silence
    /* Casino floor, generated here rather than recorded: a soft wash of slot-machine chimes, with
       far-off slot chimes, chips, a riffled deck and a roulette ball every few seconds. All of it sits
       well under the interface sounds (AMB_LEVEL sets how far under). */
    ambience(v) {
      if (!ctx) return;
      if (!v) { if (loops.amb) { const L = loops.amb; loops.amb = null; clearTimeout(L.timer); L.g.gain.setTargetAtTime(0, ctx.currentTime, 0.2); setTimeout(() => L.nodes.forEach(n => { try { n.stop(); } catch (e) {} }), 900); } return; }
      if (loops.amb) return;
      const g = ctx.createGain(); g.gain.value = 0; g.connect(master); g.gain.setTargetAtTime(1, ctx.currentTime, 1.5);
      const nodes = [], band = (f, q, lvl, rate) => { // one band of murmur, breathing at its own slow rate
        const n = noise(true), bp = ctx.createBiquadFilter(), bg = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; bg.gain.value = lvl; lfo.frequency.value = rate; lg.gain.value = lvl * 0.55;
        lfo.connect(lg); lg.connect(bg.gain); n.connect(bp); bp.connect(bg); bg.connect(g); n.start(); lfo.start(); nodes.push(n, lfo);
      };
      // (the filtered-noise murmur was removed: its slow swell read as waves on a shore. `band` is kept in case a steadier bed is wanted later.)
      const far = (o) => { const save = master, sb = boost; master = g; boost = 1; try { o(); } finally { master = save; boost = sb; } }; // route one-off sounds through the ambience gain
      // now and then the room reacts: a few seconds of voices rising and falling. Built from short syllable-like
      // pulses in the vocal range (not a steady hiss), so it reads as people, not as surf
      const crowd = () => {
        const len = rnd(2.2, 3.8), peak = lvl * rnd(1.1, 1.7), n = Math.floor(len * rnd(9, 13));
        for (let i = 0; i < n; i++) { const t = rnd(0, len), env = Math.sin(Math.PI * t / len); burst({ t, f: rnd(320, 950), f2: rnd(320, 950), dur: rnd(0.09, 0.22), gain: peak * env * rnd(0.5, 1), q: rnd(2.5, 5) }); }
        if (Math.random() < 0.4) for (let i = 0; i < 5; i++) burst({ t: len * 0.45 + i * 0.07, f: rnd(1400, 2200), dur: 0.12, gain: peak * 0.5, q: 2 }); // a small cheer on top
      };
      const lvl = AMB_LEVEL * 1.6, pick = a => a[Math.floor(rnd(0, a.length))];
      // slot machines are tuned to one chord, so a floor full of them hums in C major: that wash is what makes it read as "casino"
      const C = [262, 330, 392, 523, 659, 784, 1047, 1175, 1319, 1568];
      const chime = () => { const n = Math.random() < 0.22 ? 3 + Math.floor(rnd(0, 4)) : 1, i0 = Math.floor(rnd(0, C.length - 3)); for (let i = 0; i < n; i++) ping({ t: i * 0.085, f: n > 1 ? C[Math.min(C.length - 1, i0 + i)] : pick(C), dur: rnd(0.22, 0.5), gain: lvl * rnd(0.22, 0.5), type: Math.random() < 0.7 ? 'sine' : 'triangle' }); };
      const small = [ // about one bright little sound a second: chips, buttons, a coin tray
        () => burst({ f: rnd(2300, 3300), dur: 0.022, gain: lvl * rnd(0.6, 1.3), q: 5 }),
        () => { burst({ f: rnd(2500, 3400), dur: 0.02, gain: lvl, q: 5 }); burst({ t: rnd(0.05, 0.1), f: rnd(2300, 3100), dur: 0.02, gain: lvl * 0.8, q: 5 }); },
        () => burst({ f: rnd(900, 1500), dur: 0.03, gain: lvl * 0.7, q: 2 })
      ];
      const big = [ // every few seconds something larger happens further off
        () => { for (let i = 0; i < 6 + Math.floor(rnd(0, 8)); i++) ping({ t: i * 0.07, f: C[3 + (i % 5)], dur: 0.16, gain: lvl * 0.5, type: 'sine' }); },     // a machine paying out
        () => { for (let i = 0; i < 4 + Math.floor(rnd(0, 6)); i++) burst({ t: i * rnd(0.04, 0.09), f: rnd(2300, 3300), dur: 0.025, gain: lvl * 1.3, q: 5 }); }, // a stack of chips
        () => { for (let i = 0; i < 14; i++) burst({ t: i * 0.028, f: rnd(1600, 2800), dur: 0.02, gain: lvl * 0.8, q: 1.5 }); },                                 // a deck riffled
        () => { for (let i = 0; i < 9; i++) burst({ t: i * (0.07 + i * 0.012), f: rnd(1900, 2600), dur: 0.02, gain: lvl, q: 4 }); },                              // a ball slowing in a wheel
        () => ping({ f: rnd(180, 240), f2: rnd(240, 320), dur: 0.5, gain: lvl * 0.4, type: 'triangle' })                                                           // a voice across the room
      ];
      const L = loops.amb = { g, nodes, timer: 0, timers: [] }, every = (lo, hi, fn) => { (function next() { L.timers.push(setTimeout(() => { if (loops.amb !== L) return; if (!document.hidden) far(fn); next(); }, rnd(lo, hi))); if (L.timers.length > 12) L.timers.splice(0, 6); })(); };
      every(180, 520, chime); every(500, 1400, () => pick(small)()); every(2400, 5200, () => pick(big)()); every(9000, 19000, crowd);
    },
    /* The dealer's call. Plays audio/place-your-bets.mp3; if that file is missing or blocked it falls
       back to the browser's speech voice, pitched low and slow. Only ever runs after a user gesture. */
    voice() {
      if (!on || !ctx) return;
      const speak = () => { try { const u = new SpeechSynthesisUtterance('Place your bets.'); u.pitch = 0.3; u.rate = 0.75; u.volume = 1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} };
      if (!voiceOk) return speak();
      if (!voiceEl) { voiceEl = new Audio('audio/place-your-bets.mp3'); voiceEl.preload = 'auto'; voiceEl.addEventListener('error', () => { voiceOk = false; }); }
      try { voiceEl.currentTime = 0; voiceEl.volume = 1; const pr = voiceEl.play(); pr && pr.catch(() => { if (!voiceOk) speak(); }); } catch (e) { speak(); }
    },
    // interface: hover tick, page wipe, menu, a hand of boards being squared up, zoom
    hover() { burst({ f: 3400, dur: 0.012, gain: 0.035, q: 3 }); },
    whoosh() { burst({ f: 300, f2: 2600, dur: 0.3, gain: 0.16, q: 0.7 }); burst({ t: 0.3, f: 2200, f2: 400, dur: 0.26, gain: 0.1, q: 0.7 }); },
    menu(open) { ping({ f: open ? 520 : 780, f2: open ? 780 : 520, dur: 0.09, gain: 0.07, type: 'triangle' }); burst({ f: 1500, dur: 0.03, gain: 0.08, q: 2 }); },
    shuffle() { for (let i = 0; i < 7; i++) burst({ t: i * 0.045, f: rnd(1800, 3200), dur: 0.03, gain: 0.1, q: 1.5 }); burst({ t: 0.36, f: 180, dur: 0.1, gain: 0.25, type: 'lowpass' }); },
    zoom(inn) { burst({ f: inn ? 500 : 1800, f2: inn ? 1800 : 500, dur: 0.14, gain: 0.1, q: 1.2 }); },
    pop() { ping({ f: rnd(500, 640), f2: 900, dur: 0.07, gain: 0.07, type: 'sine' }); },
    // start screen: the recorded greeting (audio/welcome.mp3). Called from the Welcome button's click.
    welcome() { // spoken once per visit, on the first press of Welcome; never again after that
      if (!on || api._said) return; api._said = true;
      if (!api._w) { api._w = new Audio('audio/welcome.mp3'); api._w.preload = 'auto'; }
      try { api._w.currentTime = 0; const pr = api._w.play(); pr && pr.catch(() => {}); } catch (e) {}
    },
    // ticket cutter: the motor runs the blade across, then the heavy clunk of the cut
    ratchet() { burst({ f: 1500, dur: 0.02, gain: 0.14, q: 6 }); ping({ f: 170, dur: 0.03, gain: 0.05, type: 'square' }); },
    cutter() { burst({ f: 700, f2: 2600, dur: 0.16, gain: 0.16, q: 3 }); ping({ t: 0.15, f: 150, f2: 55, dur: 0.22, gain: 0.3, type: 'square' }); burst({ t: 0.15, f: 170, dur: 0.16, gain: 0.55, type: 'lowpass' }); burst({ t: 0.17, f: 3200, dur: 0.035, gain: 0.3, q: 4 }); burst({ t: 0.42, f: 900, f2: 300, dur: 0.2, gain: 0.08, q: 1 }); },
    /* focus(true): pull the background right down and push this scene's own sounds forward
       (used for the game-over slip); focus(false) puts both back. */
    focus(v) { boost = v ? 1.7 : 1; if (ctx && loops.amb) loops.amb.g.gain.setTargetAtTime(v ? 0.2 : 1, ctx.currentTime, 0.35); },
    stopAll() { api.spinStop(); if (voiceEl) voiceEl.pause(); if (api._w && on === false) api._w.pause(); }
  };
  return api;
})();
