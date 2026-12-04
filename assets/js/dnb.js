/* Generative Drum & Bass engine, 174 BPM. Pure WebAudio, no samples.
   Emits beat events (kick / snare / hat / bar / drop) for the visuals. */
(function () {
  const BPM = 174, STEP = 60 / BPM / 4; // 16th note
  //            0 1 2 3 4 5 6 7 8 9 A B C D E F
  const KICK  = [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0, 1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0];
  const SNARE = [0,0,0,0,1,0,0,.25,0,0,0,0,1,0,0,.3, 0,0,0,0,1,0,0,.25,0,.2,0,0,1,0,.3,.5];
  const HAT   = [.5,0,1,0,.5,0,1,.3,.5,0,1,0,.5,0,2,0, .5,0,1,0,.5,0,1,.3,.5,0,1,0,.5,.3,2,0];
  const BASS  = [43.65, 43.65, 51.91, 38.89]; // F1 F1 Ab1 Eb1, one per bar
  const INTRO_BARS = 4;

  const listeners = [];
  const emit = (type, data) => listeners.forEach(fn => fn(type, data));

  let ctx, master, drums, drumFilter, bassBus, analyser, noiseBuf, shaper;
  let audioOn = false, running = false, step = 0, nextTime = 0, timer = null, bar = 0;
  let silentT0 = 0, silentTimer = null, silentStep = 0;
  let reese = null, dropped = false;

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = .003; comp.release.value = .12;
    master = ctx.createGain(); master.gain.value = 0;
    analyser = ctx.createAnalyser(); analyser.fftSize = 256;
    master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);

    drumFilter = ctx.createBiquadFilter(); drumFilter.type = 'highpass'; drumFilter.frequency.value = 20;
    drums = ctx.createGain(); drums.gain.value = .9;
    drums.connect(drumFilter); drumFilter.connect(master);

    bassBus = ctx.createGain(); bassBus.gain.value = 0; bassBus.connect(master);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 3.2); }
    shaper.curve = curve;

    // Reese: detuned saws -> LFO lowpass -> distortion. Plus clean sub.
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 7;
    const lfo = ctx.createOscillator(); lfo.frequency.value = BPM / 60 / 4; // one sweep per bar
    const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 320; lfo.connect(lfoAmt); lfoAmt.connect(lp.frequency); lfo.start();
    const saws = [0.994, 1.006, 2.003].map(m => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = BASS[0] * m; o._m = m; return o; });
    const sawG = ctx.createGain(); sawG.gain.value = .16;
    saws.forEach(o => { o.connect(sawG); o.start(); });
    sawG.connect(lp); lp.connect(shaper);
    const reeseG = ctx.createGain(); reeseG.gain.value = .5; shaper.connect(reeseG); reeseG.connect(bassBus);
    const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = BASS[0];
    const subG = ctx.createGain(); subG.gain.value = .55; sub.connect(subG); subG.connect(bassBus); sub.start();
    reese = { saws, sub, env: bassBus };
  }

  function noise(t, dur, type, freq, q, vol, dest) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || drums); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  }
  function kick(t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + .09);
    g.gain.setValueAtTime(1.1, t); g.gain.exponentialRampToValueAtTime(.001, t + .32);
    o.connect(g); g.connect(drums); o.start(t); o.stop(t + .34);
    noise(t, .012, 'highpass', 3000, .5, .5);
  }
  function snare(t, v) {
    noise(t, .17 * (v < 1 ? .6 : 1), 'bandpass', 1900, .7, .9 * v);
    noise(t, .08, 'highpass', 5000, .5, .35 * v);
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(170, t + .06);
    g.gain.setValueAtTime(.55 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .1);
    o.connect(g); g.connect(drums); o.start(t); o.stop(t + .12);
  }
  function hat(t, v) { noise(t, v > 1 ? .14 : .03, 'highpass', 8500, .8, v > 1 ? .22 : .16 * v); }
  function riser(t, dur) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(9000, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.4, t + dur);
    g.gain.setValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + .05);
  }
  function impact(t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.2);
    g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.4);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.5);
    noise(t, .9, 'lowpass', 2500, .3, .6, master);
  }

  function at(t, type, data) {
    const ms = Math.max(0, (t - ctx.currentTime) * 1000);
    setTimeout(() => emit(type, data), ms);
  }

  function scheduleStep(i, t) {
    const s = i % 32, inBar = i % 16;
    const barNo = Math.floor(i / 16);
    const intro = barNo < INTRO_BARS;
    if (inBar === 0) {
      bar = barNo;
      at(t, 'bar', { bar: barNo, intro });
      if (barNo === 0) {
        // filtered intro: drums thin, rising
        drumFilter.frequency.setValueAtTime(1800, t);
        drumFilter.frequency.exponentialRampToValueAtTime(600, t + STEP * 16 * (INTRO_BARS - 1));
        riser(t + STEP * 16 * (INTRO_BARS - 2), STEP * 16 * 2);
      }
      if (barNo === INTRO_BARS) {
        drumFilter.frequency.setValueAtTime(20, t);
        bassBus.gain.setValueAtTime(.9, t);
        impact(t);
        at(t, 'drop');
      }
      if (!intro) {
        const f = BASS[(barNo - INTRO_BARS) % 4];
        reese.saws.forEach(o => o.frequency.setTargetAtTime(f * o._m, t, .03));
        reese.sub.frequency.setTargetAtTime(f, t, .03);
      }
    }
    // last half bar of intro: silence for tension
    if (intro && barNo === INTRO_BARS - 1 && inBar >= 8) return;
    if (KICK[s] && (!intro || barNo >= 2)) { kick(t); at(t, 'kick'); }
    if (SNARE[s]) { snare(t, SNARE[s]); if (SNARE[s] >= 1) at(t, 'snare'); }
    if (HAT[s]) hat(t, HAT[s]);
    if (!intro && inBar % 2 === 0) { // pump the bass with the groove
      bassBus.gain.setValueAtTime(KICK[s] ? .35 : .9, t);
      bassBus.gain.setTargetAtTime(.9, t + .02, .06);
    }
  }

  function tick() {
    while (nextTime < ctx.currentTime + .12) {
      scheduleStep(step, nextTime);
      nextTime += STEP * (step % 2 ? .94 : 1.06); // a little swing
      step++;
    }
  }

  // visual-only clock when sound is off
  function silentTick() {
    const now = performance.now() / 1000;
    while (silentT0 + silentStep * STEP <= now) {
      const s = silentStep % 32;
      if (s % 16 === 0) emit('bar', { bar: Math.floor(silentStep / 16), silent: true });
      if (KICK[s]) emit('kick', { silent: true });
      if (SNARE[s] >= 1) emit('snare', { silent: true });
      silentStep++;
    }
  }
  function startSilent() {
    if (silentTimer) return;
    silentT0 = performance.now() / 1000; silentStep = 0;
    silentTimer = setInterval(silentTick, 15);
  }
  function stopSilent() { clearInterval(silentTimer); silentTimer = null; }

  /* Optional real track: drop an mp3 at assets/audio/track.mp3 and it replaces the generative loop.
     Beats for the visuals are detected live from the audio (low band = kick, mid band = snare). */
  const TRACK = 'assets/audio/track.mp3';
  let hasTrack = false, trackEl = null, trackSrc = null, beatRAF = null;
  fetch(TRACK, { method: 'HEAD' }).then(r => { hasTrack = r.ok && /audio|mpeg|octet/.test(r.headers.get('content-type') || 'audio'); }).catch(() => {});
  const DROPS = [28.0, 94.95]; // seconds where the track drops (visual "drop" hit)
  let det = null, dropIdx = 0, lastT = 0, prev = null;
  const bands = { k: { avg: 0, last: 0 }, s: { avg: 0, last: 0 } };
  let beatCount = 0;
  function detect() {
    beatRAF = requestAnimationFrame(detect);
    if (!audioOn || !det || !trackEl) return;
    const t = trackEl.currentTime;
    if (t < lastT) dropIdx = 0; lastT = t;               // looped
    if (dropIdx < DROPS.length && t >= DROPS[dropIdx]) { emit('drop', {}); dropIdx++; }
    const a = new Uint8Array(det.frequencyBinCount); det.getByteFrequencyData(a);
    if (!prev) prev = new Uint8Array(a.length);
    const now = performance.now();
    // spectral flux: only rises count, so a sustained bass line does not mask the kick
    const flux = (lo, hi) => { let v = 0; for (let i = lo; i < hi; i++) { const d = a[i] - prev[i]; if (d > 0) v += d; } return v / (hi - lo); };
    const fk = flux(1, 5), fs = flux(30, 120);
    prev.set(a);
    const hit = (b, v, k, min, gap, type) => {
      const fire = v > b.avg * k + min && now - b.last > gap;
      b.avg = b.avg * .92 + v * .08;
      if (fire) { b.last = now; emit(type, {}); }
      return fire;
    };
    if (hit(bands.k, fk, window.JB_KR || 1.6, window.JB_KM || 9, 160, 'kick') && ++beatCount % 8 === 0) emit('bar', { bar: beatCount / 8 });
    hit(bands.s, fs, window.JB_SR || 1.6, window.JB_SM || 5, 180, 'snare');
  }
  async function playTrack() {
    if (!trackEl) {
      trackEl = new Audio(TRACK); trackEl.loop = true; trackEl.crossOrigin = 'anonymous'; trackEl.preload = 'auto';
      trackSrc = ctx.createMediaElementSource(trackEl);
      det = ctx.createAnalyser(); det.fftSize = 1024; det.smoothingTimeConstant = .15;
      const g = ctx.createGain(); g.gain.value = 1; trackSrc.connect(g); g.connect(analyser); trackSrc.connect(det);
    }
    await trackEl.play();
    if (!beatRAF) detect();
  }

  const DnB = {
    bpm: BPM,
    on(fn) { listeners.push(fn); },
    get playing() { return audioOn; },
    async play() {
      stopSilent();
      if (!ctx) build();
      if (ctx.state === 'suspended') await ctx.resume();
      if (hasTrack) { audioOn = true; emit('sound', true); try { await playTrack(); } catch (e) { hasTrack = false; } if (hasTrack) return; }
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(.8, ctx.currentTime, .05);
      if (!running) { running = true; step = dropped ? INTRO_BARS * 16 : 0; dropped = true; nextTime = ctx.currentTime + .06; timer = setInterval(tick, 25); }
      audioOn = true; emit('sound', true);
    },
    pause() {
      if (trackEl && !trackEl.paused) trackEl.pause();
      if (ctx && !hasTrack) {
        master.gain.setTargetAtTime(0, ctx.currentTime, .05);
        setTimeout(() => { if (!audioOn && ctx) { clearInterval(timer); running = false; ctx.suspend(); } }, 300);
      }
      audioOn = false; emit('sound', false);
      startSilent();
    },
    silent: startSilent,
    levels(out) {
      if (!analyser || !audioOn) return null;
      const a = new Uint8Array(analyser.frequencyBinCount); analyser.getByteFrequencyData(a);
      return a;
    }
  };
  window.DnB = DnB;
})();
