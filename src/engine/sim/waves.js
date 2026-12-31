// Spawning, waves, infection and victory/defeat
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  function recordWaveEnemyResolved(state, waveNum, leaked) {
    if (!waveNum || !state.waveTrackers || !state.waveTrackers[waveNum]) return;
    const tr = state.waveTrackers[waveNum];
    if (leaked) tr.leaks += 1;
    tr.remaining = Math.max(0, tr.remaining - 1);
    if (tr.remaining === 0 && !tr.rewarded) {
      tr.rewarded = true;
      if (tr.leaks === 0 && state.lives > 0) {
        state.perfectWaveAwarded = true;
        state.scrap += 15;
        state.stats.scrapEarned += 15;
        const fxX = state.hero && state.hero.alive ? state.hero.x : U.WIDTH * 0.5;
        const fxY = state.hero && state.hero.alive ? state.hero.y - 48 : 130;
        P.addFloatingText(state, fxX, fxY, "🏆 PERFEKTE WELLE " + waveNum + "! +15⚙️", "#ffe066", 15);
        DH.ENGINE.Audio.play("scavenge");
        if (DH.UI.showAlert) {
          DH.UI.showAlert("🏆 PERFEKTE WELLE " + waveNum + "! Kein Durchbruch — +15⚙️ Bonus-Schrott!", "info", 2.8);
        }
      }
    }
  }

  function spawnEnemy(state, typeId, pathIndex, isHordeBonus, overridePos, waveNum, extra) {
    const def = DH.DATA.ENEMIES[typeId];
    if (!def) return null;
    const pIdx = pathIndex || 0;
    const pathData = state.paths[pIdx] || state.paths[0];
    const diffMult = (state.diffCfg && state.diffCfg.hpMult) || 1.0;
    const mapMult = ((state.level && state.level.mapHpMult) || 1.0) *
      ((state.level.difficultyHpMult && state.level.difficultyHpMult[state.difficulty]) || 1.0);
    // Steep Kingdom-Rush wave + map escalation: Wave 1 demands towers immediately, Maps 2 & 3 scale cleanly!
    const waveScale = P.isTough(def) ? 1.0 : 1.0 + Math.max(0, state.waveIndex - 1) * ((state.level && state.level.waveHpGrowth) || 0.115);
    const maxHp = Math.round(def.hp * diffMult * mapMult * waveScale);
    const laneJitter = P.isTough(def) ? 0 : pIdx === 0 ? U.rand(-15, 15) : U.rand(-9, 9);
    const startSample = U.samplePath(pathData, 0, laneJitter);

    let startDist = 0;
    let sx = startSample.x;
    let sy = startSample.y;
    if (overridePos) {
      sx = overridePos.x;
      sy = overridePos.y;
      if (typeof overridePos.pathDist === "number") {
        startDist = overridePos.pathDist;
      } else {
        let bestDist = 0;
        let bestD = Infinity;
        for (let d = 0; d <= pathData.totalLength; d += 25) {
          const pt = U.samplePath(pathData, d, 0);
          const dd = U.dist(sx, sy, pt.x, pt.y);
          if (dd < bestD) { bestD = dd; bestDist = d; }
        }
        startDist = bestDist;
      }
    }

    const enemy = {
      id: "en_" + U.nextId(),
      typeId: typeId,
      def: def,
      pathIndex: pIdx,
      pathDist: startDist,
      laneOffset: laneJitter,
      x: sx, y: sy, facing: 1,
      hp: maxHp, maxHp: maxHp,
      armor: def.armor,
      damageStage: 0, // 0=100%, 1=<=75% (1 arm off), 2=<=50% (2 arms off), 3=<=25% (heavy damage)
      alive: true,
      isHordeBonus: !!isHordeBonus,
      waveNum: waveNum || 0,
      engagedBy: null,
      attackCooldown: 0.4,
      rangedCooldown: def.rangedCooldown ? U.rand(0.8, def.rangedCooldown) : 0,
      summonTimer: def.summonInterval || 0,
      burns: [], burnTimer: 0,
      bleeds: [], bleedTimer: 0,
      slows: [], slowTimer: 0, slowFactor: 1,
      stunTimer: 0,
      vulnTimer: 0,
      hitFlash: 0,
      attackAnimTimer: 0,
      hitAnimTimer: 0,
      hitDir: -1,
      isMoving: false,
      animPhase: Math.random() * 40, // distance walked, drives the leg movement
      knockVx: 0,
      knockVy: 0,
      knockZ: 0,
      knockVz: 0,
      airSpin: 0,
    };
    if (extra) Object.assign(enemy, extra);
    state.enemies.push(enemy);
    return enemy;
  }

  /** The next wave can be called before the first one and in the pause between two waves. */
  function canCallWave(state) {
    return state.waveIndex < state.totalWaves && (state.waveIndex === 0 || state.waveIntermissionTimer > 0);
  }

  /** Scrap for calling the next wave before its countdown ends. */
  function earlyWaveBonus(state) { return Math.round(8 + state.waveIntermissionTimer * 1.4); }

  /** Calling early skips waiting time, so everything that recharges skips it too, and at least 30 % of its rest. */
  function shortenCooldowns(state, seconds) {
    const cut = function (left) { return left > 0 ? Math.max(0, Math.min(left * 0.7, left - seconds)) : left; };
    state.skillCooldowns.scouts = cut(state.skillCooldowns.scouts);
    state.skillCooldowns.napalm = cut(state.skillCooldowns.napalm);
    state.hero.ultimateCooldown = cut(state.hero.ultimateCooldown);
    if (!state.hero.alive) state.hero.respawnTimer = Math.max(0.1, cut(state.hero.respawnTimer));
  }

  function startNextWave(state, isEarlyCall) {
    if (state.waveIndex >= state.totalWaves) return false;

    if (isEarlyCall && state.waveIndex > 0 && state.waveIntermissionTimer > 0) {
      const bonusScrap = earlyWaveBonus(state);
      state.scrap += bonusScrap;
      state.stats.scrapEarned += bonusScrap;
      const bp = state.level.beaconPos || { x: 110, y: 195 };
      P.addFloatingText(state, bp.x + 65, bp.y - 10, "+" + bonusScrap + " FRÜH-BONUS!", "#f6c453", 15);
      P.addFloatingText(state, bp.x + 65, bp.y + 10, "⏱ ABKLINGZEITEN −" + Math.ceil(state.waveIntermissionTimer) + "s", "#9fe3ff", 13);
      shortenCooldowns(state, state.waveIntermissionTimer);
    }

    state.waveIndex += 1;
    state.waveActive = true;
    state.waveIntermissionTimer = 0;
    state.waveLeaks = 0;
    state.perfectWaveAwarded = false;
    const waveDef = state.level.waves[state.waveIndex - 1];

    // First of all, so that a warning about this wave replaces the title and not the other way round
    DH.ENGINE.Audio.play("wave");
    if (DH.UI.showAlert) {
      const prefix = state.waveIndex === state.totalWaves ? "💀 " : "☠️ ";
      DH.UI.showAlert(
        prefix + "WELLE " + state.waveIndex + "/" + state.totalWaves + ": " + waveDef.title,
        state.waveIndex === state.totalWaves ? "horde" : "info",
        3.0
      );
    }

    // Check if any sealed side-path barrier begins its animated breach on this wave!
    const breachingMinDelay = {};
    (state.laneBarriers || []).forEach(function (b) {
      if (b.status === "sealed" && state.waveIndex >= b.unlockWave) {
        P.beginBarrierBreach(state, b);
        breachingMinDelay[b.pathIndex] = b.breachDuration + 0.45;
      } else if (b.status === "breaching") {
        breachingMinDelay[b.pathIndex] = Math.max(0.4, b.breachDuration - b.breachTimer + 0.4);
      }
    });

    // A way that opens without a breach leaves time to react as well
    state.paths.forEach(function (path, i) {
      const opening = P.openingOf(state, i);
      if (opening && opening.wave === state.waveIndex) breachingMinDelay[i] = P.OPENING_GRACE;
    });

    let totalInWave = 0;
    const thisWaveNum = state.waveIndex;
    waveDef.groups.forEach(function (g) {
      totalInWave += g.count;
      const pIdx = g.path || 0;
      const baseDelay = Math.max(g.delay || 0, breachingMinDelay[pIdx] || 0);
      for (let i = 0; i < g.count; i++) {
        state.spawnQueue.push({
          type: g.type,
          path: pIdx,
          delay: baseDelay + i * g.interval,
          isHordeBonus: false,
          waveNum: thisWaveNum,
          hole: g.hole, // falls through the roof here instead of coming along the path
          herdIndex: g.herd ? i : undefined,
        });
      }
    });
    P.onWaveStart(state);
    state.waveTotalEnemies = totalInWave;
    state.waveSpawnedEnemies = 0;
    state.waveKilledEnemies = 0;
    if (!state.waveTrackers) state.waveTrackers = {};
    state.waveTrackers[thisWaveNum] = { total: totalInWave, remaining: totalInWave, leaks: 0, rewarded: false };
    return true;
  }

  const FALL_HEIGHT = 230;

  function spawnQueued(state, item) {
    const hole = item.hole !== undefined ? state.level.special.holes[item.hole] : null;
    const extra = {};
    if (hole) { extra.knockZ = FALL_HEIGHT; extra.knockVz = -40; }
    if (item.herdIndex !== undefined) { extra.isHerd = true; extra.herdIndex = item.herdIndex; }
    spawnEnemy(state, item.type, item.path, item.isHordeBonus, hole, item.waveNum, extra);
  }

  function updateWaves(state, step) {
    for (let i = state.spawnQueue.length - 1; i >= 0; i--) {
      const item = state.spawnQueue[i];
      item.delay -= step;
      if (item.delay <= 0) {
        spawnQueued(state, item);
        if (!item.isHordeBonus) state.waveSpawnedEnemies += 1;
        state.spawnQueue.splice(i, 1);
      }
    }

    if (state.waveActive && state.spawnQueue.length === 0) {
      if (state.waveIndex < state.totalWaves) {
        if (state.waveIntermissionTimer <= 0) {
          state.waveIntermissionTimer = state.waveIntermissionMax;
          P.announceNewPaths(state);
        } else {
          state.waveIntermissionTimer -= step;
          if (state.waveIntermissionTimer <= 0) startNextWave(state, false);
        }
      }
    }
  }

  function updateCorpses(state, step) {
    for (let i = state.corpses.length - 1; i >= 0; i--) {
      const c = state.corpses[i];
      if (P.isInHeroLeaderAura(state, c.x, c.y)) {
        P.addFloatingText(state, c.x, c.y - 16, "VERHINDERT!", "#9ed478", 11);
        state.corpses.splice(i, 1);
        continue;
      }
      c.timer -= step;
      if (c.timer <= 0) {
        spawnEnemy(state, "turned", P.nearestOpenPathIndex(state, c.x, c.y), false, { x: c.x, y: c.y });
        P.addParticles(state, c.x, c.y, 10, "#87c947", 15, 65, 2, 4.5, 0.5);
        P.addFloatingText(state, c.x, c.y - 20, "VERWANDELT!", "#b3ff66", 12);
        state.corpses.splice(i, 1);
      }
    }
  }

  function checkOutcome(state) {
    if (state.lives <= 0) {
      state.screen = "ended";
      state.outcome = "defeat";
      DH.ENGINE.Audio.play("defeat");
      if (DH.UI.showEndScreen) DH.UI.showEndScreen(state);
      return;
    }
    if (
      state.waveIndex >= state.totalWaves &&
      state.spawnQueue.length === 0 &&
      state.enemies.length === 0 &&
      state.corpses.length === 0
    ) {
      state.screen = "ended";
      state.outcome = "victory";
      DH.ENGINE.Audio.play("victory");
      if (DH.UI.showEndScreen) DH.UI.showEndScreen(state);
    }
  }

  Object.assign(P, {
    recordWaveEnemyResolved: recordWaveEnemyResolved,
    spawnEnemy: spawnEnemy,
    startNextWave: startNextWave,
    earlyWaveBonus: earlyWaveBonus,
    canCallWave: canCallWave,
    updateWaves: updateWaves,
    updateCorpses: updateCorpses,
    checkOutcome: checkOutcome,
  });
})(window.Deadhold);
