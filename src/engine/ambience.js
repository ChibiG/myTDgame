// Background sounds of each map: wind, birds, crickets, a humming hall and the dead in the distance. All synthesised.
(function (DH) {
  // wind and hum run all the time; calls are single sounds with their shortest and longest pause in seconds
  const SCENES = {
    city: { wind: 0.5, windHz: 300, calls: [["crow", 12, 30], ["metal", 14, 34], ["shot", 30, 80], ["groan", 9, 22]] },
    meadow: { wind: 0.32, windHz: 420, calls: [["bird", 3, 9], ["leaves", 7, 16], ["crow", 18, 45], ["groan", 12, 28]] },
    autumn: { wind: 0.42, windHz: 380, calls: [["leaves", 4, 10], ["crow", 8, 20], ["bird", 9, 22], ["groan", 12, 28]] },
    night: { wind: 0.26, windHz: 260, calls: [["cricket", 0.7, 1.9], ["crackle", 0.4, 1.6], ["owl", 14, 34], ["groan", 9, 24]] },
    hall: { wind: 0.12, windHz: 180, hum: 0.5, calls: [["drip", 2, 7], ["metal", 11, 26], ["groan", 7, 18]] },
    yard: { wind: 0.48, windHz: 330, calls: [["metal", 7, 18], ["crow", 10, 24], ["shot", 30, 80], ["groan", 8, 20]] },
  };

  let audio = null; // { ctx, noise, out, wet } as handed over by the audio engine
  let bed = null;
  let sceneId = null;
  let nextCall = [];

  function rand(min, max) { return min + Math.random() * (max - min); }

  /** Output of one single sound: volume curve, place left or right, and how much it echoes. */
  function voice(t, length, gain, attack, echo) {
    const c = audio.ctx;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0005, t + length);
    return { gain: g, end: connect(g, echo) };
  }

  function connect(node, echo) {
    const c = audio.ctx;
    const pan = c.createStereoPanner();
    pan.pan.value = rand(-0.8, 0.8);
    node.connect(pan);
    pan.connect(audio.out);
    const wet = c.createGain();
    wet.gain.value = echo;
    pan.connect(wet);
    wet.connect(audio.wet);
    return pan;
  }

  function filter(type, freq, q) {
    const f = audio.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q || 1;
    return f;
  }

  function tone(type, from, to, t, length) {
    const o = audio.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    o.start(t);
    o.stop(t + length + 0.05);
    return o;
  }

  function hiss(t, length) {
    const s = audio.ctx.createBufferSource();
    s.buffer = audio.noise;
    s.loop = true;
    s.start(t, Math.random() * audio.noise.duration);
    s.stop(t + length + 0.05);
    return s;
  }

  const CALLS = {
    bird: function (t) {
      const base = rand(2700, 4300);
      const count = Math.floor(rand(3, 8));
      const up = Math.random() < 0.5 ? 1.25 : 0.8;
      for (let i = 0; i < count; i++) {
        const at = t + i * rand(0.11, 0.17);
        tone("sine", base * rand(0.94, 1.06), base * up, at, 0.08).connect(voice(at, 0.09, 0.05, 0.015, 0.5).gain);
      }
    },
    cricket: function (t) {
      const freq = rand(3900, 4600);
      for (let i = 0; i < 4; i++) {
        const at = t + i * 0.045;
        tone("sine", freq, freq * 0.99, at, 0.035).connect(voice(at, 0.035, 0.028, 0.008, 0.1).gain);
      }
    },
    owl: function (t) {
      [[0, 0.28], [0.5, 0.16], [0.74, 0.55]].forEach(function (hoot) {
        tone("sine", 395, 365, t + hoot[0], hoot[1]).connect(voice(t + hoot[0], hoot[1], 0.1, 0.05, 1.4).gain);
      });
    },
    crow: function (t) {
      const count = Math.floor(rand(2, 5));
      const pitch = rand(0.9, 1.15);
      for (let i = 0; i < count; i++) {
        const at = t + i * 0.42;
        const f = filter("bandpass", 1250 * pitch, 2.2);
        tone("sawtooth", 560 * pitch, 420 * pitch, at, 0.26).connect(f);
        hiss(at, 0.26).connect(f);
        f.connect(voice(at, 0.27, 0.085, 0.03, 0.9).gain);
      }
    },
    leaves: function (t) {
      const length = rand(1.2, 2.6);
      const f = filter("bandpass", rand(2600, 4200), 0.7);
      hiss(t, length).connect(f);
      f.connect(voice(t, length, 0.045, length * 0.4, 0).gain);
    },
    crackle: function (t) {
      const count = Math.floor(rand(1, 6));
      for (let i = 0; i < count; i++) {
        const at = t + Math.random() * 0.5;
        const f = filter("bandpass", rand(1400, 3800), 2);
        hiss(at, 0.02).connect(f);
        f.connect(voice(at, 0.02, rand(0.05, 0.16), 0.002, 0.1).gain);
      }
    },
    drip: function (t) {
      tone("sine", 780, 1650, t, 0.05).connect(voice(t, 0.07, 0.09, 0.004, 1.8).gain);
    },
    metal: function (t) {
      const length = rand(0.9, 1.7);
      const f = filter("bandpass", rand(700, 1300), 9);
      tone("sawtooth", rand(150, 210), rand(220, 300), t, length).connect(f);
      f.connect(voice(t, length, 0.12, length * 0.45, 1.3).gain);
    },
    shot: function (t) {
      const f = filter("lowpass", 420, 0.8);
      hiss(t, 0.5).connect(f);
      f.connect(voice(t, 0.45, 0.22, 0.004, 2).gain);
    },
    /** A moan in the distance: a rough low voice through two mouth resonances. */
    groan: function (t, loud) {
      const length = rand(1.3, 2.4);
      const pitch = rand(62, 96);
      const v = voice(t, length, loud ? 0.75 : 0.26, length * 0.3, 1.1);
      const throat = audio.ctx.createGain();
      throat.gain.value = 1;
      tone("sawtooth", pitch, pitch * rand(0.72, 1.2), t, length).connect(throat);
      tone("sawtooth", pitch * 1.03, pitch * rand(0.7, 0.9), t, length).connect(throat);
      hiss(t, length).connect(filterInto(filter("lowpass", 700, 0.7), throat, 0.35));
      [[rand(380, 520), 4], [rand(850, 1150), 6]].forEach(function (mouth) {
        const f = filter("bandpass", mouth[0], mouth[1]);
        f.frequency.linearRampToValueAtTime(mouth[0] * rand(0.7, 1.1), t + length);
        throat.connect(f);
        f.connect(v.gain);
      });
    },
  };

  function filterInto(f, target, amount) {
    const g = audio.ctx.createGain();
    g.gain.value = amount;
    f.connect(g);
    g.connect(target);
    return f;
  }

  /** Wind with slow gusts and the hum of a hall. They run on and only change their volume from map to map. */
  function startBed() {
    const c = audio.ctx;
    const windFilter = filter("bandpass", 320, 1.1);
    const wind = c.createGain();
    wind.gain.value = 0;
    const gust = c.createGain();
    gust.gain.value = 0.6;
    const src = c.createBufferSource();
    src.buffer = audio.noise;
    src.loop = true;
    src.connect(windFilter);
    windFilter.connect(gust);
    gust.connect(wind);
    wind.connect(audio.out);
    src.start();
    [[0.07, 0.28], [0.19, 0.16]].forEach(function (wave) {
      const lfo = c.createOscillator();
      lfo.frequency.value = wave[0];
      const depth = c.createGain();
      depth.gain.value = wave[1];
      lfo.connect(depth);
      depth.connect(gust.gain);
      const sway = c.createGain();
      sway.gain.value = wave[1] * 260;
      lfo.connect(sway);
      sway.connect(windFilter.frequency);
      lfo.start();
    });

    const hum = c.createGain();
    hum.gain.value = 0;
    hum.connect(audio.out);
    [[100, 0.1], [200, 0.035], [301, 0.012]].forEach(function (part) {
      const o = c.createOscillator();
      o.frequency.value = part[0];
      const g = c.createGain();
      g.gain.value = part[1];
      o.connect(g);
      g.connect(hum);
      o.start();
    });
    bed = { windFilter: windFilter, wind: wind, hum: hum };
  }

  function enterScene(id) {
    sceneId = id;
    const scene = SCENES[id];
    const now = audio.ctx.currentTime;
    bed.wind.gain.setTargetAtTime(scene.wind, now, 1.2);
    bed.windFilter.frequency.setTargetAtTime(scene.windHz, now, 1.2);
    bed.hum.gain.setTargetAtTime(scene.hum || 0, now, 1.2);
    nextCall = scene.calls.map(function (call) { return now + rand(call[1] * 0.3, call[2] * 0.6); });
  }

  function update(state, graph) {
    audio = graph;
    if (!bed) startBed();
    if (sceneId !== state.level.ambience) enterScene(state.level.ambience);
    const now = audio.ctx.currentTime;
    const crowd = state.screen === "playing" ? Math.min(1, state.enemies.length / 14) : 0;
    SCENES[sceneId].calls.forEach(function (call, i) {
      if (now < nextCall[i]) return;
      CALLS[call[0]](now + 0.02);
      // The more of them walk on the map, the more often they moan
      nextCall[i] = now + rand(call[1], call[2]) * (call[0] === "groan" ? 1 - crowd * 0.65 : 1);
    });
  }

  DH.ENGINE.Ambience = {
    SCENES: SCENES,
    update: update,
    /** One moan close by, for example when the noise attracts them. */
    groan: function (graph) { audio = graph; CALLS.groan(audio.ctx.currentTime, true); },
  };
})(window.Deadhold);
