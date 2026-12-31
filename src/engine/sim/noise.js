// Noise meter, Decoy Mast absorption and bonus hordes
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  // How much faster the dead walk once the camp is loud, and how fast it gets quiet again
  const STAGES = [
    { from: 80, speed: 1.15, text: "🔊 SEHR LAUT! Alle Gegner laufen 15 % schneller. Bei 100 % kommt eine Zusatz-Herde!" },
    { from: 50, speed: 1.08, text: "🔊 Der Lärm lockt sie an: Alle Gegner laufen 8 % schneller." },
  ];
  const DECAY_PER_SECOND = 5;

  // Searching is loud. Every further search within the window is louder than the one before, and the noise lingers.
  const LOOT = { supplies: 30, hideout: 20, trap: 45, window: 40, extraPerSearch: 0.6, linger: 6 };

  function noiseStage(noise) {
    return STAGES.find(function (s) { return noise >= s.from; }) || null;
  }

  function noiseSpeedMult(state) {
    const stage = noiseStage(state.noise);
    return stage ? stage.speed : 1;
  }

  function updateNoise(state, step) {
    if (state.noiseGraceTimer > 0) state.noiseGraceTimer = Math.max(0, state.noiseGraceTimer - step);
    const stage = noiseStage(state.noise);
    // Each stage is explained once per battle, after that the meter is enough
    if (stage && stage.from > state.noiseWarned) {
      state.noiseWarned = stage.from;
      DH.ENGINE.Audio.play("groan");
      if (DH.UI.showAlert) DH.UI.showAlert(stage.text, "horde", 4);
    }
    if (state.lootTimer > 0) {
      state.lootTimer = Math.max(0, state.lootTimer - step);
      if (state.lootTimer === 0) state.lootStreak = 0;
    }
    if (state.noiseLinger > 0) { state.noiseLinger = Math.max(0, state.noiseLinger - step); return; }
    state.noise = Math.max(0, state.noise - DECAY_PER_SECOND * step);
  }

  /**
   * Adds raw noise. Difficulty scaling and Decoy Mast absorption are applied here and only here.
   * Tuned so Noise builds gradually and bonus hordes trigger sparingly!
   */
  function addNoise(state, amount, x, y) {
    if (amount <= 0) return;
    let effNoise = amount * ((state.diffCfg && state.diffCfg.noiseMult) || 1.0);

    if (x !== undefined && y !== undefined) effNoise *= 1 - getDecoyAbsorption(state, x, y);

    state.noise = U.clamp(state.noise + effNoise, 0, 100);
    if (effNoise >= 3.0 && x !== undefined) {
      state.noiseRipples.push({
        x: x, y: y, radius: 10, maxRadius: 34 + effNoise * 4.2,
        life: 0.45, maxLife: 0.45,
        color: effNoise >= 6.5 ? "rgba(255, 92, 62, 0.62)" : "rgba(246, 196, 83, 0.46)",
      });
    }
    if (state.noise >= 100 && state.noiseGraceTimer <= 0 && state.waveIndex > 0) {
      triggerNoiseHorde(state);
    }
  }

  /** How loud the next search would be. */
  function lootNoise(state, spot) {
    return Math.round((LOOT[spot.type] || LOOT.supplies) * (1 + state.lootStreak * LOOT.extraPerSearch));
  }

  /** Noise of one search. Returns the text for the map and whether the player searched too soon again. */
  function addLootNoise(state, spot) {
    const hasty = state.lootStreak > 0;
    const amount = lootNoise(state, spot);
    state.lootStreak += 1;
    state.lootTimer = LOOT.window;
    state.noiseLinger = LOOT.linger;
    addNoise(state, amount, spot.x, spot.y);
    P.addFloatingText(state, spot.x, spot.y - 46, (hasty ? "ZU HASTIG! " : "") + "+" + amount + " LÄRM", hasty ? "#ff6a4d" : "#ffb27a", hasty ? 15 : 13);
    return hasty;
  }

  function triggerNoiseHorde(state) {
    state.hordesTriggered += 1;
    state.stats.hordesSurvived += 1;
    state.noise = 12;
    state.noiseGraceTimer = 38; // Sparser bonus hordes!
    state.frenzyTimer = 5.0;
    state.hordeFlash = 1.0;
    state.screenShake = Math.max(state.screenShake, 8);
    DH.ENGINE.Audio.play("horde");

    const w = Math.max(1, state.waveIndex);
    const rawHordePath = state.level.hordePathIndex != null ? state.level.hordePathIndex : 1;
    const pIdx = P.isPathOpen(state, rawHordePath) ? rawHordePath : 0;
    const walkers = 4 + Math.floor(w * 0.6);
    const runners = 2 + Math.floor(w * 0.4);
    for (let i = 0; i < walkers; i++) {
      state.spawnQueue.push({ type: "walker", path: pIdx, delay: i * 0.65, isHordeBonus: true });
    }
    for (let j = 0; j < runners; j++) {
      state.spawnQueue.push({ type: "runner", path: pIdx, delay: 1.5 + j * 0.75, isHordeBonus: true });
    }

    // From the middle of a mission on, armoured walkers join in: loud defences need an answer to them
    const armored = w >= 5 ? Math.floor(w / 3) : 0;
    for (let k = 0; k < armored; k++) {
      state.spawnQueue.push({ type: "swat", path: pIdx, delay: 3 + k * 1.6, isHordeBonus: true });
    }

    if (state.hero.alive) {
      P.heroSay(state, U.pick(state.hero.cfg.quotes.horde));
    }
    if (DH.UI.showAlert) {
      DH.UI.showAlert("🔊 HERDEN-ALARM! Lärm lockt eine Zusatz-Herde an (+25% Schrott)!", "horde", 4.0);
    }
  }

  /** Share of noise (0..0.72) swallowed by the best Decoy Mast in reach of a position. */
  function getDecoyAbsorption(state, x, y) {
    let best = 0;
    for (let i = 0; i < state.towers.length; i++) {
      const t = state.towers[i];
      const def = DH.DATA.TOWERS[t.defId];
      if (def && def.noiseAbsorption && U.dist(t.x, t.y, x, y) <= def.range * state.mods.chemRadiusMult) {
        best = Math.max(best, def.noiseAbsorption + state.mods.decoyAbsorptionBonus);
      }
    }
    return U.clamp(best, 0, 0.72);
  }

  Object.assign(P, {
    addNoise: addNoise,
    addLootNoise: addLootNoise,
    lootNoise: lootNoise,
    updateNoise: updateNoise,
    noiseSpeedMult: noiseSpeedMult,
    getDecoyAbsorption: getDecoyAbsorption,
  });
})(window.Deadhold);
