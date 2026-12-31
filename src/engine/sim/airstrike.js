// Napalm strike: a jet crosses the map and drops a row of bombs that go off one after the other
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  const FIRST_BOMB = 0.5; // seconds between the order and the first explosion
  const BOMB_GAP = 0.075;
  const BOMBS = 5;
  const FLIGHT_SECONDS = 1.25; // then the jet is gone

  function castGlobalNapalm(state, x, y) {
    if (!P.isSkillUnlocked(state, "napalm")) return false;
    if (state.skillCooldowns.napalm > 0) return false;
    const cfg = DH.DATA.GLOBAL_SKILLS.napalm;
    state.skillCooldowns.napalm = Math.max(18, (cfg.cooldown - (state.mods.napalmCooldownReduction || 0)) * state.mods.napalmCooldownMult);
    const bombs = [];
    for (let i = 0; i < BOMBS; i++) {
      const t = i / (BOMBS - 1) - 0.5; // -0.5 .. 0.5 along the flight path
      bombs.push({ x: x + t * cfg.radius * 1.5, y: y + (i % 2 ? 1 : -1) * cfg.radius * 0.2, at: FIRST_BOMB + i * BOMB_GAP, done: false });
    }
    state.airstrikes.push({ x: x, y: y, time: 0, bombs: bombs, hit: [] });
    DH.ENGINE.Audio.play("jet");
    return true;
  }

  /** Burns everybody whom this bomb reaches first; the last one takes who is left in the target area. */
  function burnEnemies(state, strike, bomb, isLast) {
    const cfg = DH.DATA.GLOBAL_SKILLS.napalm;
    const dmg = Math.round(cfg.impactDamage * state.mods.napalmDamageMult);
    state.enemies.slice().forEach(function (e) {
      if (!e.alive || strike.hit.indexOf(e.id) !== -1) return;
      if (U.dist(strike.x, strike.y, e.x, e.y) > cfg.radius + e.def.radius) return;
      if (!isLast && e.x > bomb.x + cfg.radius * 0.2) return;
      strike.hit.push(e.id);
      P.damageEnemy(state, e, dmg, "chem", 1.0, { source: "napalm", blast: { x: bomb.x, y: bomb.y, force: 315 } });
      if (e.alive) {
        P.applyBurn(e, cfg.burnDps, cfg.burnDuration, { source: "napalm" });
        P.applyBlastKnockback(state, e, bomb.x, bomb.y, 275);
      }
    });
  }

  function explode(state, strike, bomb, index) {
    const cfg = DH.DATA.GLOBAL_SKILLS.napalm;
    bomb.done = true;
    burnEnemies(state, strike, bomb, index === BOMBS - 1);
    state.fireballs.push({ x: bomb.x, y: bomb.y, size: cfg.radius * U.rand(0.42, 0.54), seed: U.rand(0, 100), life: 1.5, maxLife: 1.5 });
    P.addDecal(state, bomb.x, bomb.y, "scorch", cfg.radius * 0.36);
    P.addParticles(state, bomb.x, bomb.y - 6, 18, "#ff9a3c", 60, 235, 0.9, 2.2, 0.95);
    P.addParticles(state, bomb.x, bomb.y - 6, 10, "#ffe9a0", 40, 200, 0.8, 1.8, 0.7);
    state.screenShake = Math.max(state.screenShake, 9 + index);
    if (index > 0) return;
    P.addShockwave(state, strike.x, strike.y, cfg.radius * 1.2, "#ffb066"); // one for the whole row
    state.zones.push({
      id: "zn_" + U.nextId(), type: "napalm", x: strike.x, y: strike.y,
      radius: cfg.radius * 0.9, dps: cfg.burnDps, slow: 0.18,
      life: cfg.burnDuration, maxLife: cfg.burnDuration, source: "napalm",
    });
    P.addNoise(state, cfg.noise, strike.x, strike.y);
    P.addFloatingText(state, strike.x, strike.y - 66, "NAPALM! +" + cfg.noise + " LÄRM", "#ff8d4d", 15);
    DH.ENGINE.Audio.play("napalm");
  }

  function updateAirstrikes(state, step) {
    for (let i = state.airstrikes.length - 1; i >= 0; i--) {
      const strike = state.airstrikes[i];
      strike.time += step;
      strike.bombs.forEach(function (b, n) { if (!b.done && strike.time >= b.at) explode(state, strike, b, n); });
      if (strike.time >= FLIGHT_SECONDS) state.airstrikes.splice(i, 1);
    }
    for (let i = state.fireballs.length - 1; i >= 0; i--) {
      state.fireballs[i].life -= step;
      if (state.fireballs[i].life <= 0) state.fireballs.splice(i, 1);
    }
  }

  Object.assign(P, {
    castGlobalNapalm: castGlobalNapalm,
    updateAirstrikes: updateAirstrikes,
  });
})(window.Deadhold);
