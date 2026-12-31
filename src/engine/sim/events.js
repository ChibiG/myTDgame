// Map specials: everything that happens on one map only (field "special" in the level data)
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  /** Changing values of the specials. Plain data, because it is stored with a running battle. */
  function createEventState(level) {
    const sp = level.special || {};
    return {
      tankUsed: false,
      countdown: null, // seconds left, null = not started
      detonated: false,
      sirens: (sp.sirens || []).map(function () { return false; }), // true = howling
      sirenProgress: (sp.sirens || []).map(function () { return 0; }),
      snipers: (sp.snipers || []).map(function (s, i) { return { cooldown: 3 + i * 1.7, suppressed: false }; }),
      opened: [], // paths of special.openings that are already open
    };
  }

  function alert(text, kind, time) {
    if (DH.UI.showAlert) DH.UI.showAlert(text, kind || "horde", time || 4.5);
  }

  /** Bosses and minibosses cannot be killed or stopped by a single lucky hit. */
  function isTough(def) { return !!(def.isBoss || def.isMiniBoss); }

  /** Paths that open in a certain wave without anybody breaking through first (eastern road, arena). */
  function isSpecialPathOpen(state, pathIndex) {
    const list = (state.level.special && state.level.special.openings) || [];
    return !list.some(function (o) { return o.path === pathIndex && state.events.opened.indexOf(pathIndex) === -1; });
  }

  function onWaveStart(state) {
    const sp = state.level.special;
    if (!sp) return;
    (sp.openings || []).forEach(function (o) {
      if (state.waveIndex < o.wave || state.events.opened.indexOf(o.path) !== -1) return;
      state.events.opened.push(o.path);
      const pt = U.samplePath(state.paths[o.path], 0, 0);
      if (pt.x > 0 && pt.x < U.WIDTH && pt.y > 0 && pt.y < U.HEIGHT) {
        P.addShockwave(state, pt.x, pt.y, 80, "#ff8b3d");
        P.addParticles(state, pt.x, pt.y - 10, 24, "#a87e48", 45, 165, 3, 7, 0.8);
        state.screenShake = Math.max(state.screenShake, 7);
        DH.ENGINE.Audio.play("barrier_break");
      } else {
        DH.ENGINE.Audio.play("breach_alarm"); // they walk in from outside, nothing breaks
      }
      alert(o.alert);
    });
    if (sp.sirens && sp.sirenWaves.indexOf(state.waveIndex) !== -1) {
      sp.sirens.forEach(function (s, i) { state.events.sirens[i] = true; state.events.sirenProgress[i] = 0; });
      DH.ENGINE.Audio.play("breach_alarm");
      alert("📢 SIRENEN! Sie treiben den Lärm hoch. Schick deinen Helden hin, um sie abzuschalten!", "horde", 5.5);
    }
    if (sp.countdown && state.waveIndex === state.totalWaves) {
      state.events.countdown = sp.countdown.seconds;
      DH.ENGINE.Audio.play("breach_alarm");
      alert("☢️ SELBSTZERSTÖRUNG in " + sp.countdown.seconds + "s! Besiege vorher alle Gegner!", "horde", 6);
    }
    if (sp.herd && state.waveIndex === sp.herd.wave) {
      alert("🧟 EINE HERDE! Bleibt der Lärm unter " + sp.herd.quietNoise + "%, zieht ein Teil an euch vorbei.", "horde", 6);
    }
  }

  // ===== Tank: one shot at the largest group as soon as the hero climbs in =====
  function biggestCluster(state, x, y, range, radius) {
    let best = null;
    let bestCount = 0;
    state.enemies.forEach(function (e) {
      if (!e.alive || U.dist(x, y, e.x, e.y) > range) return;
      let count = isTough(e.def) ? 2 : 0;
      state.enemies.forEach(function (o) { if (o.alive && U.dist(e.x, e.y, o.x, o.y) <= radius) count += 1; });
      if (count > bestCount) { bestCount = count; best = e; }
    });
    return bestCount >= 3 ? best : null;
  }

  /** Sends the hero to the tank or to a siren, whatever lies under the click. */
  function commandHeroUse(state, x, y) {
    const spot = usableAt(state, x, y);
    if (!spot || !state.hero.alive) return false;
    P.commandHeroMove(state, spot.x, spot.y + (spot.kind === "tank" ? 30 : 10));
    if (spot.kind === "siren") P.heroSay(state, "Ich schalte die Sirene ab!");
    else P.heroSay(state, state.enemies.length > 0 ? "Ich nehme den Panzer!" : "Ich warte im Panzer auf eine Gruppe.");
    return true;
  }

  function usableAt(state, x, y) {
    const sp = state.level.special || {};
    if (sp.tank && !state.events.tankUsed && Math.abs(x - sp.tank.x) <= 56 && Math.abs(y - sp.tank.y) <= 44) {
      return { kind: "tank", x: sp.tank.x, y: sp.tank.y };
    }
    const siren = (sp.sirens || []).find(function (s, i) { return state.events.sirens[i] && U.dist(x, y, s.x, s.y - 26) <= 42; });
    return siren ? { kind: "siren", x: siren.x, y: siren.y } : null;
  }

  function heroInTank(state, tank) {
    return state.hero.alive && U.dist(state.hero.x, state.hero.y, tank.x, tank.y) <= 62;
  }

  function updateTank(state, tank) {
    if (state.events.tankUsed || !heroInTank(state, tank)) return;
    const target = biggestCluster(state, tank.x, tank.y, tank.range, tank.radius);
    if (!target) return;
    state.events.tankUsed = true;
    const x = target.x;
    const y = target.y;
    state.enemyShots.push({ x1: tank.x, y1: tank.y - 26, x2: x, y2: y - 8, isTank: true, life: 0.3, maxLife: 0.3 });
    P.addShockwave(state, x, y, tank.radius * 1.4, "#ffb03a");
    P.addParticles(state, x, y, 34, "#ff8c2b", 45, 190, 4, 8, 0.8);
    P.addDecal(state, x, y, "scorch", 38);
    state.screenShake = Math.max(state.screenShake, 11);
    DH.ENGINE.Audio.play("explosion");
    state.enemies.slice().forEach(function (e) {
      if (!e.alive || U.dist(x, y, e.x, e.y) > tank.radius) return;
      P.damageEnemy(state, e, tank.damage, "explosive", 0.7, { source: "hero", blast: { x: x, y: y, force: 300 } });
      if (e.alive) P.applyBlastKnockback(state, e, x, y, 260);
    });
    P.addNoise(state, 30, tank.x, tank.y);
    P.heroSay(state, "Feuer frei! Das war die letzte Granate.");
  }

  // ===== Night: towers away from the camp fires see less =====
  function isInDark(state, x, y) {
    const lights = state.level.special && state.level.special.lights;
    if (!lights) return false;
    return !lights.some(function (l) { return U.dist(l.x, l.y, x, y) <= l.radius; });
  }

  function darkRangeMult(state, tower) {
    return isInDark(state, tower.x, tower.y) ? state.level.special.darkRangeMult : 1;
  }

  // ===== Self-destruction: the last wave has a time limit =====
  function updateCountdown(state, cfg, step) {
    if (state.events.countdown === null || state.events.detonated) return;
    state.events.countdown = Math.max(0, state.events.countdown - step);
    if (state.events.countdown > 0) return;
    state.events.detonated = true;
    state.lives = Math.max(0, state.lives - cfg.lives);
    state.screenShake = 16;
    state.hordeFlash = 1;
    P.addShockwave(state, U.WIDTH / 2, U.HEIGHT / 2, 720, "#ffd25a");
    DH.ENGINE.Audio.play("explosion");
    state.enemies.slice().forEach(function (e) {
      if (!e.alive) return;
      if (isTough(e.def)) P.damageEnemy(state, e, e.maxHp * cfg.bossDamage, "chem", 1, { source: "countdown" });
      else P.killEnemy(state, e, { blast: { x: U.WIDTH / 2, y: U.HEIGHT / 2, force: 280 } });
    });
    alert("☢️ DAS GEBÄUDE FLIEGT IN DIE LUFT! -" + cfg.lives + " Leben", "horde", 5);
  }

  // ===== Herd: passes by when the camp is quiet =====
  function updateHerd(state, herd, step) {
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (!e.alive || !e.isHerd) continue;
      if (!e.leaving) {
        if (e.herdDecided || e.pathDist < herd.turnDist) continue;
        e.herdDecided = true;
        if (state.noise >= herd.quietNoise || e.herdIndex % 3 === 0) continue;
        P.releaseEnemyBlockers(state, e);
        e.leaving = true;
        P.addFloatingText(state, e.x, e.y - 34, "zieht vorbei", "#c8d6a8", 11);
      }
      const d = U.dist(e.x, e.y, herd.exit.x, herd.exit.y);
      const mv = e.def.speed * e.slowFactor * step;
      if (d <= mv + 2) {
        e.alive = false;
        if (e.waveNum) P.recordWaveEnemyResolved(state, e.waveNum, false);
        if (e.waveNum === state.waveIndex) state.waveKilledEnemies += 1;
        state.enemies.splice(i, 1);
        continue;
      }
      e.x += ((herd.exit.x - e.x) / d) * mv;
      e.y += ((herd.exit.y - e.y) / d) * mv;
      e.facing = herd.exit.x >= e.x ? 1 : -1;
      e.animPhase += mv;
      e.isMoving = true;
    }
  }

  // ===== Cover: shooters stop behind it and take less damage =====
  function coverAt(state, e) {
    const cover = state.level.special && state.level.special.cover;
    if (!cover || !e.def.isHuman) return -1;
    for (let i = 0; i < cover.spots.length; i++) {
      if (U.dist(cover.spots[i].x, cover.spots[i].y, e.x, e.y) <= cover.radius) return i;
    }
    return -1;
  }

  function coverDamageMult(state, e) {
    return coverAt(state, e) >= 0 ? 1 - state.level.special.cover.protection : 1;
  }

  /** Does this shooter stay behind its cover for the moment? */
  function holdsCover(state, e, step) {
    const idx = coverAt(state, e);
    if (idx < 0 || !e.def.rangedAttackRange) return false;
    if (e.coverIndex !== idx) { e.coverIndex = idx; e.coverTime = state.level.special.cover.holdTime; }
    if (e.coverTime <= 0 || !P.findClosestFriendly(state, e.x, e.y, e.def.rangedAttackRange)) return false;
    e.coverTime -= step;
    return true;
  }

  // ===== Sirens: raise the noise until the hero switches them off =====
  function updateSirens(state, sp, step) {
    for (let i = 0; i < sp.sirens.length; i++) {
      if (!state.events.sirens[i]) continue;
      const s = sp.sirens[i];
      P.addNoise(state, sp.sirenNoise * step, s.x, s.y);
      const near = state.hero.alive && U.dist(state.hero.x, state.hero.y, s.x, s.y) <= 55;
      state.events.sirenProgress[i] = near ? state.events.sirenProgress[i] + step / 1.5 : 0;
      if (state.events.sirenProgress[i] >= 1) {
        state.events.sirens[i] = false;
        P.addFloatingText(state, s.x, s.y - 40, "SIRENE AUS!", "#9ed478", 14);
        P.addParticles(state, s.x, s.y - 30, 12, "#ffe066", 25, 95, 1.5, 3.5, 0.4);
        DH.ENGINE.Audio.play("build");
      }
    }
  }

  // ===== Snipers: shoot at defenders unless a watchtower keeps them down =====
  function isSuppressed(state, pos) {
    return state.towers.some(function (t) {
      if (t.buildTimer > 0 || DH.DATA.TOWERS[t.defId].baseType !== "watchtower") return false;
      return U.dist(t.x, t.y, pos.x, pos.y) <= P.getEffectiveTowerStats(state, t).range;
    });
  }

  function updateSnipers(state, sp, step) {
    if (state.waveIndex < sp.sniperWave) return;
    if (state.enemies.length > 0) P.addNoise(state, sp.speakerNoise * step); // the loudspeakers lure the dead
    sp.snipers.forEach(function (pos, i) {
      const s = state.events.snipers[i];
      s.suppressed = isSuppressed(state, pos);
      if (s.suppressed || state.enemies.length === 0) return;
      s.cooldown -= step;
      if (s.cooldown > 0) return;
      const target = P.findClosestFriendly(state, pos.x, pos.y, sp.sniperRange);
      if (!target) return;
      s.cooldown = sp.sniperCooldown;
      state.enemyShots.push({ x1: pos.x, y1: pos.y - 16, x2: target.unit.x, y2: target.unit.y - 10, isTank: false, life: 0.26, maxLife: 0.26 });
      P.damageFriendly(state, target.unit, sp.sniperDamage, target.isHero, pos.x);
      DH.ENGINE.Audio.play("rifle");
    });
  }

  // ===== Infectious walkers: their bite keeps hurting for a while =====
  function updateSickness(state, step) {
    const tick = function (unit, isHero) {
      if (!unit.alive) { unit.sickTime = 0; return; }
      if (!(unit.sickTime > 0)) return;
      const before = Math.ceil(unit.sickTime);
      unit.sickTime = Math.max(0, unit.sickTime - step);
      if (Math.ceil(unit.sickTime) < before) P.damageFriendly(state, unit, 6, isHero);
    };
    state.soldiers.slice().forEach(function (s) { tick(s, false); });
    tick(state.hero, true);
  }

  function updateEvents(state, step) {
    updateSickness(state, step);
    const sp = state.level.special;
    if (!sp) return;
    if (sp.tank) updateTank(state, sp.tank);
    if (sp.countdown) updateCountdown(state, sp.countdown, step);
    if (sp.herd) updateHerd(state, sp.herd, step);
    if (sp.sirens) updateSirens(state, sp, step);
    if (sp.snipers) updateSnipers(state, sp, step);
  }

  Object.assign(P, {
    commandHeroUse: commandHeroUse,
    usableAt: usableAt,
    heroInTank: heroInTank,
    createEventState: createEventState,
    isTough: isTough,
    isSpecialPathOpen: isSpecialPathOpen,
    onWaveStart: onWaveStart,
    isInDark: isInDark,
    darkRangeMult: darkRangeMult,
    coverDamageMult: coverDamageMult,
    holdsCover: holdsCover,
    updateEvents: updateEvents,
  });
})(window.Deadhold);
