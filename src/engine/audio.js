// Cinematic Mastering 44.1kHz Stereo PCM Weapon SFX & Dark-Folk Apocalypse Ambient Engine (100% Offline!)
(function (DH) {
  let ctx = null;
  let noiseBuffer = null;
  let masterGain = null;
  // One bus per slider. Each has its own way into the echo, so a slider at 0 is really silent
  const buses = {};
  const BUS_GAIN = { sfx: 1.05, music: 0.17, ambient: 0.8 };
  const MASTER_GAIN = 0.94;
  let bakedBanks = {};

  let muted = false;
  const volumes = { master: 10, sfx: 10, music: 10, ambient: 10 }; // steps of 10 %
  let lastPlayTimes = {};

  // Atmospheric Walking-Dead-style Ambient Engine
  let musicRunning = false;
  let musicTimer = null;
  let droneGain = null;
  let musicStep = 0;
  let currentTension = 0;

  // Brooding D-minor / Phrygian survival acoustic progression (Hz)
  const MOTIF_CALM = [146.83, 220.0, 174.61, 164.81, 0, 130.81, 196.0, 174.61, 164.81, 146.83, 0, 233.08, 220.0, 174.61, 146.83, 0];
  const MOTIF_BASS = [73.42, 73.42, 65.41, 65.41, 58.27, 58.27, 55.0, 73.42];
  const MOTIF_TENSE = [146.83, 155.56, 220.0, 146.83, 174.61, 164.81, 130.81, 146.83];

  function createOutdoorReverb(c) {
    // Rich 1.55s stereo dark canyon/highway outdoor impulse response
    const len = Math.floor(c.sampleRate * 1.55);
    const imp = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = imp.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.8);
        const raw = (Math.random() * 2 - 1) * env;
        lp = lp * 0.80 + raw * 0.20;
        d[i] = lp * (i < 520 ? 0.28 : 1.0);
      }
    }
    const conv = c.createConvolver();
    conv.buffer = imp;
    return conv;
  }

  /**
   * High-Impact Physical-Acoustic PCM Gunshot Synthesizer:
   * Combines a critically-damped low-end chest thump (real blast pressure wave — NOT a laser sweep!)
   * + Friedlander supersonic N-wave crack + dense propellant snap + mic capsule saturation
   * + discrete stereo outdoor echoes so every shot feels HEAVY, PUNCHY & COHESIVE!
   */
  function bakeGunshot(c, cfg) {
    const sr = c.sampleRate;
    const len = Math.floor(sr * cfg.duration);
    const buf = c.createBuffer(2, len, sr);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);

    const dry = new Float32Array(len);
    const nWaveSec = cfg.nWaveMs / 1000;
    let lpBody = 0;
    let lpSub = 0;
    let lpSub2 = 0;
    let hpPrev = 0;
    let hpOut = 0;

    for (let i = 0; i < len; i++) {
      const t = i / sr;

      // 1. Asymmetric Friedlander N-Wave supersonic muzzle shock
      let shock = 0;
      if (t < nWaveSec * 4.0) {
        const u = t / nWaveSec;
        shock = (1 - u) * Math.exp(-u * 1.45) * cfg.shockGain;
      }

      // 2. Critically-damped sub-bass chest pressure punch (single 18-38ms air slam, NO tonal beep!)
      const punchFreq = cfg.punchHz || 95;
      const punch = Math.sin(Math.PI * 2 * punchFreq * t) * Math.exp(-t / (cfg.punchDecay || 0.022)) * (cfg.punchGain || 1.15);

      // 3. Broadband propellant crack & low-mid gunfire roar
      const white = Math.random() * 2 - 1;
      hpOut = 0.74 * (hpOut + white - hpPrev);
      hpPrev = white;
      const crack = hpOut * Math.exp(-t / cfg.crackDecay) * cfg.crackGain;

      lpBody += cfg.bodyCutoff * (white - lpBody);
      const body = lpBody * Math.exp(-t / cfg.bodyDecay) * cfg.bodyGain;

      // Cascaded 2-pole sub noise rumble for thick gunpowder weight
      lpSub += cfg.subCutoff * (white - lpSub);
      lpSub2 += cfg.subCutoff * (lpSub - lpSub2);
      const sub = lpSub2 * Math.exp(-t / cfg.subDecay) * cfg.subGain;

      // Crisp mechanical action click (hammer / bolt / slide)
      let mech = 0;
      if (cfg.mechGain && t >= cfg.mechDelay && t < cfg.mechDelay + 0.011) {
        const mt = t - cfg.mechDelay;
        mech = hpOut * Math.exp(-mt / 0.0028) * cfg.mechGain;
      }

      // Warm analog mic-capsule saturation glues transient + punch together!
      const raw = shock + punch + crack + body + sub + mech;
      dry[i] = Math.tanh(raw * cfg.micDrive) * cfg.outGain;
    }

    const taps = cfg.taps || [
      { ms: 36, gL: 0.28, gR: 0.22, lp: 0.19 },
      { ms: 78, gL: 0.17, gR: 0.21, lp: 0.13 },
      { ms: 138, gL: 0.12, gR: 0.10, lp: 0.085 },
      { ms: 215, gL: 0.08, gR: 0.09, lp: 0.06 },
      { ms: 310, gL: 0.05, gR: 0.06, lp: 0.045 },
    ];

    for (let i = 0; i < len; i++) {
      L[i] = dry[i];
      R[i] = dry[i];
    }

    for (let ti = 0; ti < taps.length; ti++) {
      const tap = taps[ti];
      const delaySamples = Math.floor((tap.ms / 1000) * sr);
      let fL = 0, fR = 0;
      for (let i = delaySamples; i < len; i++) {
        const s = dry[i - delaySamples];
        fL += tap.lp * (s - fL);
        fR += tap.lp * (s - fR);
        L[i] += fL * tap.gL;
        R[i] += fR * tap.gR;
      }
    }

    const fadeSamples = Math.min(len, Math.floor(sr * 0.05));
    for (let i = 0; i < len; i++) {
      const fade = i > len - fadeSamples ? (len - i) / fadeSamples : 1;
      L[i] = Math.tanh(L[i] * 1.15) * fade;
      R[i] = Math.tanh(R[i] * 1.15) * fade;
    }
    return buf;
  }

  /**
   * Seismic Heavy Explosion Synthesizer (Chest-shaking 45-75Hz shockwave + roaring fireball + shrapnel!)
   */
  function bakeExplosion(c, heavy) {
    const sr = c.sampleRate;
    const dur = heavy ? 1.55 : 0.98;
    const len = Math.floor(sr * dur);
    const buf = c.createBuffer(2, len, sr);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);

    let sub1 = 0, sub2 = 0, mid = 0, rumble = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const wL = Math.random() * 2 - 1;
      const wR = Math.random() * 2 - 1;
      const w = (wL + wR) * 0.5;

      // Instant seismic pressure slam (55Hz -> 28Hz critically damped boom!)
      const freq = heavy ? 54 - Math.min(26, t * 55) : 68 - Math.min(34, t * 85);
      const boom = Math.sin(Math.PI * 2 * Math.max(24, freq) * t) * Math.exp(-t / (heavy ? 0.24 : 0.14)) * (heavy ? 1.65 : 1.25);

      const shock = t < 0.022 ? (1 - t / 0.022) * Math.exp(-t / 0.005) * (heavy ? 2.1 : 1.55) : 0;

      sub1 += 0.015 * (w - sub1);
      sub2 += 0.015 * (sub1 - sub2);
      const subEnv = Math.exp(-t / (heavy ? 0.38 : 0.24));

      mid += 0.06 * (w - mid);
      const midEnv = Math.exp(-t / (heavy ? 0.30 : 0.18));

      rumble += 0.16 * (wL - rumble);
      const crackleGate = t > 0.04 && t < (heavy ? 0.95 : 0.52) && Math.random() < 0.04 ? 0.42 : 0;
      const debris = (wR * crackleGate + rumble * 0.32) * Math.exp(-t / (heavy ? 0.46 : 0.26));

      const core = boom + shock + sub2 * (heavy ? 16.0 : 12.5) * subEnv + mid * (heavy ? 4.8 : 3.6) * midEnv;
      L[i] = Math.tanh((core + debris + wL * 0.18 * Math.exp(-t / 0.10)) * 1.15);
      R[i] = Math.tanh((core + debris * 0.92 + wR * 0.18 * Math.exp(-t / 0.10)) * 1.15);
    }
    const fadeN = Math.floor(sr * 0.09);
    for (let i = len - fadeN; i < len; i++) {
      const f = (len - i) / fadeN;
      L[i] *= f; R[i] *= f;
    }
    return buf;
  }

  /**
   * Visceral Heavy Melee Impact Synthesizer (Blade cut / Lucille wood crack + weighty body thud!)
   */
  function bakeMelee(c, isBat) {
    const sr = c.sampleRate;
    const len = Math.floor(sr * (isBat ? 0.24 : 0.18));
    const buf = c.createBuffer(2, len, sr);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);
    let lp = 0, hpPrev = 0, hp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const w = Math.random() * 2 - 1;
      lp += (isBat ? 0.09 : 0.14) * (w - lp);
      hp = 0.72 * (hp + w - hpPrev);
      hpPrev = w;
      const thud = Math.sin(Math.PI * 2 * (isBat ? 115 : 88) * t) * Math.exp(-t / (isBat ? 0.032 : 0.024)) * (isBat ? 1.25 : 0.85);
      const crack = isBat
        ? (hp * Math.exp(-t / 0.012) * 1.5 + lp * Math.exp(-t / 0.045) * 3.2)
        : (hp * Math.exp(-t / 0.026) * 1.15 + lp * Math.exp(-t / 0.035) * 2.1);
      const s = Math.tanh((thud + crack) * 1.45) * 0.78;
      L[i] = s; R[i] = s * 0.96;
    }
    return buf;
  }

  function initBakedBanks(c) {
    if (bakedBanks.rifle) return;
    bakedBanks.rifle = [0, 1, 2].map(function () {
      return bakeGunshot(c, {
        duration: 0.48, nWaveMs: 1.35, shockGain: 1.8,
        punchHz: 108, punchDecay: 0.022, punchGain: 1.35,
        crackDecay: 0.011, crackGain: 1.5,
        bodyCutoff: 0.105, bodyDecay: 0.028, bodyGain: 3.1,
        subCutoff: 0.026, subDecay: 0.050, subGain: 6.5,
        mechDelay: 0.011, mechGain: 0.55,
        micDrive: 2.35, outGain: 0.72,
      });
    });

    bakedBanks.revolver = [0, 1, 2].map(function () {
      return bakeGunshot(c, {
        duration: 0.62, nWaveMs: 2.1, shockGain: 2.2,
        punchHz: 86, punchDecay: 0.034, punchGain: 1.85,
        crackDecay: 0.015, crackGain: 1.65,
        bodyCutoff: 0.082, bodyDecay: 0.042, bodyGain: 4.2,
        subCutoff: 0.020, subDecay: 0.072, subGain: 9.5,
        mechDelay: 0.002, mechGain: 0.65,
        micDrive: 2.7, outGain: 0.84,
        taps: [
          { ms: 44, gL: 0.32, gR: 0.25, lp: 0.20 },
          { ms: 102, gL: 0.20, gR: 0.24, lp: 0.13 },
          { ms: 180, gL: 0.14, gR: 0.12, lp: 0.085 },
          { ms: 285, gL: 0.08, gR: 0.09, lp: 0.055 },
        ],
      });
    });

    bakedBanks.sniper = [0, 1].map(function () {
      return bakeGunshot(c, {
        duration: 0.92, nWaveMs: 2.8, shockGain: 2.8,
        punchHz: 70, punchDecay: 0.048, punchGain: 2.35,
        crackDecay: 0.020, crackGain: 1.9,
        bodyCutoff: 0.072, bodyDecay: 0.062, bodyGain: 5.0,
        subCutoff: 0.016, subDecay: 0.11, subGain: 13.0,
        mechDelay: 0.016, mechGain: 0.5,
        micDrive: 3.0, outGain: 0.92,
        taps: [
          { ms: 58, gL: 0.36, gR: 0.30, lp: 0.19 },
          { ms: 135, gL: 0.26, gR: 0.29, lp: 0.13 },
          { ms: 245, gL: 0.18, gR: 0.16, lp: 0.08 },
          { ms: 380, gL: 0.11, gR: 0.12, lp: 0.055 },
          { ms: 540, gL: 0.07, gR: 0.06, lp: 0.04 },
        ],
      });
    });

    bakedBanks.minigun = [0, 1, 2].map(function () {
      return bakeGunshot(c, {
        duration: 0.16, nWaveMs: 1.0, shockGain: 1.55,
        punchHz: 122, punchDecay: 0.015, punchGain: 1.15,
        crackDecay: 0.007, crackGain: 1.3,
        bodyCutoff: 0.135, bodyDecay: 0.018, bodyGain: 2.7,
        subCutoff: 0.032, subDecay: 0.026, subGain: 5.0,
        mechDelay: 0.004, mechGain: 0.72,
        micDrive: 2.2, outGain: 0.56,
        taps: [{ ms: 28, gL: 0.16, gR: 0.13, lp: 0.17 }],
      });
    });

    bakedBanks.explosion = [bakeExplosion(c, false), bakeExplosion(c, false)];
    bakedBanks.napalm = [bakeExplosion(c, true)];
    bakedBanks.slash = [bakeMelee(c, false), bakeMelee(c, false)];
    bakedBanks.baseball = [bakeMelee(c, true), bakeMelee(c, true)];
  }

  function playBank(bankName, gainVal, rateSpread, delay) {
    const c = ensureContext();
    if (!c || muted) return;
    initBakedBanks(c);
    const list = bakedBanks[bankName];
    if (!list || !list.length) return;
    const buf = list[Math.floor(Math.random() * list.length)];
    const src = c.createBufferSource();
    src.buffer = buf;
    const spread = rateSpread || 0.07;
    src.playbackRate.value = 1 - spread * 0.5 + Math.random() * spread;

    const g = c.createGain();
    g.gain.value = gainVal || 0.78;
    src.connect(g);
    g.connect(buses.sfx.out);
    src.start(c.currentTime + (delay || 0));
  }

  function ensureContext() {
    if (typeof window === "undefined") return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();

      // Mastering EQ: Warm cinematic low-end weight (+5.5 dB @ 125Hz) + crisp air (+2 dB @ 3.2kHz)
      const lowShelf = ctx.createBiquadFilter();
      lowShelf.type = "lowshelf";
      lowShelf.frequency.value = 125;
      lowShelf.gain.value = 5.5;

      const highShelf = ctx.createBiquadFilter();
      highShelf.type = "highshelf";
      highShelf.frequency.value = 3200;
      highShelf.gain.value = 2.0;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 14;
      comp.ratio.value = 5.5;
      comp.attack.value = 0.002;
      comp.release.value = 0.14;

      masterGain = ctx.createGain();
      masterGain.gain.value = masterLevel();

      lowShelf.connect(highShelf);
      highShelf.connect(comp);
      comp.connect(masterGain);
      masterGain.connect(ctx.destination);

      const reverb = createOutdoorReverb(ctx);
      const revFilter = ctx.createBiquadFilter();
      revFilter.type = "lowpass";
      revFilter.frequency.value = 1750;
      reverb.connect(revFilter);
      revFilter.connect(lowShelf);

      Object.keys(BUS_GAIN).forEach(function (id) {
        const out = ctx.createGain();
        out.gain.value = BUS_GAIN[id] * loudness(id);
        out.connect(id === "sfx" ? lowShelf : comp); // only the effects get the extra bass
        const wet = ctx.createGain();
        wet.gain.value = 0.36 * loudness(id);
        wet.connect(reverb);
        buses[id] = { out: out, wet: wet };
      });

      const sr = ctx.sampleRate;
      const buf = ctx.createBuffer(1, sr * 2.0, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      noiseBuffer = buf;

      initBakedBanks(ctx);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  /** The ear hears 50 % as half as loud only if the signal drops further than that. */
  function loudness(id) { return Math.pow(volumes[id] / 10, 1.7); }
  function masterLevel() { return muted ? 0 : MASTER_GAIN * loudness("master"); }

  function applyVolumes() {
    if (!ctx) return;
    masterGain.gain.setTargetAtTime(masterLevel(), ctx.currentTime, 0.03);
    Object.keys(BUS_GAIN).forEach(function (id) {
      buses[id].out.gain.setTargetAtTime(BUS_GAIN[id] * loudness(id), ctx.currentTime, 0.03);
      buses[id].wet.gain.setTargetAtTime(0.36 * loudness(id), ctx.currentTime, 0.03);
    });
  }

  function throttled(key, minGapMs) {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (lastPlayTimes[key] && now - lastPlayTimes[key] < minGapMs) return true;
    lastPlayTimes[key] = now;
    return false;
  }

  function routeOut(node, wet, busId) {
    const bus = buses[busId || "sfx"];
    node.connect(bus.out);
    if (wet) {
      const w = ctx.createGain();
      w.gain.value = wet;
      node.connect(w);
      w.connect(bus.wet);
    }
  }

  function playNoise(duration, filterType, freqStart, freqEnd, gainPeak, delay, opts) {
    const c = ensureContext();
    if (!c || !noiseBuffer || muted) return;
    const o = opts || {};
    const t = c.currentTime + (delay || 0);
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const maxOffset = Math.max(0.05, noiseBuffer.duration - duration - 0.05);
    const offset = Math.random() * maxOffset;

    const filter = c.createBiquadFilter();
    filter.type = filterType || "bandpass";
    filter.Q.value = o.q || 1.0;
    filter.frequency.setValueAtTime(freqStart, t);
    if (freqEnd && freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), t + duration);
    }

    const g = c.createGain();
    const atk = o.attack || 0.002;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainPeak, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0008, t + duration);

    src.connect(filter);
    filter.connect(g);
    routeOut(g, o.wet || 0, o.bus);
    src.start(t, offset, duration + 0.03);
  }

  function playBody(type, freqStart, freqEnd, duration, gainPeak, delay, opts) {
    const c = ensureContext();
    if (!c || muted) return;
    const o = opts || {};
    const t = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freqStart, t);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(18, freqEnd), t + duration);
    }

    const g = c.createGain();
    const atk = o.attack || 0.004;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainPeak, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0008, t + duration);

    let last = osc;
    if (o.filterFreq) {
      const flt = c.createBiquadFilter();
      flt.type = o.filterType || "lowpass";
      flt.frequency.setValueAtTime(o.filterFreq, t);
      if (o.filterEnd) flt.frequency.exponentialRampToValueAtTime(Math.max(40, o.filterEnd), t + duration);
      last.connect(flt);
      last = flt;
    }
    last.connect(g);
    routeOut(g, o.wet || 0, o.bus);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  // ===== WARM ATMOSPHERIC POST-APOCALYPSE SOUNDTRACK (Dark-Folk Guitar + Deep Bass) =====
  function startMusic() {
    const c = ensureContext();
    if (!c || musicRunning) return;
    musicRunning = true;

    const padFilter = c.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 240;

    droneGain = c.createGain();
    droneGain.gain.value = 0.14;
    padFilter.connect(droneGain);
    droneGain.connect(buses.music.out);

    [
      { freq: 73.42, type: "sine", gain: 0.36 },
      { freq: 110.0, type: "triangle", gain: 0.15 },
      { freq: 146.83, type: "sine", gain: 0.09 },
    ].forEach(function (v) {
      const osc = c.createOscillator();
      osc.type = v.type;
      osc.frequency.value = v.freq;
      const g = c.createGain();
      g.gain.value = v.gain;
      osc.connect(g);
      g.connect(padFilter);
      osc.start();
    });

    function scheduleNextNote() {
      if (!musicRunning) return;
      const gapMs = currentTension > 0.55 ? 1180 : 2050 + Math.random() * 650;
      musicTimer = setTimeout(function () {
        if (!muted && volumes.music > 0 && ctx && ctx.state === "running") {
          playAmbientPluck();
          if (musicStep % 2 === 0) {
            const bassF = MOTIF_BASS[Math.floor(musicStep / 2) % MOTIF_BASS.length];
            playBody("sine", bassF, bassF * 0.995, 2.4, 0.22, 0, { attack: 0.18, bus: "music", wet: 0.25 });
          }
          if (currentTension > 0.55) {
            playBody("sine", 62, 32, 0.26, 0.24, 0, { bus: "music", wet: 0.2 });
          }
        }
        scheduleNextNote();
      }, gapMs);
    }
    scheduleNextNote();
  }

  function playAmbientPluck() {
    const c = ctx;
    if (!c) return;
    const seq = currentTension > 0.55 ? MOTIF_TENSE : MOTIF_CALM;
    const freq = seq[musicStep % seq.length];
    musicStep++;
    if (!freq) return;

    const t = c.currentTime;
    const flt = c.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(1400, t);
    flt.frequency.exponentialRampToValueAtTime(220, t + 1.8);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 2.4);

    const o1 = c.createOscillator();
    o1.type = "triangle";
    o1.frequency.setValueAtTime(freq, t);
    const o2 = c.createOscillator();
    o2.type = "sine";
    o2.frequency.setValueAtTime(freq * 2, t);
    const o2g = c.createGain();
    o2g.gain.value = 0.24;

    o1.connect(flt);
    o2.connect(o2g);
    o2g.connect(flt);
    flt.connect(g);
    routeOut(g, 0.56, "music");
    o1.start(t); o1.stop(t + 2.45);
    o2.start(t); o2.stop(t + 2.45);
  }

  function updateAmbient(state) {
    if (!musicRunning || !state || !ctx) return;
    const hasBoss = state.enemies && state.enemies.some(function (e) { return e.alive && e.def.isBoss; });
    const hasBreach = state.laneBarriers && state.laneBarriers.some(function (b) { return b.status === "breaching"; });
    const targetTension = state.screen !== "playing"
      ? 0.05
      : hasBoss || hasBreach || state.frenzyTimer > 0
        ? 0.92
        : Math.min(0.78, (state.noise || 0) / 105);
    currentTension += (targetTension - currentTension) * 0.04;
    if (droneGain) {
      droneGain.gain.setTargetAtTime(0.11 + currentTension * 0.09, ctx.currentTime, 0.45);
    }
    if (ctx.state === "running") DH.ENGINE.Ambience.update(state, graph());
  }

  function graph() { return { ctx: ctx, noise: noiseBuffer, out: buses.ambient.out, wet: buses.ambient.wet }; }

  DH.ENGINE.Audio = {
    unlock: function () {
      const c = ensureContext();
      if (c && !musicRunning) startMusic();
    },
    isMuted: function () { return muted; },
    getVolumes: function () { return Object.assign({}, volumes); },
    setVolume: function (id, step) { volumes[id] = step; applyVolumes(); },
    /** Applies stored settings, also before the audio context exists. */
    applySettings: function (save) {
      muted = save.muted;
      Object.assign(volumes, save.volume);
      applyVolumes();
    },
    toggleMute: function () { muted = !muted; applyVolumes(); return muted; },
    /** A hidden tab is silent. */
    setHidden: function (hidden) {
      if (!ctx) return;
      (hidden ? ctx.suspend() : ctx.resume()).catch(function () {});
    },
    updateAmbient: updateAmbient,
    play: function (name) {
      if (muted) return;
      const c = ensureContext();
      if (!c) return;
      if (!musicRunning && c.state === "running") startMusic();

      switch (name) {
        case "rifle":
          if (throttled("rifle", 60)) return;
          playBank("rifle", 0.78, 0.08);
          break;

        case "revolver":
          if (throttled("revolver", 85)) return;
          playBank("revolver", 0.88, 0.07);
          break;

        case "sniper":
          if (throttled("sniper", 125)) return;
          playBank("sniper", 0.96, 0.05);
          break;

        case "headshot":
          playBank("revolver", 0.96, 0.04);
          playBank("slash", 0.60, 0.1, 0.025);
          break;

        case "minigun":
          if (throttled("minigun", 46)) return;
          playBank("minigun", 0.62, 0.12);
          break;

        case "crossbow":
          if (throttled("crossbow", 65)) return;
          playNoise(0.016, "bandpass", 2600, 1300, 0.16, 0, { q: 1.5 });
          playBody("sine", 115, 58, 0.045, 0.24, 0); // heavy wooden bowstring stop thud
          playNoise(0.075, "bandpass", 2400, 920, 0.14, 0.01, { q: 2.6, wet: 0.18 });
          break;

        case "mortar":
          if (throttled("mortar", 120)) return;
          playBody("sine", 130, 42, 0.18, 0.42, 0, { wet: 0.45 });
          playNoise(0.15, "lowpass", 440, 110, 0.40, 0, { wet: 0.42 });
          break;

        case "explosion":
          if (throttled("explosion", 90)) return;
          playBank("explosion", 0.94, 0.08);
          break;

        case "jet": // comes closer, passes overhead and is gone
          playNoise(0.6, "bandpass", 420, 2600, 0.2, 0, { q: 0.9, wet: 0.25 });
          playNoise(0.9, "bandpass", 2200, 260, 0.22, 0.45, { q: 0.8, wet: 0.35 });
          playBody("sawtooth", 190, 70, 0.9, 0.05, 0.3, { filterFreq: 900, wet: 0.3 });
          break;

        case "napalm":
          playNoise(0.12, "bandpass", 1500, 440, 0.18, 0, { q: 3.0 });
          playBank("napalm", 1.0, 0.05, 0.07);
          break;

        case "molotov":
          if (throttled("molotov", 95)) return;
          playNoise(0.028, "highpass", 4800, 2800, 0.20, 0);
          playNoise(0.042, "bandpass", 6000, 3200, 0.16, 0.02, { q: 3.2 });
          playNoise(0.32, "bandpass", 680, 170, 0.30, 0.032, { q: 0.9, wet: 0.35 });
          break;

        case "acid":
          if (throttled("acid", 95)) return;
          playNoise(0.28, "bandpass", 2400, 4200, 0.17, 0, { q: 1.8, wet: 0.2 });
          break;

        case "tesla":
          if (throttled("tesla", 85)) return;
          playNoise(0.13, "highpass", 3100, 1300, 0.28, 0, { wet: 0.32 });
          playBody("sawtooth", 110, 58, 0.14, 0.18, 0, { filterFreq: 700, wet: 0.28 });
          break;

        case "decoy":
          if (throttled("decoy", 280)) return;
          playNoise(0.16, "bandpass", 1700, 1150, 0.09, 0, { q: 3.2, wet: 0.35 });
          break;

        case "baseball":
          if (throttled("baseball", 85)) return;
          playBank("baseball", 0.88, 0.09);
          break;

        case "slash":
          if (throttled("slash", 70)) return;
          playBank("slash", 0.72, 0.12);
          break;

        case "cleave":
          playBank("slash", 0.92, 0.08);
          playNoise(0.12, "bandpass", 3000, 650, 0.22, 0, { q: 1.5, wet: 0.25 });
          break;

        case "draw_blade":
          if (throttled("draw_blade", 220)) return;
          playNoise(0.10, "bandpass", 3800, 5600, 0.15, 0, { q: 4.5, wet: 0.22 });
          break;

        case "truck":
          playBody("sawtooth", 62, 44, 0.45, 0.26, 0, { filterFreq: 195, filterEnd: 120, wet: 0.22 });
          playNoise(0.32, "bandpass", 1400, 580, 0.18, 0.18, { q: 1.5, wet: 0.28 });
          break;

        case "motorbike":
          for (let i = 0; i < 9; i++) playBody("sawtooth", 92 - i * 4, 58 - i * 2, 0.085, 0.2, i * 0.085, { filterFreq: 520, filterEnd: 180, wet: 0.18 });
          playNoise(0.22, "bandpass", 2100, 1200, 0.12, 0.62, { q: 3, wet: 0.2 }); // tyres
          break;

        case "hooves":
          for (let i = 0; i < 4; i++) {
            [0, 0.06, 0.12].forEach(function (d) {
              playBody("sine", 150, 62, 0.05, 0.24, i * 0.21 + d);
              playNoise(0.03, "bandpass", 950, 420, 0.16, i * 0.21 + d, { q: 1.6 });
            });
          }
          break;

        case "helicopter":
          for (let i = 0; i < 16; i++) {
            const loud = 1 - Math.abs(i - 6) / 13;
            playNoise(0.075, "lowpass", 420, 120, 0.34 * loud, i * 0.098, { wet: 0.2 });
          }
          break;

        case "barrier_hit":
          if (throttled("barrier_hit", 320)) return;
          playBank("baseball", 0.72, 0.12);
          playNoise(0.08, "bandpass", 1800, 700, 0.18, 0.015, { q: 1.6 });
          break;

        case "barrier_break":
          playBank("explosion", 0.85, 0.06);
          playNoise(0.32, "bandpass", 1900, 480, 0.24, 0.05, { q: 1.4, wet: 0.45 });
          break;

        case "breach_alarm":
          playBody("triangle", 146.8, 138.6, 0.68, 0.24, 0, { attack: 0.08, filterFreq: 480, wet: 0.7 });
          playBody("sine", 73.4, 71.0, 0.76, 0.30, 0.04, { attack: 0.08, wet: 0.7 });
          break;

        case "groan":
          DH.ENGINE.Ambience.groan({ ctx: c, noise: noiseBuffer, out: buses.sfx.out, wet: buses.sfx.wet });
          break;

        case "horde":
          playBody("sawtooth", 73.4, 65.4, 0.95, 0.28, 0, { attack: 0.12, filterFreq: 290, filterEnd: 150, wet: 0.85 });
          playNoise(0.7, "bandpass", 390, 170, 0.18, 0.10, { q: 2.2, wet: 0.65 });
          break;

        case "wave":
          playBody("triangle", 98.0, 110.0, 0.45, 0.20, 0, { attack: 0.06, filterFreq: 420, wet: 0.68 });
          playBody("sine", 73.4, 73.4, 0.55, 0.26, 0, { attack: 0.05, wet: 0.68 });
          playBody("triangle", 146.8, 146.8, 0.50, 0.16, 0.12, { attack: 0.05, filterFreq: 620, wet: 0.72 });
          break;

        case "build":
          playBody("sine", 110, 52, 0.06, 0.26, 0);
          playNoise(0.04, "bandpass", 1150, 420, 0.24, 0, { q: 1.5 });
          playBody("sine", 130, 62, 0.06, 0.24, 0.09);
          playNoise(0.045, "bandpass", 1450, 520, 0.22, 0.09, { q: 1.6 });
          break;

        case "upgrade":
          playBody("sine", 95, 48, 0.09, 0.30, 0);
          playNoise(0.04, "bandpass", 2200, 1100, 0.20, 0, { q: 2.4 });
          playBody("triangle", 293.7, 440, 0.14, 0.18, 0.05, { filterFreq: 950, wet: 0.35 });
          playBody("triangle", 440, 587.3, 0.20, 0.16, 0.12, { filterFreq: 1200, wet: 0.42 });
          break;

        case "scavenge_tick":
          if (throttled("scav_tick", 290)) return;
          playNoise(0.042, "bandpass", 2300, 1100, 0.11, 0, { q: 2.2 });
          break;

        case "car_alarm":
          playBody("square", 620, 620, 0.16, 0.07, 0, { filterFreq: 1500, wet: 0.4 });
          playBody("square", 466, 466, 0.16, 0.07, 0.2, { filterFreq: 1300, wet: 0.4 });
          break;

        case "clatter":
          playNoise(0.06, "bandpass", 2600, 1200, 0.22, 0, { q: 3 });
          playNoise(0.07, "bandpass", 1700, 700, 0.2, 0.11, { q: 3 });
          break;

        case "scavenge":
          playNoise(0.05, "bandpass", 1900, 850, 0.18, 0);
          playBody("triangle", 293.7, 293.7, 0.16, 0.16, 0.03, { wet: 0.38 });
          playBody("triangle", 440.0, 440.0, 0.22, 0.17, 0.11, { wet: 0.48 });
          break;

        case "sell":
          playNoise(0.055, "highpass", 2600, 1400, 0.14, 0);
          break;

        case "ultimate":
          playBody("sine", 73.4, 73.4, 0.50, 0.30, 0, { wet: 0.65 });
          playBody("triangle", 146.8, 220.0, 0.36, 0.22, 0, { attack: 0.03, filterFreq: 850, wet: 0.65 });
          playBody("triangle", 293.7, 440.0, 0.45, 0.18, 0.07, { attack: 0.04, filterFreq: 1150, wet: 0.7 });
          break;

        case "levelup":
          playBody("sine", 146.8, 146.8, 0.32, 0.24, 0, { wet: 0.45 });
          playBody("triangle", 293.7, 293.7, 0.20, 0.18, 0, { wet: 0.48 });
          playBody("triangle", 440.0, 440.0, 0.24, 0.18, 0.09, { wet: 0.52 });
          playBody("triangle", 587.3, 587.3, 0.36, 0.20, 0.18, { wet: 0.6 });
          break;

        case "leak":
          playNoise(0.20, "lowpass", 420, 110, 0.34, 0, { wet: 0.45 });
          playBody("sine", 105, 36, 0.32, 0.34, 0, { wet: 0.5 });
          break;

        case "hero_ko":
          playBank("baseball", 0.65, 0.1);
          playBody("triangle", 155, 58, 0.38, 0.24, 0.04, { filterFreq: 480, wet: 0.55 });
          break;

        case "click":
          playNoise(0.016, "bandpass", 2400, 1300, 0.11, 0, { q: 2.0 });
          break;

        case "victory":
          [146.8, 220.0, 293.7, 369.99, 440.0].forEach(function (f, idx) {
            playBody("triangle", f, f * 1.005, 0.60, 0.16, idx * 0.11, { filterFreq: 1350, wet: 0.7 });
          });
          break;

        case "defeat":
          [146.8, 130.8, 116.5, 73.4].forEach(function (f, idx) {
            playBody("triangle", f, f * 0.95, 0.60, 0.20, idx * 0.18, { filterFreq: 420, wet: 0.75 });
          });
          break;
      }
    },
  };
})(window.Deadhold);
