// Upgraded Core Simulation Engine: 15 Towers, 4 Heroes (+ Dog), 11 Enemies, 3 Maps, Noise Absorption & Chain Lightning
(function (DH) {
  const U = DH.UTIL;

  function addFloatingText(state, x, y, text, color, size) {
    state.floatingTexts.push({
      x: x, y: y, vy: -34, text: text,
      color: color || "#fff", size: size || 13,
      life: 1.05, maxLife: 1.05,
    });
  }

  function addParticles(state, x, y, count, color, speedMin, speedMax, sizeMin, sizeMax, life) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = U.rand(speedMin, speedMax);
      state.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - U.rand(5, 25),
        size: U.rand(sizeMin, sizeMax), color: color,
        life: U.rand(life * 0.65, life), maxLife: life, gravity: 95,
      });
    }
  }

  function addDecal(state, x, y, type, radius) {
    state.decals.push({
      x: x, y: y, type: type, radius: radius || 12,
      life: 16, maxLife: 16,
    });
    if (state.decals.length > 42) state.decals.shift();
  }

  function addShockwave(state, x, y, maxRadius, color) {
    state.shockwaves.push({
      x: x, y: y,
      radius: 10, maxRadius: maxRadius || 95,
      color: color || "#ffae3d",
      life: 0.34, maxLife: 0.34,
    });
  }

  function applyBlastKnockback(state, enemy, bx, by, force) {
    if (!enemy || !enemy.alive || enemy.def.isTank) return;
    const dx = enemy.x - bx;
    const dy = enemy.y - by;
    const dist = Math.hypot(dx, dy) || 1;
    let nx = dx / dist;
    let ny = dy / dist;
    if (dist < 6) {
      const a = U.rand(0, Math.PI * 2);
      nx = Math.cos(a);
      ny = Math.sin(a);
    }
    const resist = enemy.def.isBoss ? 0.22 : enemy.typeId === "swat" || enemy.typeId === "bloater" ? 0.65 : 1.0;
    const eff = force * resist;
    if (eff < 45) return;

    enemy.knockZ = Math.max(enemy.knockZ || 0, 5);
    enemy.knockVz = Math.max(enemy.knockVz || 0, eff * 0.78);
    enemy.knockVx = (enemy.knockVx || 0) + nx * eff * 0.55;
    enemy.knockVy = (enemy.knockVy || 0) + ny * eff * 0.35;
    enemy.airSpin = (nx >= 0 ? 1 : -1) * U.rand(0.45, 0.95);
    if (!enemy.def.isBoss) {
      enemy.stunTimer = Math.max(enemy.stunTimer, U.clamp(eff / 420, 0.25, 0.55));
      enemy.pathDist = Math.max(0, enemy.pathDist - eff * 0.08);
      if (eff >= 150) releaseEnemyBlockers(state, enemy);
    }
  }

  function isPathOpen(state, pathIndex) {
    const bars = state.laneBarriers || [];
    for (let i = 0; i < bars.length; i++) {
      if (bars[i].pathIndex === pathIndex && bars[i].status !== "breached") return false;
    }
    return true;
  }

  function beginBarrierBreach(state, b) {
    if (!b || b.status !== "sealed") return;
    b.status = "breaching";
    b.breachTimer = 0;
    b.hpPct = 1;
    b.shakeTimer = 0.25;
    b.slamTimer = 0.55;
    b.breachers = [];
    const pathData = state.paths[b.pathIndex] || state.paths[0];
    const startPt = U.samplePath(pathData, 0, 0);
    const cnt = b.breacherCount || 4;
    for (let i = 0; i < cnt; i++) {
      const slotY = (i - (cnt - 1) / 2) * 16;
      b.breachers.push({
        typeId: b.breacherType || "walker",
        x: startPt.x - 16 - i * 18,
        y: startPt.y + slotY * 0.7,
        tx: b.x - 32 - (i % 2) * 12,
        ty: b.y + slotY,
        facing: 1,
        animPhase: Math.random() * Math.PI * 2,
        lungeTimer: 0,
        arrived: false,
      });
    }
    state.screenShake = Math.max(state.screenShake, 5);
    DH.ENGINE.Audio.play("breach_alarm");
    addFloatingText(state, b.x, b.y - 46, "⚠️ VERSTECKTER WEG WIRD FREIGELEGT!", "#ff6e42", 14);
    if (DH.UI.showAlert) {
      DH.UI.showAlert("⚠️ ALARM: Beißer brechen '" + b.name + "' auf – " + Math.ceil(b.breachDuration) + "s Zeit für Türme!", "horde", 5.5);
    }
  }

  function updateLaneBarriers(state, step) {
    const bars = state.laneBarriers || [];
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      if (b.shakeTimer > 0) b.shakeTimer = Math.max(0, b.shakeTimer - step);
      if (b.status === "breached") {
        if (b.revealTimer > 0) b.revealTimer = Math.max(0, b.revealTimer - step);
        continue;
      }
      if (b.status !== "breaching") continue;

      b.breachTimer += step;
      b.hpPct = U.clamp(1 - b.breachTimer / Math.max(0.5, b.breachDuration), 0, 1);

      // Peel away hidden-path camouflage cover patches piece-by-piece as zombies tear through!
      const patches = b.coverPatches || [];
      if (!b.clearedPatches) b.clearedPatches = {};
      for (let pk = 0; pk < patches.length; pk++) {
        const pt = patches[pk];
        if (!b.clearedPatches[pk] && b.hpPct <= (pt.threshold || 0)) {
          b.clearedPatches[pk] = true;
          b.shakeTimer = 0.32;
          addParticles(state, pt.x, pt.y - 16, 18, b.debrisColor || "#7a944a", 35, 145, 3, 6.5, 0.72);
          addParticles(state, pt.x, pt.y - 8, 10, "#bfb096", 20, 85, 3.5, 7, 0.6);
          state.screenShake = Math.max(state.screenShake, 4.5);
          DH.ENGINE.Audio.play("barrier_hit");
        }
      }

      let anyArrived = false;
      for (let j = 0; j < b.breachers.length; j++) {
        const br = b.breachers[j];
        if (br.lungeTimer > 0) br.lungeTimer = Math.max(0, br.lungeTimer - step);
        const d = U.dist(br.x, br.y, br.tx, br.ty);
        if (d > 5) {
          const mv = Math.min(d, 98 * step);
          br.x += ((br.tx - br.x) / d) * mv;
          br.y += ((br.ty - br.y) / d) * mv;
          br.animPhase += step * 8.5;
        } else {
          br.arrived = true;
          anyArrived = true;
        }
      }

      if (anyArrived) {
        b.slamTimer -= step;
        if (b.slamTimer <= 0) {
          b.slamTimer = 0.62;
          b.shakeTimer = 0.24;
          for (let j = 0; j < b.breachers.length; j++) {
            if (b.breachers[j].arrived) b.breachers[j].lungeTimer = 0.26;
          }
          addParticles(state, b.x - 8, b.y - 10, 7, b.debrisColor || "#a87e48", 30, 115, 2.5, 5.5, 0.52);
          addParticles(state, b.x - 4, b.y - 14, 3, "#ffd452", 35, 95, 1.5, 3, 0.3);
          state.noiseRipples.push({
            x: b.x, y: b.y, radius: 14, maxRadius: 68,
            life: 0.42, maxLife: 0.42, color: "rgba(255, 92, 54, 0.72)",
          });
          DH.ENGINE.Audio.play("barrier_hit");
        }
      }

      if (b.breachTimer >= b.breachDuration) {
        b.status = "breached";
        b.hpPct = 0;
        b.revealTimer = 5.5;
        b.breachers = [];

        // Explosive collapse of the barricade!
        addShockwave(state, b.x, b.y - 6, 85, "#ff8b3d");
        addParticles(state, b.x, b.y - 10, 26, b.debrisColor || "#a87e48", 45, 175, 3, 7, 0.85);
        addParticles(state, b.x, b.y - 6, 14, "#cfc2a8", 25, 105, 4, 8, 0.7);
        state.screenShake = Math.max(state.screenShake, 8.5);
        DH.ENGINE.Audio.play("barrier_break");
        addFloatingText(state, b.x, b.y - 34, "💥 DURCHBROCHEN! NEUER WEG!", "#ff5942", 16);
        if (DH.UI.showAlert) {
          DH.UI.showAlert("💥 " + b.name.toUpperCase() + " GEFALLEN! Nebenweg ist jetzt offen!", "horde", 3.8);
        }
        // Convert 2 vanguard breachers into real enemies storming through the rubble!
        const spawnType = b.breacherType === "swat" ? "walker" : (b.breacherType || "walker");
        for (let k = 0; k < 2; k++) {
          spawnEnemy(state, spawnType, b.pathIndex, true, { x: b.x - 10 + k * 14, y: b.y + (k === 0 ? -8 : 8) });
        }
      }
    }
  }

  function addGib(state, x, y, kind, color) {
    state.gibs.push({
      x: x, y: y - 14,
      vx: U.rand(-85, 85),
      vy: U.rand(-155, -85),
      groundY: y + U.rand(2, 8),
      rot: U.rand(0, Math.PI * 2),
      vrot: U.rand(-11, 11),
      kind: kind || "arm",
      color: color || "#7d9968",
      bounced: false,
      life: 1.4,
      maxLife: 1.4,
    });
    if (state.gibs.length > 36) state.gibs.shift();
  }

  /**
   * Adds noise after checking difficulty scaling & nearby Decoy Masts (48-63% absorption).
   * Tuned so Noise builds gradually and bonus hordes trigger sparingly!
   */
  function addNoise(state, amount, x, y) {
    if (amount <= 0) return;
    let effNoise = amount * ((state.diffCfg && state.diffCfg.noiseMult) || 1.0);

    if (x !== undefined && y !== undefined) {
      let bestAbsorb = 0;
      for (let i = 0; i < state.towers.length; i++) {
        const t = state.towers[i];
        const def = DH.DATA.TOWERS[t.defId];
        if (def && def.noiseAbsorption) {
          const rad = def.range * state.mods.chemRadiusMult;
          if (U.dist(t.x, t.y, x, y) <= rad) {
            bestAbsorb = Math.max(bestAbsorb, def.noiseAbsorption + state.mods.decoyAbsorptionBonus);
          }
        }
      }
      if (bestAbsorb > 0) {
        effNoise = effNoise * (1 - U.clamp(bestAbsorb, 0, 0.72));
      }
    }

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
    const pIdx = isPathOpen(state, rawHordePath) ? rawHordePath : 0;
    const walkers = 3 + Math.floor(w * 0.45);
    const runners = 1 + Math.floor(w * 0.3);
    for (let i = 0; i < walkers; i++) {
      state.spawnQueue.push({ type: "walker", path: pIdx, delay: i * 0.65, isHordeBonus: true });
    }
    for (let j = 0; j < runners; j++) {
      state.spawnQueue.push({ type: "runner", path: pIdx, delay: 1.5 + j * 0.75, isHordeBonus: true });
    }

    if (state.hero.alive) {
      heroSay(state, U.pick(state.hero.cfg.quotes.horde));
    }
    if (DH.UI.showAlert) {
      DH.UI.showAlert("🔊 HERDEN-ALARM! Lärm lockt eine Zusatz-Herde an (+50% Schrott)!", "horde", 4.0);
    }
  }

  function heroSay(state, text) {
    state.hero.speechText = text;
    state.hero.speechTimer = 2.6;
  }

  function getEnemyById(state, id) {
    if (!id) return null;
    for (let i = 0; i < state.enemies.length; i++) {
      if (state.enemies[i].id === id && state.enemies[i].alive) return state.enemies[i];
    }
    return null;
  }

  function getTowerById(state, id) {
    for (let i = 0; i < state.towers.length; i++) {
      if (state.towers[i].id === id) return state.towers[i];
    }
    return null;
  }

  function releaseEngagement(state, blocker) {
    if (!blocker || !blocker.engagedEnemyId) return;
    const e = getEnemyById(state, blocker.engagedEnemyId);
    if (e && e.engagedBy === blocker.id) e.engagedBy = null;
    blocker.engagedEnemyId = null;
  }

  function releaseEnemyBlockers(state, enemy) {
    if (!enemy) return;
    if (state.hero.engagedEnemyId === enemy.id) state.hero.engagedEnemyId = null;
    for (let i = 0; i < state.soldiers.length; i++) {
      if (state.soldiers[i].engagedEnemyId === enemy.id) state.soldiers[i].engagedEnemyId = null;
    }
    enemy.engagedBy = null;
  }

  // ===== AURAS & EFFECTIVE TOWER STATS =====
  function isInHeroLeaderAura(state, x, y) {
    const h = state.hero;
    if (!h.alive || !h.cfg.hasAura) return false;
    const rad = h.cfg.auraRadius + (h.level - 1) * (h.cfg.auraRadiusPerLevel || 0);
    return U.dist(h.x, h.y, x, y) <= rad;
  }

  function isInNeganAura(state, x, y) {
    const h = state.hero;
    if (!h.alive || !h.cfg.hasIntimidateAura) return false;
    const rad = h.cfg.auraRadius + (h.level - 1) * (h.cfg.auraRadiusPerLevel || 0);
    return U.dist(h.x, h.y, x, y) <= rad;
  }

  function isMutedByDecoy(state, x, y) {
    for (let i = 0; i < state.towers.length; i++) {
      const t = state.towers[i];
      const def = DH.DATA.TOWERS[t.defId];
      if (def && def.noiseAbsorption) {
        if (U.dist(t.x, t.y, x, y) <= def.range * state.mods.chemRadiusMult) return true;
      }
    }
    return false;
  }

  function getEffectiveTowerStats(state, tower) {
    const def = DH.DATA.TOWERS[tower.defId];
    const m = state.mods;
    let range = def.range;
    let damage = def.damage || 0;
    let fireRate = def.fireRate || 1;
    let noise = def.noise || 0;
    let splashRadius = def.splashRadius || 0;
    let burnDps = def.burnDps || 0;

    if (def.baseType === "watchtower") {
      range *= m.watchtowerRangeMult;
      damage *= m.watchtowerDamageMult;
      noise *= m.watchtowerNoiseMult;
    } else if (def.baseType === "chem") {
      damage *= m.chemDotMult;
      splashRadius *= m.chemRadiusMult;
      burnDps *= m.chemDotMult;
    } else if (def.baseType === "traps") {
      range *= m.chemRadiusMult > 1 ? 1.08 : 1.0;
      damage *= m.chemDotMult;
      splashRadius *= m.chemRadiusMult;
    } else if (def.baseType === "artillery") {
      damage *= m.artilleryDamageMult;
      splashRadius *= m.artilleryRadiusMult;
      noise *= m.artilleryNoiseMult;
    }

    const mutedByDecoy = isMutedByDecoy(state, tower.x, tower.y);
    if (mutedByDecoy && noise > 0) {
      noise *= 1 - U.clamp(0.48 + m.decoyAbsorptionBonus, 0, 0.72);
    }

    let speedMult = 1.0;
    const inAura = isInHeroLeaderAura(state, tower.x, tower.y);
    if (inAura) {
      const auraRank = (state.hero.skills && state.hero.skills.rick_aura) || 0;
      speedMult += (state.hero.cfg.auraAttackSpeedBonus || 0.16) + (state.hero.level - 1) * 0.01 + auraRank * 0.10;
    }
    if (state.ammoBuffTimer > 0) speedMult += 0.25;
    fireRate = fireRate / speedMult;

    return {
      def: def,
      range: Math.round(range),
      damage: Math.round(damage),
      fireRate: fireRate,
      noise: noise,
      splashRadius: Math.round(splashRadius),
      burnDps: burnDps,
      inRickAura: inAura,
      mutedByDecoy: mutedByDecoy,
    };
  }

  // ===== SPAWNING & WAVES =====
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
        addFloatingText(state, fxX, fxY, "🏆 PERFEKTE WELLE " + waveNum + "! +15⚙️", "#ffe066", 15);
        DH.ENGINE.Audio.play("scavenge");
        if (DH.UI.showAlert) {
          DH.UI.showAlert("🏆 PERFEKTE WELLE " + waveNum + "! Kein Durchbruch — +15⚙️ Bonus-Schrott!", "info", 2.8);
        }
      }
    }
  }

  function spawnEnemy(state, typeId, pathIndex, isHordeBonus, overridePos, waveNum) {
    const def = DH.DATA.ENEMIES[typeId];
    if (!def) return null;
    const pIdx = pathIndex || 0;
    const pathData = state.paths[pIdx] || state.paths[0];
    const diffMult = (state.diffCfg && state.diffCfg.hpMult) || 1.0;
    const mapMult = (state.level && state.level.mapHpMult) || 1.0;
    // Steep Kingdom-Rush wave + map escalation: Wave 1 demands towers immediately, Maps 2 & 3 scale cleanly!
    const waveScale = def.isBoss ? 1.0 : 1.0 + Math.max(0, state.waveIndex - 1) * 0.115;
    const maxHp = Math.round(def.hp * diffMult * mapMult * waveScale);
    const laneJitter = def.isBoss ? 0 : pIdx === 0 ? U.rand(-15, 15) : U.rand(-9, 9);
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
      burnTimer: 0, burnDps: 0,
      bleedTimer: 0, bleedDps: 0,
      slowTimer: 0, slowFactor: 1,
      stunTimer: 0,
      vulnTimer: 0,
      hitFlash: 0,
      attackAnimTimer: 0,
      hitAnimTimer: 0,
      hitDir: -1,
      isMoving: false,
      animPhase: Math.random() * Math.PI * 2,
      knockVx: 0,
      knockVy: 0,
      knockZ: 0,
      knockVz: 0,
      airSpin: 0,
    };
    state.enemies.push(enemy);
    return enemy;
  }

  function startNextWave(state, isEarlyCall) {
    if (state.waveIndex >= state.totalWaves) return false;

    if (isEarlyCall && state.waveIndex > 0 && state.waveIntermissionTimer > 0) {
      const bonusScrap = Math.round(8 + state.waveIntermissionTimer * 1.4);
      state.scrap += bonusScrap;
      state.stats.scrapEarned += bonusScrap;
      const bp = state.level.beaconPos || { x: 110, y: 195 };
      addFloatingText(state, bp.x + 65, bp.y - 10, "+" + bonusScrap + " FRÜH-BONUS!", "#f6c453", 15);
      state.skillCooldowns.scouts *= 0.7;
      state.skillCooldowns.napalm *= 0.7;
      state.hero.ultimateCooldown *= 0.7;
    }

    state.waveIndex += 1;
    state.waveActive = true;
    state.waveIntermissionTimer = 0;
    state.waveLeaks = 0;
    state.perfectWaveAwarded = false;
    const waveDef = state.level.waves[state.waveIndex - 1];

    // Check if any sealed side-path barrier begins its animated breach on this wave!
    const breachingMinDelay = {};
    (state.laneBarriers || []).forEach(function (b) {
      if (b.status === "sealed" && state.waveIndex >= b.unlockWave) {
        beginBarrierBreach(state, b);
        breachingMinDelay[b.pathIndex] = b.breachDuration + 0.45;
      } else if (b.status === "breaching") {
        breachingMinDelay[b.pathIndex] = Math.max(0.4, b.breachDuration - b.breachTimer + 0.4);
      }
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
        });
      }
    });
    state.waveTotalEnemies = totalInWave;
    state.waveSpawnedEnemies = 0;
    state.waveKilledEnemies = 0;
    if (!state.waveTrackers) state.waveTrackers = {};
    state.waveTrackers[thisWaveNum] = { total: totalInWave, remaining: totalInWave, leaks: 0, rewarded: false };

    DH.ENGINE.Audio.play("wave");
    if (DH.UI.showAlert) {
      const prefix = state.waveIndex === state.totalWaves ? "💀 " : "☠️ ";
      DH.UI.showAlert(
        prefix + "WELLE " + state.waveIndex + "/" + state.totalWaves + ": " + waveDef.title,
        state.waveIndex === state.totalWaves ? "horde" : "info",
        3.0
      );
    }
    return true;
  }

  // ===== BUILDING, UPGRADING, SELLING, RALLY =====
  function buildTower(state, padId, towerDefId) {
    const pad = state.pads.find(function (p) { return p.id === padId; });
    const def = DH.DATA.TOWERS[towerDefId];
    if (!pad || pad.towerId || !def || state.scrap < def.cost) return null;

    state.scrap -= def.cost;
    const nearest = U.nearestPointOnPaths(state.paths, pad.x, pad.y);
    const tower = {
      id: "tw_" + U.nextId(),
      padId: pad.id,
      defId: towerDefId,
      x: pad.x, y: pad.y,
      investedScrap: def.cost,
      cooldown: 0.25,
      aimAngle: 0,
      visualAngle: 0,
      facing: 1,
      muzzleTimer: 0,
      buildTimer: 0.85,
      buildDuration: 0.85,
      upgradeAnimTimer: 0,
      upgradeAnimDuration: 0.55,
      kills: 0,
      rallyX: nearest.x,
      rallyY: nearest.y,
    };

    pad.towerId = tower.id;
    state.towers.push(tower);
    if (def.isBarricade) syncBarricadeSoldiers(state, tower, true);
    addParticles(state, tower.x, tower.y, 16, "#d8c49a", 30, 105, 3, 6, 0.65);
    DH.ENGINE.Audio.play("build");
    return tower;
  }

  function upgradeTower(state, towerId, nextDefId) {
    const tower = getTowerById(state, towerId);
    const nextDef = DH.DATA.TOWERS[nextDefId];
    if (!tower || !nextDef || state.scrap < nextDef.cost) return false;

    state.scrap -= nextDef.cost;
    tower.defId = nextDefId;
    tower.investedScrap += nextDef.cost;
    tower.upgradeAnimTimer = 0.55;
    tower.upgradeAnimDuration = 0.55;
    if (nextDef.isBarricade) syncBarricadeSoldiers(state, tower, false);
    addParticles(state, tower.x, tower.y - 10, 22, "#f6c453", 35, 125, 2.5, 5.5, 0.7);
    addFloatingText(state, tower.x, tower.y - 34, nextDef.shortName.toUpperCase() + "!", "#ffe082", 14);
    DH.ENGINE.Audio.play("upgrade");
    return true;
  }

  function sellTower(state, towerId) {
    const idx = state.towers.findIndex(function (t) { return t.id === towerId; });
    if (idx === -1) return false;
    const tower = state.towers[idx];
    const refund = Math.round(tower.investedScrap * 0.78);
    state.scrap += refund;

    for (let i = state.soldiers.length - 1; i >= 0; i--) {
      if (state.soldiers[i].towerId === tower.id) {
        releaseEngagement(state, state.soldiers[i]);
        state.soldiers.splice(i, 1);
      }
    }

    const pad = state.pads.find(function (p) { return p.id === tower.padId; });
    if (pad) pad.towerId = null;
    state.towers.splice(idx, 1);

    addParticles(state, tower.x, tower.y, 14, "#b8a684", 30, 85, 2, 4.5, 0.5);
    addFloatingText(state, tower.x, tower.y - 20, "+" + refund + " ⚙️", "#f6c453", 14);
    DH.ENGINE.Audio.play("sell");
    return true;
  }

  function setBarricadeRally(state, towerId, x, y) {
    const tower = getTowerById(state, towerId);
    if (!tower) return false;
    const def = DH.DATA.TOWERS[tower.defId];
    if (!def.isBarricade) return false;

    const d = U.dist(tower.x, tower.y, x, y);
    let rx = x;
    let ry = y;
    if (d > def.range) {
      const ratio = def.range / d;
      rx = tower.x + (x - tower.x) * ratio;
      ry = tower.y + (y - tower.y) * ratio;
    }
    tower.rallyX = rx;
    tower.rallyY = ry;

    const offsets = [{ dx: -16, dy: -8 }, { dx: 16, dy: -6 }, { dx: 0, dy: 14 }];
    let slotIdx = 0;
    state.soldiers.forEach(function (s) {
      if (s.towerId === tower.id) {
        const off = offsets[slotIdx % offsets.length];
        slotIdx++;
        s.homeX = rx + off.dx;
        s.homeY = ry + off.dy;
        releaseEngagement(state, s);
      }
    });
    DH.ENGINE.Audio.play("click");
    return true;
  }

  function syncBarricadeSoldiers(state, tower, freshSpawn) {
    const def = DH.DATA.TOWERS[tower.defId];
    const m = state.mods;
    const maxHp = Math.round(def.soldierHp * m.barricadeHpMult);
    const offsets = [{ dx: -16, dy: -8 }, { dx: 16, dy: -6 }, { dx: 0, dy: 14 }];

    if (freshSpawn) {
      for (let i = 0; i < def.soldierCount; i++) {
        state.soldiers.push({
          id: "sol_" + U.nextId(),
          towerId: tower.id,
          isScout: false,
          isCompanionDog: false,
          slotIndex: i,
          x: tower.x, y: tower.y,
          homeX: tower.rallyX + offsets[i].dx,
          homeY: tower.rallyY + offsets[i].dy,
          hp: maxHp, maxHp: maxHp,
          damage: def.soldierDamage,
          attackRate: def.soldierAttackRate,
          armor: def.soldierArmor || 0,
          dodge: def.soldierDodge || 0,
          immuneInfection: !!def.immuneInfection,
          bonusScrapOnKill: def.bonusScrapOnKill || 0,
          style: tower.defId,
          alive: true, respawnTimer: 0,
          respawnTime: def.respawnTime * m.barricadeRespawnMult,
          lifeTimer: null, attackCooldown: 0.2,
          engagedEnemyId: null, outOfCombatTimer: 0,
          facing: 1, animPhase: Math.random() * Math.PI * 2, slashTimer: 0,
          attackAnimTimer: 0, hitAnimTimer: 0, hitDir: 1, isMoving: false,
          engageSide: 1, facingLockTimer: 0, jumpTimer: 0,
        });
      }
    } else {
      state.soldiers.forEach(function (s) {
        if (s.towerId === tower.id) {
          s.maxHp = maxHp; s.hp = maxHp;
          s.damage = def.soldierDamage;
          s.attackRate = def.soldierAttackRate;
          s.armor = def.soldierArmor || 0;
          s.dodge = def.soldierDodge || 0;
          s.immuneInfection = !!def.immuneInfection;
          s.bonusScrapOnKill = def.bonusScrapOnKill || 0;
          s.style = tower.defId;
          s.respawnTime = def.respawnTime * m.barricadeRespawnMult;
          if (!s.alive) { s.alive = true; s.respawnTimer = 0; s.x = tower.x; s.y = tower.y; }
        }
      });
    }
  }

  // ===== HERO & GLOBAL SKILLS =====
  function commandHeroMove(state, x, y) {
    const h = state.hero;
    if (!h.alive) return;
    const cx = U.clamp(x, 36, U.WIDTH - 36);
    const cy = U.clamp(y, 54, U.HEIGHT - 44);
    h.targetX = cx; h.targetY = cy;
    h.hasMoveOrder = true;
    h.homeX = cx; h.homeY = cy;
    h.scavengeTargetId = null;
    h.scavengeProgress = 0;
    releaseEngagement(state, h);
    if (Math.random() < 0.45) heroSay(state, U.pick(h.cfg.quotes.move));
    DH.ENGINE.Audio.play("click");
  }

  function commandHeroScavenge(state, spotId) {
    const h = state.hero;
    if (!h.alive) return false;
    const spot = state.scavengeSpots.find(function (s) { return s.id === spotId && !s.looted; });
    if (!spot) return false;
    h.targetX = spot.x; h.targetY = spot.y + 18;
    h.hasMoveOrder = true;
    h.homeX = spot.x; h.homeY = spot.y + 18;
    h.scavengeTargetId = spot.id;
    h.scavengeProgress = 0;
    h.scavengeDuration = h.cfg.scavengeTimeBase / h.cfg.scavengeSpeedMult;
    releaseEngagement(state, h);
    DH.ENGINE.Audio.play("click");
    // No free risk-less pre-wave looting! Starting a scavenge before Wave 1 immediately triggers Wave 1!
    if (state.waveIndex === 0) {
      startNextWave(state, false);
      heroSay(state, "Mist – das weckt die Beißer!");
      if (DH.UI.showAlert) {
        DH.UI.showAlert("🚗 Plünder-Alarm! Der Lärm am Wrack hat sofort WELLE 1 ausgelöst!", "horde", 3.6);
      }
    } else {
      heroSay(state, "Durchsuche das Wrack!");
    }
    return true;
  }

  function castHeroUltimate(state) {
    const h = state.hero;
    const cfg = h.cfg;
    const sk = h.skills || {};
    if (!h.alive || h.ultimateCooldown > 0) return false;

    const ultReduction = (sk.mich_ult || 0) * 6;
    h.ultimateCooldown = Math.max(10, (cfg.ultimateCooldown - ultReduction) * state.mods.heroUltCdMult);
    heroSay(state, U.pick(cfg.quotes.ultimate));
    DH.ENGINE.Audio.play("ultimate");

    if (h.heroId === "rick") {
      h.ultimateBuffTimer = 5.5;
      h.rapidShotsLeft = 6;
      h.rapidShotTimer = 0.05;
      h.rapidShotMode = "rick_pistol";
      const healAmt = Math.round(h.maxHp * 0.45);
      h.hp = Math.min(h.maxHp, h.hp + healAmt);
      addFloatingText(state, h.x, h.y - 36, "+" + healAmt + " HP", "#7ef27e", 13);
      state.soldiers.forEach(function (s) {
        if (s.alive && U.dist(h.x, h.y, s.x, s.y) <= 215) {
          s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.45));
        }
      });
      state.enemies.forEach(function (e) {
        if (e.alive && U.dist(h.x, h.y, e.x, e.y) <= 160) {
          e.slowTimer = Math.max(e.slowTimer, 3.0);
          e.slowFactor = Math.min(e.slowFactor, 0.55);
        }
      });
    } else if (h.heroId === "daryl") {
      h.rapidShotsLeft = 3;
      h.rapidShotTimer = 0.04;
      h.rapidShotMode = "daryl_explosive";
      h.ultimateBuffTimer = 3.0;
    } else if (h.heroId === "michonne") {
      h.ultimateBuffTimer = 5.5;
      const bladeMult = 1 + (sk.mich_blade || 0) * 0.28;
      const dmg = Math.round((cfg.meleeDamage + (h.level - 1) * cfg.meleeDmgPerLevel) * bladeMult * 2.4);
      state.enemies.forEach(function (e) {
        if (e.alive && U.dist(h.x, h.y, e.x, e.y) <= 130) {
          damageEnemy(state, e, dmg, "physical", 1.0, { source: "hero", crit: true });
          e.bleedDps = Math.max(e.bleedDps, 24);
          e.bleedTimer = Math.max(e.bleedTimer, 4.0);
        }
      });
      h.slashTimer = 0.35;
      h.attackAnimTimer = 0.34;
      DH.ENGINE.Audio.play("cleave");
    } else if (h.heroId === "negan") {
      h.ultimateBuffTimer = 5.5;
      state.neganTributeTimer = 6.0;
      setHeroStance(state, "melee");
      h.attackAnimTimer = 0.34;
      const batMult = 1 + (sk.neg_bat || 0) * 0.30;
      const shockRad = 155;
      const stunDur = 2.5 + (sk.neg_stun || 0) * 1.0;
      const dmg = Math.round((cfg.meleeDamage + (h.level - 1) * cfg.meleeDmgPerLevel) * batMult * 3.1);
      addShockwave(state, h.x, h.y - 4, shockRad, "#ff7832");
      state.enemies.forEach(function (e) {
        if (e.alive && U.dist(h.x, h.y, e.x, e.y) <= shockRad) {
          e.armor = Math.max(0, e.armor - 0.35);
          if (!e.def.isBoss) e.stunTimer = Math.max(e.stunTimer, stunDur);
          else { e.slowTimer = Math.max(e.slowTimer, stunDur); e.slowFactor = 0.5; }
          const blast = { x: h.x, y: h.y, force: 255 };
          damageEnemy(state, e, dmg, "explosive", 0.7, { source: "hero", crit: true, blast: blast });
          if (e.alive) applyBlastKnockback(state, e, h.x, h.y, 255);
        }
      });
      state.screenShake = Math.max(state.screenShake, 11);
      addDecal(state, h.x, h.y + 4, "scorch", 42);
      DH.ENGINE.Audio.play("baseball");
    }

    state.noiseRipples.push({
      x: h.x, y: h.y, radius: 14, maxRadius: 170,
      life: 0.55, maxLife: 0.55, color: cfg.accentColor || "rgba(246, 196, 83, 0.85)",
    });
    addParticles(state, h.x, h.y - 10, 24, cfg.accentColor || "#f6d465", 40, 150, 2.5, 5.5, 0.7);
    return true;
  }

  function castGlobalScouts(state, x, y) {
    if (state.skillCooldowns.scouts > 0) return false;
    const cfg = DH.DATA.GLOBAL_SKILLS.scouts;
    const count = cfg.count + state.mods.extraScoutCount;
    const maxHp = Math.round(cfg.hp * state.mods.scoutHpMult);
    const nearest = U.nearestPointOnPaths(state.paths, x, y);
    const sx = U.dist(x, y, nearest.x, nearest.y) < 95 ? nearest.x : x;
    const sy = U.dist(x, y, nearest.x, nearest.y) < 95 ? nearest.y : y;

    state.skillCooldowns.scouts = cfg.cooldown;
    // Fast, juicy Armored Survivor Pickup Truck drive-by drop-off!
    state.reinforceDrops.push({
      id: "drop_" + U.nextId(),
      x: U.WIDTH + 90,
      y: sy,
      startX: U.WIDTH + 90,
      stopX: U.clamp(sx + 42, 95, U.WIDTH - 70),
      dropX: sx,
      dropY: sy,
      phase: "arrive", // "arrive" (0.42s) -> "pause" (0.20s) -> "leave" (0.48s)
      timer: 0,
      dropped: false,
      count: count,
      maxHp: maxHp,
      cfg: cfg,
    });
    addFloatingText(state, sx, sy - 34, "🚚 VERSTÄRKUNG KOMMT!", "#c2f799", 13);
    DH.ENGINE.Audio.play("truck");
    return true;
  }

  function updateReinforceDrops(state, step) {
    for (let i = state.reinforceDrops.length - 1; i >= 0; i--) {
      const dr = state.reinforceDrops[i];
      dr.timer += step;

      if (dr.phase === "arrive") {
        const dur = 0.42;
        const t = U.clamp(dr.timer / dur, 0, 1);
        const ease = 1 - Math.pow(1 - t, 3); // Fast skid deceleration!
        dr.x = U.lerp(dr.startX, dr.stopX, ease);
        if (Math.random() < step * 28) {
          addParticles(state, dr.x + 28, dr.y + 10, 1, "#b8a88a", 15, 45, 3, 6, 0.35);
        }
        if (t >= 1) {
          dr.phase = "pause";
          dr.timer = 0;
          dr.dropped = true;
          state.screenShake = Math.max(state.screenShake, 2.5);
          // Scouts vault out of the pickup flatbed!
          for (let j = 0; j < dr.count; j++) {
            const ang = (Math.PI * 2 * j) / dr.count;
            const hx = dr.dropX + Math.cos(ang) * 18;
            const hy = dr.dropY + Math.sin(ang) * 13;
            state.soldiers.push({
              id: "sct_" + U.nextId(), towerId: null, isScout: true, isCompanionDog: false,
              x: dr.x - 16, y: dr.y,
              homeX: hx, homeY: hy,
              hp: dr.maxHp, maxHp: dr.maxHp, damage: dr.cfg.damage, attackRate: dr.cfg.attackRate,
              armor: dr.cfg.armor, dodge: 0.12, immuneInfection: true, bonusScrapOnKill: 0,
              style: state.mods.extraScoutCount >= 2 ? "scout_vet" : "scout", alive: true, respawnTimer: 0, respawnTime: 0, lifeTimer: dr.cfg.duration,
              attackCooldown: 0.15, engagedEnemyId: null, engageSide: 1, facingLockTimer: 0,
              outOfCombatTimer: 0, facing: -1, animPhase: Math.random() * Math.PI * 2,
              slashTimer: 0, attackAnimTimer: 0, hitAnimTimer: 0, hitDir: 1, isMoving: false,
              jumpTimer: 0.28,
            });
          }
          addParticles(state, dr.dropX, dr.dropY + 4, 16, "#cbb893", 30, 105, 3, 6, 0.45);
          addFloatingText(state, dr.dropX, dr.dropY - 28, "SPÄHER-TRUPP!", "#b5f28c", 13);
          DH.ENGINE.Audio.play("build");
        }
      } else if (dr.phase === "pause") {
        if (dr.timer >= 0.22) {
          dr.phase = "leave";
          dr.timer = 0;
        }
      } else if (dr.phase === "leave") {
        const dur = 0.48;
        const t = U.clamp(dr.timer / dur, 0, 1);
        const ease = t * t; // Quick reverse / peel-out back to Sanctuary!
        dr.x = U.lerp(dr.stopX, U.WIDTH + 110, ease);
        if (Math.random() < step * 24) {
          addParticles(state, dr.x - 24, dr.y + 8, 1, "#8c877d", 15, 45, 3, 6, 0.4);
        }
        if (t >= 1) {
          state.reinforceDrops.splice(i, 1);
        }
      }
    }
  }

  function castGlobalNapalm(state, x, y) {
    if (state.skillCooldowns.napalm > 0) return false;
    const cfg = DH.DATA.GLOBAL_SKILLS.napalm;
    state.skillCooldowns.napalm = Math.max(18, (cfg.cooldown - (state.mods.napalmCooldownReduction || 0)) * state.mods.napalmCooldownMult);
    const dmg = Math.round(cfg.impactDamage * state.mods.napalmDamageMult);

    addShockwave(state, x, y, cfg.radius * 1.25, "#ff7b24");
    addShockwave(state, x, y, cfg.radius * 0.72, "#fff29a");
    state.enemies.forEach(function (e) {
      if (!e.alive) return;
      if (U.dist(x, y, e.x, e.y) <= cfg.radius + e.def.radius) {
        const blast = { x: x, y: y, force: 315 };
        damageEnemy(state, e, dmg, "chem", 1.0, { source: "napalm", blast: blast });
        if (e.alive) {
          e.burnDps = Math.max(e.burnDps, cfg.burnDps);
          e.burnTimer = Math.max(e.burnTimer, cfg.burnDuration);
          applyBlastKnockback(state, e, x, y, 275);
        }
      }
    });

    state.zones.push({
      id: "zn_" + U.nextId(), type: "fire", x: x, y: y,
      radius: cfg.radius * 0.9, dps: cfg.burnDps, slow: 0.18,
      life: cfg.burnDuration, maxLife: cfg.burnDuration, tickTimer: 0,
    });
    addDecal(state, x, y, "scorch", cfg.radius * 0.65);

    addNoise(state, cfg.noise, x, y);
    state.screenShake = Math.max(state.screenShake, 11);
    addParticles(state, x, y, 42, "#ff7b29", 45, 195, 4, 9, 0.9);
    addParticles(state, x, y, 22, "#ffe066", 20, 120, 3, 7, 0.65);
    addFloatingText(state, x, y - 40, "NAPALM! +" + cfg.noise + " LÄRM", "#ff8d4d", 15);
    DH.ENGINE.Audio.play("napalm");
    return true;
  }

  // ===== DAMAGE & KILL PIPELINE =====
  function grantHeroXp(state, amount, save) {
    const h = state.hero;
    const cfg = h.cfg;
    if (h.level >= cfg.maxLevel) return;
    h.xp += Math.round(amount * state.mods.heroXpMult);
    let leveled = false;
    while (h.level < cfg.maxLevel && h.xp >= h.xpNext) {
      h.xp -= h.xpNext;
      h.level += 1;
      h.xpNext = DH.DATA.heroXpForLevel(h.level);
      const derived = DH.ENGINE.State.computeHeroDerivedStats(cfg, h.level, h.skills, state.mods);
      h.maxHp = derived.maxHp;
      h.hp = h.maxHp;
      h.armor = derived.armor;
      h.dodge = derived.dodge;
      leveled = true;
    }
    if (save && save.heroProgress) {
      save.heroProgress[h.heroId] = { level: h.level, xp: h.xp };
      if (leveled) {
        DH.ENGINE.State.writeSave(save);
        DH.ENGINE.State.syncHeroLiveStats(state, save);
      }
    }
    if (leveled) {
      addParticles(state, h.x, h.y - 12, 26, "#ffd859", 40, 145, 3, 6, 0.85);
      addFloatingText(state, h.x, h.y - 44, h.name.split(" ")[0].toUpperCase() + " LEVEL " + h.level + "! (+1 SKILL)", "#ffe066", 15);
      heroSay(state, U.pick(cfg.quotes.levelUp));
      DH.ENGINE.Audio.play("levelup");
      if (DH.UI.showAlert) {
        DH.UI.showAlert("⬆️ " + h.name + " erreicht Stufe " + h.level + "! +1 Skill-Punkt (Klick auf ⚡)!", "info", 3.4);
      }
    }
  }

  function damageEnemy(state, enemy, rawDmg, damageType, armorPierce, meta) {
    if (!enemy || !enemy.alive) return;
    let effArmor = enemy.armor;
    if (damageType === "chem") {
      effArmor = 0;
    } else if (armorPierce) {
      effArmor = effArmor * (1 - U.clamp(armorPierce, 0, 1));
    }
    let mult = 1 - effArmor;
    if (enemy.vulnTimer > 0) mult *= 1.25; // Distracted by Decoy Mast!
    if (isInNeganAura(state, enemy.x, enemy.y)) mult *= 1.15;

    const finalDmg = Math.max(1, Math.round(rawDmg * mult));
    enemy.hp -= finalDmg;
    enemy.hitFlash = 0.14;
    enemy.hitAnimTimer = 0.14;
    enemy.hitDir = (meta && meta.hitDir) || -enemy.facing;

    // Progressive Zombie Damage Stages (75% -> 1 arm lost, 50% -> 2 arms lost, 25% -> heavy damage/helmet off!)
    if (enemy.hp > 0 && !enemy.def.isTank) {
      const ratio = enemy.hp / enemy.maxHp;
      const newStage = ratio <= 0.25 ? 3 : ratio <= 0.50 ? 2 : ratio <= 0.75 ? 1 : 0;
      if (newStage > (enemy.damageStage || 0)) {
        const prev = enemy.damageStage || 0;
        enemy.damageStage = newStage;
        if (prev < 1 && newStage >= 1) {
          addGib(state, enemy.x, enemy.y, "arm", enemy.def.color);
          addParticles(state, enemy.x, enemy.y - 14, 7, "#8f1d1d", 25, 90, 2, 4, 0.45);
        }
        if (prev < 2 && newStage >= 2) {
          addGib(state, enemy.x, enemy.y, "arm", enemy.def.color);
          addParticles(state, enemy.x, enemy.y - 14, 8, "#8f1d1d", 25, 95, 2, 4.5, 0.45);
        }
        if (prev < 3 && newStage >= 3) {
          addGib(state, enemy.x, enemy.y, enemy.def.hasHelmet ? "helmet" : "bone", enemy.def.hasHelmet ? "#1d242e" : "#e5dfcc");
          addParticles(state, enemy.x, enemy.y - 16, 10, "#a82424", 30, 110, 2.5, 5, 0.5);
        }
      }
    }

    if (meta && meta.headshot) {
      state.stats.headshots += 1;
      addFloatingText(state, enemy.x, enemy.y - 24, "KOPFSCHUSS! -" + finalDmg, "#ff5c5c", 14);
      addParticles(state, enemy.x, enemy.y - 10, 12, "#c62828", 40, 120, 2, 4.5, 0.45);
    } else if (meta && meta.crit) {
      addFloatingText(state, enemy.x, enemy.y - 20, "KRIT! -" + finalDmg, "#ffba42", 12);
    }

    if (enemy.hp <= 0) killEnemy(state, enemy, meta);
  }

  function killEnemy(state, enemy, meta) {
    if (!enemy.alive) return;
    enemy.alive = false;
    releaseEnemyBlockers(state, enemy);
    state.stats.kills += 1;
    if (!enemy.isHordeBonus) {
      state.waveKilledEnemies += 1;
      if (enemy.waveNum) recordWaveEnemyResolved(state, enemy.waveNum, false);
    }

    // Spawn juicy Death Animation (Forward Collapse matching dead sprites OR Ballistic Blast Ragdoll Launch!)
    const blast = meta && meta.blast;
    const dying = {
      typeId: enemy.typeId,
      def: enemy.def,
      x: enemy.x,
      y: enemy.y,
      facing: enemy.facing,
      life: enemy.def.isBoss ? 1.55 : blast ? 1.55 : 1.05,
      maxLife: enemy.def.isBoss ? 1.55 : blast ? 1.55 : 1.05,
      fallDir: enemy.facing >= 0 ? 1 : -1, // Forward tumble matching lying-forward dead sprites!
      isBlastKill: false,
      vx: 0, vy: 0, z: enemy.knockZ || 0, vz: 0, rot: 0, vrot: 0, bounced: false,
    };

    if (blast && !enemy.def.isTank) {
      const dx = enemy.x - blast.x;
      const dy = enemy.y - blast.y;
      const d = Math.hypot(dx, dy) || 1;
      let nx = dx / d;
      let ny = dy / d;
      if (d < 8) {
        const ang = U.rand(0, Math.PI * 2);
        nx = Math.cos(ang);
        ny = Math.sin(ang);
      }
      const scale = enemy.def.isBoss ? 0.35 : 1.0;
      const f = (blast.force || 220) * scale;
      dying.isBlastKill = true;
      dying.vx = nx * f * U.rand(0.85, 1.25);
      dying.vy = ny * f * 0.62 * U.rand(0.85, 1.25);
      dying.z = Math.max(6, dying.z);
      dying.vz = f * U.rand(0.95, 1.32);
      dying.vrot = (nx >= 0 ? 1 : -1) * U.rand(9, 16);
      dying.facing = nx >= 0 ? 1 : -1;
      addParticles(state, enemy.x, enemy.y - 10, 6, "#ff8b2c", 35, 120, 2, 4.5, 0.42);
    }

    state.dyingEnemies.push(dying);
    if (state.dyingEnemies.length > 36) state.dyingEnemies.shift();

    let scrapGain = enemy.def.scrap;
    if (enemy.isHordeBonus) scrapGain = Math.round(scrapGain * 1.5);
    if (state.neganTributeTimer > 0) scrapGain = Math.round(scrapGain * 1.25);
    if (meta && meta.bonusScrap) scrapGain += meta.bonusScrap;
    if (meta && meta.source === "hero" && state.hero.cfg.bonusScrapOnKill) {
      scrapGain += state.hero.cfg.bonusScrapOnKill;
    }
    state.scrap += scrapGain;
    state.stats.scrapEarned += scrapGain;

    if (meta && meta.tower) meta.tower.kills += 1;
    if (meta && meta.source === "hero") state.hero.kills += 1;

    const heroNear = state.hero.alive && U.dist(state.hero.x, state.hero.y, enemy.x, enemy.y) <= 215;
    let xpGain = enemy.def.xp * (enemy.isHordeBonus ? 1.25 : 1.0);
    if (!(meta && meta.source === "hero") && !heroNear) xpGain *= 0.25;
    grantHeroXp(state, Math.max(1, Math.round(xpGain)), state._saveRef);

    addDecal(state, enemy.x, enemy.y + 3, enemy.def.explodesOnDeath ? "acid" : "blood", enemy.def.isBoss ? 24 : 11);
    addParticles(state, enemy.x, enemy.y - 6, enemy.def.isBoss ? 36 : 10, "#7c1f1f", 20, 95, 2, 5, 0.55);
    addFloatingText(state, enemy.x, enemy.y - 16, "+" + scrapGain + "⚙️", "#f6c453", 11);

    if (enemy.def.explodesOnDeath) {
      const r = enemy.def.deathExplosionRadius;
      const dmg = enemy.def.deathExplosionDamage;
      addParticles(state, enemy.x, enemy.y, 26, "#8bd63e", 35, 130, 3, 7, 0.7);
      addFloatingText(state, enemy.x, enemy.y - 30, "GIFT-EXPLOSION!", "#9ef048", 13);
      DH.ENGINE.Audio.play("acid");
      state.soldiers.forEach(function (s) {
        if (s.alive && U.dist(enemy.x, enemy.y, s.x, s.y) <= r) damageFriendly(state, s, dmg, false);
      });
      if (state.hero.alive && U.dist(enemy.x, enemy.y, state.hero.x, state.hero.y) <= r) {
        damageFriendly(state, state.hero, dmg * 0.75, true);
      }
    }
  }

  function damageFriendly(state, unit, rawDmg, isHero, attackerX) {
    if (!unit.alive) return;
    let dodge = unit.dodge || 0;
    if (isHero && unit.heroId === "michonne" && unit.ultimateBuffTimer > 0) dodge = 0.80;
    if (dodge > 0 && Math.random() < dodge) {
      addFloatingText(state, unit.x, unit.y - 20, "AUSGEWICHEN", "#d4ecff", 10);
      return;
    }
    let mult = 1 - (unit.armor || 0);
    if (isHero && unit.heroId === "rick" && unit.ultimateBuffTimer > 0) mult *= 0.5;
    const dmg = Math.max(1, Math.round(rawDmg * mult));
    unit.hp -= dmg;
    unit.outOfCombatTimer = 0;
    unit.hitAnimTimer = 0.16;
    if (typeof attackerX === "number") {
      unit.hitDir = unit.x >= attackerX ? 1 : -1;
    } else {
      unit.hitDir = -(unit.facing || 1);
    }
    addParticles(state, unit.x, unit.y - 14, 4, (unit.armor || 0) >= 0.35 ? "#ffd875" : "#c73434", 20, 65, 1.5, 3, 0.24);

    if (unit.hp <= 0) {
      unit.hp = 0;
      unit.alive = false;
      releaseEngagement(state, unit);
      addParticles(state, unit.x, unit.y, 12, "#a32626", 20, 80, 2, 4, 0.5);

      if (isHero) {
        unit.respawnTimer = unit.cfg.respawnTime;
        unit.respawnDuration = unit.cfg.respawnTime;
        unit.scavengeTargetId = null;
        unit.hasMoveOrder = false;
        DH.ENGINE.Audio.play("hero_ko");
        addFloatingText(state, unit.x, unit.y - 26, "💫 " + unit.name.split(" ")[0].toUpperCase() + " K.O.! (" + unit.cfg.respawnTime + "s)", "#ff6b6b", 15);
        if (DH.UI.showAlert) {
          DH.UI.showAlert("💫 " + unit.name + " ist K.O.! Kommt in " + unit.cfg.respawnTime + "s wieder auf die Beine!", "horde", 3.2);
        }
      } else if (!unit.isScout && !unit.isCompanionDog) {
        unit.respawnTimer = unit.respawnTime;
        const protectedByRick = isInHeroLeaderAura(state, unit.x, unit.y);
        if (!state.mods.preventBarricadeInfection && !unit.immuneInfection && !protectedByRick) {
          state.corpses.push({ id: "crp_" + U.nextId(), x: unit.x, y: unit.y, timer: 3.0, maxTimer: 3.0 });
          addFloatingText(state, unit.x, unit.y - 22, "INFIZIERT!", "#a5e650", 12);
        }
      } else if (unit.isCompanionDog) {
        unit.respawnTimer = unit.respawnTime;
        addFloatingText(state, unit.x, unit.y - 20, "DOG ZIEHT SICH ZURÜCK", "#ffd27d", 11);
      }
    }
  }

  // ===== FIXED-DT UPDATE LOOP =====
  function update(state, dt) {
    if (state.screen !== "playing" || state.paused) return;
    const step = dt * state.speed;
    state.time += step;

    if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 28);
    if (state.hordeFlash > 0) state.hordeFlash = Math.max(0, state.hordeFlash - dt * 1.4);
    if (state.noiseGraceTimer > 0) state.noiseGraceTimer = Math.max(0, state.noiseGraceTimer - step);
    if (state.frenzyTimer > 0) state.frenzyTimer = Math.max(0, state.frenzyTimer - step);
    if (state.ammoBuffTimer > 0) state.ammoBuffTimer = Math.max(0, state.ammoBuffTimer - step);
    if (state.neganTributeTimer > 0) state.neganTributeTimer = Math.max(0, state.neganTributeTimer - step);
    if (state.skillCooldowns.scouts > 0) state.skillCooldowns.scouts = Math.max(0, state.skillCooldowns.scouts - step);
    if (state.skillCooldowns.napalm > 0) state.skillCooldowns.napalm = Math.max(0, state.skillCooldowns.napalm - step);

    if (state.noise > 0) state.noise = Math.max(0, state.noise - 6.2 * step);

    state.scavengeSpots.forEach(function (s) {
      if (!s.looted) s.pulse += step * 3.2;
    });

    updateWaves(state, step);
    updateLaneBarriers(state, step);
    updateReinforceDrops(state, step);
    updateCorpses(state, step);
    updateHero(state, step);
    updateSoldiers(state, step);
    updateTowers(state, step);
    updateProjectiles(state, step);
    updateEnemyShots(state, step);
    updateZones(state, step);
    updateEnemies(state, step);
    updateEffects(state, step);
    checkOutcome(state);
  }

  function updateWaves(state, step) {
    for (let i = state.spawnQueue.length - 1; i >= 0; i--) {
      const item = state.spawnQueue[i];
      item.delay -= step;
      if (item.delay <= 0) {
        spawnEnemy(state, item.type, item.path, item.isHordeBonus, null, item.waveNum);
        if (!item.isHordeBonus) state.waveSpawnedEnemies += 1;
        state.spawnQueue.splice(i, 1);
      }
    }

    if (state.waveActive && state.spawnQueue.length === 0) {
      if (state.waveIndex < state.totalWaves) {
        if (state.waveIntermissionTimer <= 0) {
          state.waveIntermissionTimer = state.waveIntermissionMax;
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
      if (isInHeroLeaderAura(state, c.x, c.y)) {
        addFloatingText(state, c.x, c.y - 16, "VERHINDERT!", "#9ed478", 11);
        state.corpses.splice(i, 1);
        continue;
      }
      c.timer -= step;
      if (c.timer <= 0) {
        spawnEnemy(state, "turned", 0, false, { x: c.x, y: c.y });
        addParticles(state, c.x, c.y, 10, "#87c947", 15, 65, 2, 4.5, 0.5);
        addFloatingText(state, c.x, c.y - 20, "VERWANDELT!", "#b3ff66", 12);
        state.corpses.splice(i, 1);
      }
    }
  }

  function setHeroStance(state, newStance) {
    const h = state.hero;
    const cfg = h.cfg;
    if (!cfg.hasRanged) { h.combatStance = "melee"; return; }
    if (h.combatStance === newStance) return;
    h.combatStance = newStance;
    h.stanceSwapTimer = 0.28;
    addParticles(state, h.x + h.facing * 12, h.y - 22, 6, newStance === "melee" ? "#e6f4ff" : "#ffe066", 20, 70, 1.5, 3.2, 0.28);
    if (newStance === "melee") {
      DH.ENGINE.Audio.play("draw_blade");
    }
    if ((h.stanceLabelCd || 0) <= 0) {
      h.stanceLabelCd = 2.0;
      const lbl = newStance === "melee"
        ? (h.heroId === "rick" ? "🔪 MACHETE!" : h.heroId === "daryl" ? "🗡️ MESSER!" : "🏏 LUCILLE!")
        : (h.heroId === "rick" ? "🔫 COLT PYTHON" : h.heroId === "daryl" ? "🏹 ARMBRUST" : "🔫 PISTOLE");
      addFloatingText(state, h.x, h.y - 44, lbl, newStance === "melee" ? "#ff9e5e" : "#ffe485", 11);
    }
  }

  function updateHero(state, step) {
    const h = state.hero;
    const cfg = h.cfg;
    const sk = h.skills || {};

    if (h.speechTimer > 0) h.speechTimer = Math.max(0, h.speechTimer - step);
    if (h.muzzleTimer > 0) h.muzzleTimer = Math.max(0, h.muzzleTimer - step);
    if (h.slashTimer > 0) h.slashTimer = Math.max(0, h.slashTimer - step);
    if (h.attackAnimTimer > 0) h.attackAnimTimer = Math.max(0, h.attackAnimTimer - step);
    if (h.hitAnimTimer > 0) h.hitAnimTimer = Math.max(0, h.hitAnimTimer - step);
    if (h.facingLockTimer > 0) h.facingLockTimer = Math.max(0, h.facingLockTimer - step);
    if (h.stanceSwapTimer > 0) h.stanceSwapTimer = Math.max(0, h.stanceSwapTimer - step);
    if (h.meleeStanceHold > 0) h.meleeStanceHold = Math.max(0, h.meleeStanceHold - step);
    if (h.stanceLabelCd > 0) h.stanceLabelCd = Math.max(0, h.stanceLabelCd - step);
    if (h.ultimateCooldown > 0) h.ultimateCooldown = Math.max(0, h.ultimateCooldown - step);
    if (h.ultimateBuffTimer > 0) h.ultimateBuffTimer = Math.max(0, h.ultimateBuffTimer - step);
    if (h.autoSkillCooldown > 0) h.autoSkillCooldown = Math.max(0, h.autoSkillCooldown - step);
    if (h.attackCooldown > 0) h.attackCooldown = Math.max(0, h.attackCooldown - step);
    h.isMoving = false;

    if (!h.alive) {
      h.respawnTimer -= step;
      if (h.respawnTimer <= 0) {
        // Hero recovers RIGHT ON THE SPOT where they fell K.O. with a Second-Wind knockback pulse!
        h.alive = true;
        h.respawnTimer = 0;
        h.hp = h.maxHp;
        h.targetX = h.x; h.targetY = h.y;
        h.homeX = h.x; h.homeY = h.y;
        h.hasMoveOrder = false;
        addShockwave(state, h.x, h.y, 92, cfg.accentColor || "#ffd447");
        addParticles(state, h.x, h.y - 8, 24, cfg.accentColor || "#f6c453", 35, 130, 2.5, 5.5, 0.72);
        state.enemies.forEach(function (e) {
          if (e.alive && U.dist(h.x, h.y, e.x, e.y) <= 90) applyBlastKnockback(state, e, h.x, h.y, 155);
        });
        addFloatingText(state, h.x, h.y - 42, "⚡ WIEDER AUF DEN BEINEN!", "#ffe57a", 15);
        heroSay(state, "Ich bin noch nicht fertig!");
        DH.ENGINE.Audio.play("levelup");
      }
      return;
    }

    let engaged = getEnemyById(state, h.engagedEnemyId);
    if (!engaged) h.engagedEnemyId = null;

    // Single-Attribute Hero Skill Bonuses (1 bold, unmistakable stat per skill!)
    const moveSpd = cfg.moveSpeed + (sk.mich_step || 0) * 25;
    const rangedMult = 1 + (sk.rick_gun || 0) * 0.25 + (sk.daryl_bow || 0) * 0.25;
    const meleeMult = 1 + (sk.rick_blade || 0) * 0.30 + (sk.mich_blade || 0) * 0.28 + (sk.neg_bat || 0) * 0.30;
    const effRange = (cfg.rangedRange || 0) + (sk.daryl_range || 0) * 35;

    if (h.rapidShotsLeft > 0) {
      h.rapidShotTimer -= step;
      if (h.rapidShotTimer <= 0) {
        const range = (effRange || 200) + 60;
        const target = h.rapidShotMode === "daryl_explosive"
          ? findStrongestEnemyInRange(state, h.x, h.y, range)
          : findClosestEnemy(state, h.x, h.y, range);
        if (target) {
          const dmg = ((cfg.rangedDamage || 35) + (h.level - 1) * (cfg.rangedDmgPerLevel || 6)) * rangedMult;
          if (h.rapidShotMode === "daryl_explosive") {
            fireDarylExplosiveBolt(state, target, dmg * 2.7);
            h.rapidShotTimer = 0.22;
          } else {
            fireHeroBullet(state, target, dmg * 1.25, false);
            h.rapidShotTimer = 0.14;
          }
          h.rapidShotsLeft -= 1;
        } else {
          h.rapidShotsLeft = 0;
        }
      }
    }

    // Move to explicit player-commanded target ONLY while hasMoveOrder is active (prevents melee ping-pong!)
    if (h.hasMoveOrder) {
      const distToTarget = U.dist(h.x, h.y, h.targetX, h.targetY);
      if (distToTarget > 5) {
        const dx = (h.targetX - h.x) / distToTarget;
        const dy = (h.targetY - h.y) / distToTarget;
        const spd = moveSpd * (h.heroId === "michonne" && h.ultimateBuffTimer > 0 ? 1.35 : 1.0);
        const moveAmt = Math.min(distToTarget, spd * step);
        h.x += dx * moveAmt; h.y += dy * moveAmt;
        if (Math.abs(dx) > 0.15) h.facing = dx >= 0 ? 1 : -1;
        h.isMoving = true;
        h.animPhase += step * 8.8;
        if (Math.random() < step * 9) {
          addParticles(state, h.x - h.facing * 5, h.y + 5, 1, "#bfa989", 8, 26, 2.0, 3.8, 0.28);
        }
        return;
      } else {
        h.x = h.targetX;
        h.y = h.targetY;
        h.hasMoveOrder = false;
      }
    }

    // Active Scavenging with Rummage Animation Particles & SFX!
    if (h.scavengeTargetId) {
      const spot = state.scavengeSpots.find(function (s) { return s.id === h.scavengeTargetId && !s.looted; });
      if (!spot) {
        h.scavengeTargetId = null;
      } else {
        h.scavengeProgress += step;
        h.scavengeFxTimer = (h.scavengeFxTimer || 0) - step;
        h.facing = spot.x >= h.x ? 1 : -1;
        if (h.scavengeFxTimer <= 0) {
          h.scavengeFxTimer = 0.34;
          addParticles(state, spot.x + U.rand(-16, 16), spot.y - 6, 4, "#f6d465", 25, 80, 2, 4, 0.4);
          addParticles(state, spot.x + U.rand(-12, 12), spot.y, 2, "#cfc5b2", 15, 45, 2.5, 4.5, 0.35);
          DH.ENGINE.Audio.play("scavenge_tick");
        }
        if (h.scavengeProgress >= h.scavengeDuration) {
          completeScavenge(state, spot);
          h.scavengeTargetId = null;
          h.scavengeProgress = 0;
        }
        return;
      }
    }

    // Engage melee enemy with STICKY SIDE LOCK (fixes left-right oscillation 100%!)
    if (!engaged) {
      const engageRange = h.heroId === "michonne" || h.heroId === "negan" ? 90 : 68;
      const cand = findMeleeCandidate(state, h.homeX, h.homeY, engageRange);
      if (cand) {
        engaged = cand;
        h.engagedEnemyId = cand.id;
        // Lock engagement side ONCE so hero never flips sides mid-fight!
        h.engageSide = h.x >= cand.x ? 1 : -1;
        // Always stop the zombie immediately so it doesn't keep sliding past the hero!
        if (!cand.engagedBy) cand.engagedBy = h.id;
      }
    }

    if (engaged) {
      // Release leash if an un-blockable enemy (like Governor Tank) rolls too far past hero's post
      if (U.dist(h.homeX, h.homeY, engaged.x, engaged.y) > 125) {
        releaseEngagement(state, h);
        engaged = null;
      }
    }

    if (engaged) {
      h.outOfCombatTimer = 0;
      // Automatically switch ranged heroes (Rick -> Machete, Daryl -> Bowie Knife, Negan -> Lucille!) into melee stance!
      setHeroStance(state, "melee");
      h.meleeStanceHold = 0.9;
      const distToEnemy = U.dist(h.x, h.y, engaged.x, engaged.y);
      // Lock facing with cooldown so hero NEVER oscillates left-right!
      if (h.facingLockTimer <= 0 && Math.abs(engaged.x - h.x) > 10) {
        const wantFace = engaged.x >= h.x ? 1 : -1;
        if (wantFace !== h.facing) {
          h.facing = wantFace;
          h.facingLockTimer = 0.48;
        }
      }

      // Only walk if genuinely outside comfortable melee reach (> 36px); stand completely still inside <= 36px!
      if (distToEnemy > 36) {
        const desiredX = engaged.x + (h.engageSide || 1) * 24;
        const desiredY = engaged.y + 2;
        const d = U.dist(h.x, h.y, desiredX, desiredY);
        if (d > 6) {
          const mv = Math.min(d, moveSpd * step);
          h.x += ((desiredX - h.x) / d) * mv;
          h.y += ((desiredY - h.y) / d) * mv;
          h.isMoving = true;
          h.animPhase += step * 8.5;
        }
      }

      if (distToEnemy <= 44 && h.attackCooldown <= 0) {
        const rateMult = h.heroId === "michonne" && h.ultimateBuffTimer > 0 ? 2.0 : 1.0;
        h.attackCooldown = cfg.meleeRate / rateMult;
        h.meleeSwingCount += 1;
        h.slashTimer = 0.30;
        h.attackAnimTimer = 0.34;
        const dmg = Math.round((cfg.meleeDamage + (h.level - 1) * cfg.meleeDmgPerLevel) * meleeMult);
        addParticles(state, (h.x + engaged.x) * 0.5, (h.y + engaged.y) * 0.5 - 10, 5, "#e6d8b5", 20, 65, 2, 4, 0.28);

        if (h.heroId === "michonne" && h.autoSkillCooldown <= 0) {
          h.autoSkillCooldown = cfg.autoSkillCooldown;
          const spinRad = 76;
          state.enemies.forEach(function (e) {
            if (e.alive && U.dist(h.x, h.y, e.x, e.y) <= spinRad) {
              damageEnemy(state, e, dmg * 1.9, "physical", 0.75, { source: "hero", crit: true });
              e.bleedDps = Math.max(e.bleedDps, 18);
              e.bleedTimer = Math.max(e.bleedTimer, 3.2);
            }
          });
          heroSay(state, U.pick(cfg.quotes.skill));
          DH.ENGINE.Audio.play("cleave");
          return;
        }

        if (h.heroId === "negan" && h.autoSkillCooldown <= 0) {
          h.autoSkillCooldown = cfg.autoSkillCooldown;
          if (!engaged.def.isBoss) {
            engaged.pathDist = Math.max(0, engaged.pathDist - 58);
            engaged.stunTimer = Math.max(engaged.stunTimer, 1.8 + (sk.neg_stun || 0) * 1.0);
          }
          engaged.armor = Math.max(0, engaged.armor - 0.25);
          const hrBlast = { x: h.x, y: h.y, force: 235 };
          damageEnemy(state, engaged, dmg * 2.1, "physical", 0.65, { source: "hero", crit: true, blast: hrBlast });
          if (engaged.alive) applyBlastKnockback(state, engaged, h.x, h.y, 235);
          addShockwave(state, engaged.x, engaged.y - 6, 56, "#ffb547");
          heroSay(state, U.pick(cfg.quotes.skill));
          DH.ENGINE.Audio.play("baseball");
          state.screenShake = Math.max(state.screenShake, 5.5);
          return;
        }

        const cleaveN = cfg.cleaveEveryNth || 99;
        const shred = cfg.armorShredOnHit || 0;
        if (h.meleeSwingCount % cleaveN === 0) {
          let hits = 0;
          const maxTargets = h.heroId === "michonne" ? 2 : 3;
          state.enemies.forEach(function (e) {
            if (e.alive && hits < maxTargets && U.dist(h.x, h.y, e.x, e.y) <= (cfg.cleaveRadius || 48) + e.def.radius) {
              if (shred) e.armor = Math.max(0, e.armor - shred);
              const pierce = h.heroId === "michonne" && h.ultimateBuffTimer > 0 ? 1.0 : 0.35;
              damageEnemy(state, e, dmg * (h.heroId === "michonne" ? 1.1 : 1.45), "physical", pierce, { source: "hero" });
              e.bleedDps = Math.max(e.bleedDps, 12 + h.level * 2);
              e.bleedTimer = Math.max(e.bleedTimer, 3.0);
              hits++;
            }
          });
          addParticles(state, engaged.x, engaged.y - 6, 10, "#e53935", 35, 110, 2, 4.5, 0.38);
          DH.ENGINE.Audio.play(h.heroId === "negan" ? "baseball" : "cleave");
        } else {
          if (shred) engaged.armor = Math.max(0, engaged.armor - shred);
          damageEnemy(state, engaged, dmg, "physical", 0.25, { source: "hero" });
          DH.ENGINE.Audio.play(h.heroId === "negan" ? "baseball" : "slash");
        }
      }
      return;
    }

    // Return to home spot
    const dHome = U.dist(h.x, h.y, h.homeX, h.homeY);
    if (dHome > 6) {
      const mv = Math.min(dHome, moveSpd * 0.85 * step);
      h.x += ((h.homeX - h.x) / dHome) * mv;
      h.y += ((h.homeY - h.y) / dHome) * mv;
      h.isMoving = true;
      h.animPhase += step * 8;
    }

    h.outOfCombatTimer += step;
    if (h.outOfCombatTimer > 3.0 && h.hp < h.maxHp) {
      h.hp = Math.min(h.maxHp, h.hp + cfg.regenPerSec * step);
    }

    // Switch back to default weapon stance once melee hold expires!
    if (h.meleeStanceHold <= 0) {
      if (cfg.hasRanged && h.heroId !== "negan") setHeroStance(state, "ranged");
      else if (h.heroId === "negan" && h.muzzleTimer <= 0 && h.attackCooldown <= 0.2) setHeroStance(state, "melee");
    }

    if (cfg.hasRanged && h.attackCooldown <= 0) {
      const target = findClosestEnemy(state, h.x, h.y, effRange);
      if (target) {
        setHeroStance(state, "ranged");
        if (h.facingLockTimer <= 0 && Math.abs(target.x - h.x) > 10) {
          h.facing = target.x >= h.x ? 1 : -1;
          h.facingLockTimer = 0.25;
        }
        const baseDmg = Math.round((cfg.rangedDamage + (h.level - 1) * cfg.rangedDmgPerLevel) * rangedMult);
        if (h.heroId === "rick" && h.autoSkillCooldown <= 0) {
          h.autoSkillCooldown = cfg.autoSkillCooldown;
          h.attackCooldown = cfg.rangedRate;
          fireHeroBullet(state, target, baseDmg * cfg.headshotMultiplier, true);
          heroSay(state, U.pick(cfg.quotes.skill));
        } else if (h.heroId === "daryl" && h.autoSkillCooldown <= 0) {
          h.autoSkillCooldown = cfg.autoSkillCooldown;
          h.attackCooldown = cfg.rangedRate;
          fireDarylPoisonBolt(state, target, baseDmg * 1.6);
          heroSay(state, U.pick(cfg.quotes.skill));
        } else {
          h.attackCooldown = cfg.rangedRate;
          fireHeroBullet(state, target, baseDmg, false);
        }
      }
    }
  }

  function fireHeroBullet(state, target, dmg, isHeadshot) {
    const h = state.hero;
    const cfg = h.cfg;
    h.lastShotAngle = Math.atan2(target.y - h.y, target.x - h.x);
    h.muzzleTimer = 0.16;
    if (cfg.rangedStyle !== "bolt") {
      // Eject gleaming brass shell casing & subtle muzzle smoke
      state.particles.push({
        x: h.x + h.facing * 4, y: h.y - 22,
        vx: -h.facing * U.rand(26, 52), vy: U.rand(-68, -42),
        size: 2.2, color: "#f6cf59", life: 0.42, maxLife: 0.42, gravity: 240,
      });
    }
    if (cfg.rangedNoise > 0) {
      addNoise(state, isHeadshot ? cfg.rangedNoise * 1.4 : cfg.rangedNoise, h.x, h.y);
    }
    DH.ENGINE.Audio.play(isHeadshot ? "headshot" : cfg.rangedStyle === "bolt" ? "crossbow" : "revolver");

    let finalDmg = dmg;
    if (isHeadshot && !target.def.isBoss && target.hp <= target.maxHp * (cfg.headshotExecThreshold || 0.62)) {
      finalDmg = target.hp + 999;
    }

    state.projectiles.push({
      id: "pr_" + U.nextId(),
      x: h.x + Math.cos(h.lastShotAngle) * 14,
      y: h.y - 12 + Math.sin(h.lastShotAngle) * 10,
      tx: target.x, ty: target.y - 10,
      targetId: target.id,
      speed: 780,
      damage: finalDmg,
      damageType: "physical",
      armorPierce: isHeadshot ? 1.0 : cfg.rangedStyle === "bolt" ? 0.30 : 0.35,
      slowAmount: cfg.rangedSlow || 0,
      slowDuration: cfg.rangedSlow ? 2.2 : 0,
      bleedDps: cfg.rangedBleedDps || 0,
      bleedDuration: cfg.rangedBleedDps ? 3.0 : 0,
      style: isHeadshot ? "headshot" : cfg.rangedStyle || "revolver",
      source: "hero",
      isHeadshot: isHeadshot,
    });
  }

  function fireDarylPoisonBolt(state, target, dmg) {
    const h = state.hero;
    h.lastShotAngle = Math.atan2(target.y - h.y, target.x - h.x);
    DH.ENGINE.Audio.play("crossbow");
    state.projectiles.push({
      id: "pr_" + U.nextId(),
      x: h.x + Math.cos(h.lastShotAngle) * 14,
      y: h.y - 12,
      tx: target.x, ty: target.y - 10, targetId: target.id,
      speed: 740, damage: dmg, damageType: "chem", armorPierce: 1.0,
      splashRadius: 48, slowAmount: 0.42, slowDuration: 3.5,
      bleedDps: 24, bleedDuration: 4.0,
      style: "acid", source: "hero",
    });
  }

  function fireDarylExplosiveBolt(state, target, dmg) {
    const h = state.hero;
    h.lastShotAngle = Math.atan2(target.y - h.y, target.x - h.x);
    addNoise(state, 9, target.x, target.y);
    DH.ENGINE.Audio.play("crossbow");
    state.projectiles.push({
      id: "pr_" + U.nextId(),
      x: h.x, y: h.y - 12, tx: target.x, ty: target.y - 10, targetId: target.id,
      speed: 680, damage: dmg, damageType: "explosive", armorPierce: 0.65,
      splashRadius: 96, stunDuration: 1.2,
      style: "mortar", source: "hero",
    });
  }

  function completeScavenge(state, spot) {
    spot.looted = true;
    state.stats.scavenged += 1;
    const h = state.hero;
    const darylBonus = 1 + ((h.skills && h.skills.daryl_loot) || 0) * 0.25;
    const scrapReward = Math.round(spot.scrapReward * state.mods.scavengeRewardMult * (h.cfg.scavengeScrapMult || 1) * darylBonus);
    state.scrap += scrapReward;
    state.stats.scrapEarned += scrapReward;
    grantHeroXp(state, 25, state._saveRef);

    if (spot.bonusType === "cooldown") {
      h.ultimateCooldown = Math.max(0, h.ultimateCooldown - 12);
      state.skillCooldowns.scouts = Math.max(0, state.skillCooldowns.scouts - 12);
      state.skillCooldowns.napalm = Math.max(0, state.skillCooldowns.napalm - 12);
    } else if (spot.bonusType === "heal") {
      h.hp = h.maxHp;
      state.soldiers.forEach(function (s) { if (s.alive) s.hp = s.maxHp; });
    } else if (spot.bonusType === "ammo") {
      state.ammoBuffTimer = 15.0;
    }

    // Juicy Loot Fountain burst!
    addParticles(state, spot.x, spot.y - 8, 28, "#ffd447", 55, 165, 3, 6.5, 0.9);
    addParticles(state, spot.x, spot.y - 10, 12, "#fff3a6", 35, 120, 2.5, 5, 0.65);
    state.noiseRipples.push({
      x: spot.x, y: spot.y, radius: 12, maxRadius: 72,
      life: 0.48, maxLife: 0.48, color: "rgba(255, 214, 72, 0.85)",
    });
    addFloatingText(state, spot.x, spot.y - 26, "+" + scrapReward + "⚙️ GEPLÜNDERT!", "#ffe066", 15);
    heroSay(state, U.pick(h.cfg.quotes.scavenge));
    DH.ENGINE.Audio.play("scavenge");
    if (DH.UI.showAlert) {
      DH.UI.showAlert("🚗 " + spot.name + " geplündert: +" + scrapReward + " Schrott & " + spot.bonusText, "info", 3.5);
    }
  }

  // ===== SOLDIERS, SCOUTS & DARYL'S DOG =====
  function updateSoldiers(state, step) {
    for (let i = state.soldiers.length - 1; i >= 0; i--) {
      const s = state.soldiers[i];
      if (s.slashTimer > 0) s.slashTimer = Math.max(0, s.slashTimer - step);
      if (s.attackAnimTimer > 0) s.attackAnimTimer = Math.max(0, s.attackAnimTimer - step);
      if (s.hitAnimTimer > 0) s.hitAnimTimer = Math.max(0, s.hitAnimTimer - step);
      if (s.facingLockTimer > 0) s.facingLockTimer = Math.max(0, s.facingLockTimer - step);
      if (s.jumpTimer > 0) s.jumpTimer = Math.max(0, s.jumpTimer - step);
      if (s.attackCooldown > 0) s.attackCooldown = Math.max(0, s.attackCooldown - step);
      s.isMoving = false;

      if (s.isScout) {
        s.lifeTimer -= step;
        if (!s.alive || s.lifeTimer <= 0) {
          releaseEngagement(state, s);
          state.soldiers.splice(i, 1);
          continue;
        }
      }

      // Daryl's Companion Dog follows Daryl dynamically!
      if (s.isCompanionDog && state.hero.alive) {
        s.homeX = state.hero.x + (state.hero.facing > 0 ? 28 : -28);
        s.homeY = state.hero.y + 12;
      }

      if (!s.alive) {
        s.respawnTimer -= step;
        if (s.respawnTimer <= 0) {
          const tower = s.towerId ? getTowerById(state, s.towerId) : null;
          s.alive = true;
          s.hp = s.maxHp;
          s.x = s.isCompanionDog ? state.hero.x : tower ? tower.x : s.homeX;
          s.y = s.isCompanionDog ? state.hero.y : tower ? tower.y : s.homeY;
          s.engagedEnemyId = null;
          addParticles(state, s.x, s.y, 8, "#a6d48a", 15, 55, 2, 3.5, 0.4);
        }
        continue;
      }

      let engaged = getEnemyById(state, s.engagedEnemyId);
      if (!engaged) {
        s.engagedEnemyId = null;
        const cand = findMeleeCandidate(state, s.homeX, s.homeY, s.isCompanionDog ? 125 : 82);
        if (cand) {
          engaged = cand;
          s.engagedEnemyId = cand.id;
          s.engageSide = s.x >= cand.x ? 1 : -1;
          if (!cand.engagedBy) cand.engagedBy = s.id;
        }
      }

      if (engaged) {
        s.outOfCombatTimer = 0;
        const distToEnemy = U.dist(s.x, s.y, engaged.x, engaged.y);
        if (s.facingLockTimer <= 0 && Math.abs(engaged.x - s.x) > 10) {
          const want = engaged.x >= s.x ? 1 : -1;
          if (want !== s.facing) { s.facing = want; s.facingLockTimer = 0.45; }
        }
        if (distToEnemy > 34) {
          const desiredX = engaged.x + (s.engageSide || 1) * 22;
          const desiredY = engaged.y + ((s.slotIndex || 0) - 1) * 5;
          const d = U.dist(s.x, s.y, desiredX, desiredY);
          if (d > 6) {
            const spd = s.isCompanionDog ? 155 : 98;
            const mv = Math.min(d, spd * step);
            s.x += ((desiredX - s.x) / d) * mv;
            s.y += ((desiredY - s.y) / d) * mv;
            s.isMoving = true;
            s.animPhase += step * 8.5;
          }
        }

        if (distToEnemy <= 40 && s.attackCooldown <= 0) {
          const auraBuff = isInHeroLeaderAura(state, s.x, s.y);
          s.attackCooldown = s.attackRate / (auraBuff ? 1.2 : 1.0);
          s.slashTimer = 0.26;
          s.attackAnimTimer = 0.34;
          const dmg = Math.round(s.damage * (auraBuff ? 1.18 : 1.0));
          const tower = s.towerId ? getTowerById(state, s.towerId) : null;
          if (s.isCompanionDog) {
            engaged.bleedDps = Math.max(engaged.bleedDps, 10);
            engaged.bleedTimer = Math.max(engaged.bleedTimer, 2.5);
          }
          addParticles(state, (s.x + engaged.x) * 0.5, (s.y + engaged.y) * 0.5 - 10, 4, s.style === "riot_wall" ? "#9bd6ff" : "#e3d6b8", 18, 58, 1.8, 3.5, 0.24);
          damageEnemy(state, engaged, dmg, "physical", s.style === "scav_squad" ? 0.25 : 0.05, {
            tower: tower,
            source: s.isCompanionDog ? "hero" : null,
            bonusScrap: s.bonusScrapOnKill || 0,
            hitDir: s.facing,
          });
          DH.ENGINE.Audio.play("slash");
        }
      } else {
        const dHome = U.dist(s.x, s.y, s.homeX, s.homeY);
        if (dHome > 4) {
          const spd = s.isCompanionDog ? 148 : 96;
          const mv = Math.min(dHome, spd * step);
          s.x += ((s.homeX - s.x) / dHome) * mv;
          s.y += ((s.homeY - s.y) / dHome) * mv;
          if (Math.abs(s.homeX - s.x) > 4) s.facing = s.homeX >= s.x ? 1 : -1;
          s.isMoving = true;
          s.animPhase += step * 8;
        }
        s.outOfCombatTimer += step;
        if (s.outOfCombatTimer > 2.8 && s.hp < s.maxHp) {
          s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.10 * step);
        }
      }
    }
  }

  // ===== TOWERS (Build Anim + Smooth Turret Rotation + Tesla & Decoy!) =====
  function updateTowers(state, step) {
    for (let i = 0; i < state.towers.length; i++) {
      const t = state.towers[i];
      if (t.muzzleTimer > 0) t.muzzleTimer = Math.max(0, t.muzzleTimer - step);
      if (t.upgradeAnimTimer > 0) t.upgradeAnimTimer = Math.max(0, t.upgradeAnimTimer - step);

      // Tower Construction Animation (0.85s build scaffold + dust puffs!)
      if (t.buildTimer > 0) {
        t.buildTimer = Math.max(0, t.buildTimer - step);
        if (Math.random() < step * 14) {
          addParticles(state, t.x + U.rand(-20, 20), t.y + U.rand(-12, 8), 1, "#d9c298", 12, 48, 2.5, 5, 0.35);
        }
        if (t.buildTimer === 0) {
          addParticles(state, t.x, t.y - 6, 14, "#ffe082", 25, 95, 2.5, 5, 0.5);
          DH.ENGINE.Audio.play("click");
        }
        continue;
      }

      const eff = getEffectiveTowerStats(state, t);
      if (eff.def.isBarricade) continue;

      // Track lead target smoothly with horizontal deadzone so tower never flips erratically
      const target = findFirstEnemyInRange(state, t.x, t.y, eff.range);
      if (target) {
        t.aimAngle = Math.atan2(target.y - 10 - (t.y - 26), target.x - t.x);
        const diff = Math.atan2(Math.sin(t.aimAngle - t.visualAngle), Math.cos(t.aimAngle - t.visualAngle));
        t.visualAngle += diff * Math.min(1, step * 12);
        if (Math.abs(target.x - t.x) > 14) {
          t.facing = target.x >= t.x ? 1 : -1;
        }
      }

      if (t.cooldown > 0) {
        t.cooldown -= step;
        continue;
      }

      if (!target) continue;

      t.cooldown = eff.fireRate;
      t.aimAngle = Math.atan2(target.y - 10 - (t.y - 26), target.x - t.x);
      t.visualAngle = t.aimAngle;
      if (Math.abs(target.x - t.x) > 10) t.facing = target.x >= t.x ? 1 : -1;
      t.muzzleTimer = 0.19;

      // Directional weapon smoke/flame particles & ejecting brass shell casings!
      const fireX = t.x + Math.cos(t.aimAngle) * 18;
      const fireY = t.y - 28 + Math.sin(t.aimAngle) * 8;
      if (eff.def.projectileStyle === "flame") {
        for (let fp = 0; fp < 6; fp++) {
          const sp = U.rand(90, 175);
          const da = t.aimAngle + U.rand(-0.22, 0.22);
          state.particles.push({
            x: fireX, y: fireY, vx: Math.cos(da) * sp, vy: Math.sin(da) * sp,
            size: U.rand(3.5, 7), color: fp % 2 === 0 ? "#ff7b1c" : "#ffe052",
            life: 0.28, maxLife: 0.28, gravity: -20,
          });
        }
      } else if (eff.def.baseType === "artillery" || eff.def.id === "sniper_nest") {
        addParticles(state, fireX, fireY, 5, "#d8d4ca", 18, 55, 3, 6, 0.35);
      }
      if (eff.def.projectileStyle === "bullet" || eff.def.projectileStyle === "sniper" || eff.def.projectileStyle === "minigun") {
        state.particles.push({
          x: t.x + (t.facing || 1) * 5, y: t.y - 34,
          vx: -(t.facing || 1) * U.rand(24, 54), vy: U.rand(-72, -40),
          size: eff.def.projectileStyle === "sniper" ? 2.6 : 2.0,
          color: "#f7d460", life: 0.45, maxLife: 0.45, gravity: 250,
        });
      }

      // Special 1: Tesla Coil Chain Lightning!
      if (eff.def.isChainLightning) {
        addNoise(state, eff.noise, t.x, t.y);
        DH.ENGINE.Audio.play("tesla");
        fireChainLightning(state, t, target, eff);
        continue;
      }

      // Special 2: Decoy Mast Sonic Pulse!
      if (eff.def.isDecoyPulse) {
        DH.ENGINE.Audio.play("decoy");
        state.noiseRipples.push({
          x: t.x, y: t.y - 16, radius: 14, maxRadius: eff.range,
          life: 0.6, maxLife: 0.6, color: "rgba(96, 212, 255, 0.75)",
        });
        state.enemies.forEach(function (e) {
          if (!e.alive) return;
          if (U.dist(t.x, t.y, e.x, e.y) <= eff.range) {
            e.slowFactor = Math.min(e.slowFactor, 1 - eff.def.slowAmount);
            e.slowTimer = Math.max(e.slowTimer, eff.def.slowDuration);
            e.vulnTimer = Math.max(e.vulnTimer, eff.def.slowDuration);
            damageEnemy(state, e, eff.damage, "chem", 1.0, { tower: t });
          }
        });
        continue;
      }

      addNoise(state, eff.noise, t.x, t.y);

      const style = eff.def.projectileStyle;
      if (style === "bolt") DH.ENGINE.Audio.play("crossbow");
      else if (style === "sniper") DH.ENGINE.Audio.play("sniper");
      else if (style === "minigun") DH.ENGINE.Audio.play("minigun");
      else if (style === "shell" || style === "mortar") DH.ENGINE.Audio.play("mortar");
      else if (style === "molotov" || style === "flame") DH.ENGINE.Audio.play("molotov");
      else if (style === "acid") DH.ENGINE.Audio.play("acid");
      else if (style === "trap") DH.ENGINE.Audio.play("build");
      else DH.ENGINE.Audio.play("rifle");

      const isArc = style === "shell" || style === "mortar" || style === "molotov" || style === "acid" || style === "trap";
      const totalDist = Math.max(20, U.dist(t.x, t.y - 22, target.x, target.y - 10));
      state.projectiles.push({
        id: "pr_" + U.nextId(),
        x: t.x + Math.cos(t.aimAngle) * 14,
        y: t.y - 22 + Math.sin(t.aimAngle) * 8,
        startX: t.x, startY: t.y - 22,
        tx: target.x, ty: target.y - 10,
        targetId: isArc ? null : target.id,
        speed: eff.def.projectileSpeed || 520,
        isArc: isArc, progress: 0,
        flightTime: totalDist / (eff.def.projectileSpeed || 320),
        arcHeight: isArc ? U.clamp(totalDist * 0.28, 32, 92) : 0,
        damage: eff.damage,
        damageType: eff.def.damageType || "physical",
        armorPierce: eff.def.armorPierce || 0,
        splashRadius: eff.splashRadius,
        burnDps: eff.burnDps, burnDuration: eff.def.burnDuration || 0,
        bleedDps: eff.def.bleedDps || 0, bleedDuration: eff.def.bleedDuration || 0,
        slowAmount: eff.def.slowAmount || 0, slowDuration: eff.def.slowDuration || 0,
        stunDuration: eff.def.stunDuration || 0,
        armorShred: eff.def.armorShred || 0,
        critChance: eff.def.critChance || 0,
        headshotChance: eff.def.headshotChance || 0,
        leavesZone: eff.def.leavesZone || null,
        zoneDuration: eff.def.zoneDuration || 0,
        zoneDps: eff.def.zoneDps ? eff.def.zoneDps * state.mods.chemDotMult : 0,
        zoneSlow: eff.def.zoneSlow || 0,
        style: style,
        towerTier: eff.def.tier || 1,
        tower: t,
      });
    }
  }

  function fireChainLightning(state, tower, firstTarget, eff) {
    const def = eff.def;
    const hitIds = {};
    const chainPts = [{ x: tower.x, y: tower.y - 34 }];
    let cur = firstTarget;
    let dmg = eff.damage;

    for (let jump = 0; jump < (def.chainCount || 4) && cur; jump++) {
      hitIds[cur.id] = true;
      chainPts.push({ x: cur.x, y: cur.y - 12 });
      if (!cur.def.isBoss && def.stunDuration) cur.stunTimer = Math.max(cur.stunTimer, def.stunDuration);
      if (def.slowAmount) {
        cur.slowFactor = Math.min(cur.slowFactor, 1 - def.slowAmount);
        cur.slowTimer = Math.max(cur.slowTimer, def.slowDuration || 2.0);
      }
      damageEnemy(state, cur, dmg, "chem", 1.0, { tower: tower });
      addParticles(state, cur.x, cur.y - 10, 6, "#7ce8ff", 25, 90, 1.5, 3.5, 0.25);

      // Find next nearest unhit enemy
      let next = null;
      let bestD = def.chainRange || 105;
      for (let i = 0; i < state.enemies.length; i++) {
        const cand = state.enemies[i];
        if (!cand.alive || hitIds[cand.id]) continue;
        const d = U.dist(cur.x, cur.y, cand.x, cand.y);
        if (d < bestD) { bestD = d; next = cand; }
      }
      cur = next;
      dmg *= 0.85;
    }

    state.lightningArcs.push({ points: chainPts, life: 0.26, maxLife: 0.26 });
  }

  // ===== PROJECTILES & ENEMY SHOTS =====
  function updateProjectiles(state, step) {
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      if (p.isArc) {
        p.progress += step / Math.max(0.12, p.flightTime);
        if (p.progress >= 1) {
          impactProjectile(state, p, p.tx, p.ty, null);
          state.projectiles.splice(i, 1);
          continue;
        }
        p.x = U.lerp(p.startX, p.tx, p.progress);
        p.y = U.lerp(p.startY, p.ty, p.progress) - Math.sin(p.progress * Math.PI) * p.arcHeight;
      } else {
        const target = getEnemyById(state, p.targetId);
        if (target) { p.tx = target.x; p.ty = target.y - 10; }
        const d = U.dist(p.x, p.y, p.tx, p.ty);
        const mv = p.speed * step;
        if (d <= mv + 6) {
          impactProjectile(state, p, p.tx, p.ty, target);
          state.projectiles.splice(i, 1);
          continue;
        }
        p.x += ((p.tx - p.x) / d) * mv;
        p.y += ((p.ty - p.y) / d) * mv;
      }
    }
  }

  function impactProjectile(state, p, ix, iy, directTarget) {
    // Compute concussive AoE blast force so explosions visibly send zombies flying!
    let blastForce = 0;
    if (p.splashRadius && p.splashRadius > 0) {
      if (p.style === "mortar") blastForce = 265;
      else if (p.style === "shell") blastForce = 210;
      else if (p.style === "molotov" || p.style === "flame" || p.style === "acid") blastForce = 125;
      else blastForce = 155;
    }

    const applyEffectsTo = function (e, dmgMult, distRatio) {
      let dmg = p.damage * (dmgMult || 1);
      let isCrit = false;
      let isHeadshot = !!p.isHeadshot;

      if (p.headshotChance && Math.random() < p.headshotChance) {
        isHeadshot = true;
        dmg = e.def.isBoss ? dmg * 2.1 : e.hp + 999;
        DH.ENGINE.Audio.play("headshot");
      } else if (p.critChance && Math.random() < p.critChance) {
        isCrit = true;
        dmg *= 1.85;
      }

      if (p.armorShred) e.armor = Math.max(0, e.armor - p.armorShred);
      if (p.burnDps && p.burnDuration) {
        e.burnDps = Math.max(e.burnDps, p.burnDps);
        e.burnTimer = Math.max(e.burnTimer, p.burnDuration);
      }
      if (p.bleedDps && p.bleedDuration) {
        e.bleedDps = Math.max(e.bleedDps, p.bleedDps);
        e.bleedTimer = Math.max(e.bleedTimer, p.bleedDuration);
      }
      if (p.slowAmount && p.slowDuration) {
        e.slowFactor = Math.min(e.slowFactor, 1 - p.slowAmount);
        e.slowTimer = Math.max(e.slowTimer, p.slowDuration);
      }
      if (p.stunDuration && !e.def.isBoss) {
        e.stunTimer = Math.max(e.stunTimer, p.stunDuration);
      }

      const effForce = blastForce > 0 ? blastForce * (1.15 - (distRatio || 0) * 0.4) : 0;
      const blastMeta = effForce >= 110 ? { x: ix, y: iy, force: effForce } : null;

      damageEnemy(state, e, dmg, p.damageType, p.armorPierce, {
        tower: p.tower, source: p.source, crit: isCrit, headshot: isHeadshot, blast: blastMeta,
      });

      // Launch surviving zombies into the air on heavy AoE hits!
      if (e.alive && effForce >= 145) {
        applyBlastKnockback(state, e, ix, iy, effForce);
      }
    };

    if (p.splashRadius && p.splashRadius > 0) {
      state.enemies.forEach(function (e) {
        if (!e.alive) return;
        const d = U.dist(ix, iy, e.x, e.y);
        if (d <= p.splashRadius + e.def.radius) {
          applyEffectsTo(e, d < p.splashRadius * 0.45 ? 1.0 : 0.78, U.clamp(d / Math.max(1, p.splashRadius), 0, 1));
        }
      });

      if (p.style === "shell" || p.style === "mortar") {
        DH.ENGINE.Audio.play("explosion");
        addShockwave(state, ix, iy, p.splashRadius * 1.15, p.style === "mortar" ? "#ff922e" : "#ffd25a");
        if (p.style === "mortar") addShockwave(state, ix, iy, p.splashRadius * 0.65, "#fff4ad");
        addDecal(state, ix, iy + 6, "scorch", p.style === "mortar" ? 30 : 18);
        addParticles(state, ix, iy, p.style === "mortar" ? 32 : 18, "#ff8c2b", 45, 175, 3, 7.5, 0.68);
        addParticles(state, ix, iy, 12, "#55504a", 20, 85, 4, 8.5, 0.85);
        state.screenShake = Math.max(state.screenShake, p.style === "mortar" ? 7.5 : 4.5);
      } else if (p.style === "molotov" || p.style === "flame") {
        addShockwave(state, ix, iy, p.splashRadius * 0.9, "#ff7b24");
        addParticles(state, ix, iy, 16, "#ff6d1f", 25, 105, 3, 6.5, 0.55);
      } else if (p.style === "acid") {
        addShockwave(state, ix, iy, p.splashRadius * 0.85, "#9eff42");
        addParticles(state, ix, iy, 18, "#8de639", 25, 100, 3, 6.5, 0.6);
      } else if (p.style === "trap") {
        addParticles(state, ix, iy, 10, "#b8c7d4", 20, 75, 2, 4, 0.4);
      } else {
        addParticles(state, ix, iy, 6, "#ffd26e", 20, 70, 1.5, 3, 0.25);
      }
    } else if (directTarget && directTarget.alive) {
      applyEffectsTo(directTarget, 1.0);
      addParticles(state, ix, iy, 5, "#d84339", 20, 75, 1.5, 3.5, 0.28);
    }

    if (p.leavesZone) {
      const zx = ix;
      const zy = iy + 8;
      const zRad = Math.max(46, (p.splashRadius || 56) * 0.78);
      const isWireType = function (tp) { return tp === "wire" || tp === "wire_2" || tp === "wire_3"; };
      const wireRank = function (tp) { return tp === "wire_3" ? 3 : tp === "wire_2" ? 2 : 1; };
      const existing = state.zones.find(function (z) {
        const sameFamily = z.type === p.leavesZone || (isWireType(z.type) && isWireType(p.leavesZone));
        return sameFamily && U.dist(z.x, z.y, zx, zy) <= 44;
      });
      if (existing) {
        if (isWireType(p.leavesZone) && wireRank(p.leavesZone) > wireRank(existing.type)) {
          existing.type = p.leavesZone;
        }
        existing.life = Math.max(existing.life, p.zoneDuration || 3.5);
        existing.maxLife = Math.max(existing.maxLife, p.zoneDuration || 3.5);
        existing.dps = Math.max(existing.dps, p.zoneDps || 18);
        existing.slow = Math.max(existing.slow || 0, p.zoneSlow || 0);
        existing.radius = Math.max(existing.radius, zRad);
      } else {
        state.zones.push({
          id: "zn_" + U.nextId(), type: p.leavesZone, x: zx, y: zy,
          radius: zRad, dps: p.zoneDps || 18, slow: p.zoneSlow || 0,
          life: p.zoneDuration || 3.5, maxLife: p.zoneDuration || 3.5, tickTimer: 0,
        });
      }
    }
  }

  function updateEnemyShots(state, step) {
    for (let i = state.enemyShots.length - 1; i >= 0; i--) {
      const es = state.enemyShots[i];
      es.life -= step;
      if (es.life <= 0) state.enemyShots.splice(i, 1);
    }
  }

  function updateZones(state, step) {
    for (let i = state.zones.length - 1; i >= 0; i--) {
      const z = state.zones[i];
      z.life -= step;
      if (z.life <= 0) { state.zones.splice(i, 1); continue; }
      z.tickTimer -= step;
      if (z.tickTimer <= 0) {
        z.tickTimer = 0.35;
        state.enemies.forEach(function (e) {
          if (!e.alive) return;
          if (U.dist(z.x, z.y, e.x, e.y) <= z.radius + e.def.radius * 0.6) {
            if (z.dps > 0) {
              damageEnemy(state, e, z.dps * 0.35, z.type === "nails" ? "physical" : "chem", 0.3);
            }
            if (z.slow > 0) {
              e.slowFactor = Math.min(e.slowFactor, 1 - z.slow);
              e.slowTimer = Math.max(e.slowTimer, 0.55);
            }
          }
        });
      }
    }
  }

  // ===== ENEMIES (incl. Saviors, Whisperers, Boss Summons & Governor Tank!) =====
  function updateEnemies(state, step) {
    // Collect active Whisperers for horde speed-aura
    const whisperers = [];
    for (let w = 0; w < state.enemies.length; w++) {
      if (state.enemies[w].alive && state.enemies[w].def.isWhisperer) whisperers.push(state.enemies[w]);
    }

    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (!e.alive) { state.enemies.splice(i, 1); continue; }

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - step);
      if (e.attackAnimTimer > 0) e.attackAnimTimer = Math.max(0, e.attackAnimTimer - step);
      if (e.hitAnimTimer > 0) e.hitAnimTimer = Math.max(0, e.hitAnimTimer - step);
      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - step);
      if (e.vulnTimer > 0) e.vulnTimer = Math.max(0, e.vulnTimer - step);
      e.isMoving = false;

      if (e.burnTimer > 0) {
        e.burnTimer -= step;
        e.hp -= e.burnDps * step;
        if (Math.random() < step * 6) addParticles(state, e.x, e.y - 10, 1, "#ff7824", 8, 28, 2, 4, 0.3);
        if (e.hp > 0 && !e.def.isTank) {
          const r = e.hp / e.maxHp;
          const stg = r <= 0.25 ? 3 : r <= 0.5 ? 2 : r <= 0.75 ? 1 : 0;
          if (stg > e.damageStage) {
            e.damageStage = stg;
            addGib(state, e.x, e.y, stg === 3 && e.def.hasHelmet ? "helmet" : "arm", e.def.color);
          }
        }
        if (e.hp <= 0) { killEnemy(state, e); state.enemies.splice(i, 1); continue; }
      }
      if (e.bleedTimer > 0) {
        e.bleedTimer -= step;
        e.hp -= e.bleedDps * step;
        if (e.hp > 0 && !e.def.isTank) {
          const r = e.hp / e.maxHp;
          const stg = r <= 0.25 ? 3 : r <= 0.5 ? 2 : r <= 0.75 ? 1 : 0;
          if (stg > e.damageStage) {
            e.damageStage = stg;
            addGib(state, e.x, e.y, stg === 3 && e.def.hasHelmet ? "helmet" : "arm", e.def.color);
          }
        }
        if (e.hp <= 0) { killEnemy(state, e); state.enemies.splice(i, 1); continue; }
      }

      if (e.slowTimer > 0) {
        e.slowTimer -= step;
        if (e.slowTimer <= 0) e.slowFactor = 1;
      }

      // Airborne AoE Explosion Knockback Physics (z-arc + horizontal blast flight!)
      if (e.knockZ > 0 || Math.abs(e.knockVz || 0) > 1) {
        e.knockZ = (e.knockZ || 0) + (e.knockVz || 0) * step;
        e.knockVz = (e.knockVz || 0) - 680 * step;
        e.x = U.clamp(e.x + (e.knockVx || 0) * step, 14, U.WIDTH - 24);
        e.y = U.clamp(e.y + (e.knockVy || 0) * step, 40, U.HEIGHT - 28);
        e.knockVx *= Math.max(0, 1 - 2.6 * step);
        e.knockVy *= Math.max(0, 1 - 2.6 * step);
        if (e.knockZ <= 0) {
          e.knockZ = 0; e.knockVz = 0; e.knockVx = 0; e.knockVy = 0; e.airSpin = 0;
          addParticles(state, e.x, e.y + 4, 5, "#b8aa90", 15, 55, 2, 4, 0.3);
        } else {
          if (e.stunTimer > 0) e.stunTimer -= step;
          continue;
        }
      }

      if (e.stunTimer > 0) { e.stunTimer -= step; continue; }

      // Boss Barn Alpha Summons!
      if (e.def.summonType && e.def.summonInterval) {
        e.summonTimer -= step;
        if (e.summonTimer <= 0) {
          e.summonTimer = e.def.summonInterval;
          for (let sm = 0; sm < (e.def.summonCount || 2); sm++) {
            spawnEnemy(state, e.def.summonType, e.pathIndex, false, {
              x: e.x + U.rand(-18, 18), y: e.y + U.rand(-12, 12), pathDist: Math.max(0, e.pathDist - 12),
            });
          }
          addFloatingText(state, e.x, e.y - 44, "HERDEN-RUF!", "#ff8080", 14);
          DH.ENGINE.Audio.play("horde");
        }
      }

      // Enemy Ranged Fire (Savior Raiders & Governor Tank!)
      if (e.def.rangedAttackRange) {
        e.rangedCooldown -= step;
        if (e.rangedCooldown <= 0) {
          const targetUnit = findClosestFriendly(state, e.x, e.y, e.def.rangedAttackRange);
          if (targetUnit) {
            e.rangedCooldown = e.def.rangedCooldown;
            state.enemyShots.push({
              x1: e.x, y1: e.y - 14, x2: targetUnit.unit.x, y2: targetUnit.unit.y - 10,
              isTank: !!e.def.isTank, life: 0.22, maxLife: 0.22,
            });
            damageFriendly(state, targetUnit.unit, e.def.rangedDamage, targetUnit.isHero);
            if (e.def.isTank) {
              addParticles(state, targetUnit.unit.x, targetUnit.unit.y, 12, "#ff9033", 20, 85, 2.5, 5, 0.45);
              DH.ENGINE.Audio.play("explosion");
            } else {
              DH.ENGINE.Audio.play("rifle");
            }
          }
        }
      }

      // Validate blocker
      let blocker = null;
      let blockerIsHero = false;
      if (e.engagedBy) {
        if (e.engagedBy === state.hero.id && state.hero.alive && state.hero.engagedEnemyId === e.id) {
          blocker = state.hero; blockerIsHero = true;
        } else {
          for (let s = 0; s < state.soldiers.length; s++) {
            if (state.soldiers[s].id === e.engagedBy && state.soldiers[s].alive && state.soldiers[s].engagedEnemyId === e.id) {
              blocker = state.soldiers[s]; break;
            }
          }
        }
        if (!blocker) e.engagedBy = null;
      }

      if (blocker) {
        if (Math.abs(blocker.x - e.x) > 8) e.facing = blocker.x >= e.x ? 1 : -1;
        if (e.attackCooldown <= 0 && U.dist(e.x, e.y, blocker.x, blocker.y) <= 40) {
          e.attackCooldown = e.def.attackRate;
          e.attackAnimTimer = 0.32;
          if (e.def.cleaveRadius) {
            state.soldiers.forEach(function (sol) {
              if (sol.alive && U.dist(e.x, e.y, sol.x, sol.y) <= e.def.cleaveRadius) {
                damageFriendly(state, sol, e.def.damage, false, e.x);
              }
            });
            if (state.hero.alive && U.dist(e.x, e.y, state.hero.x, state.hero.y) <= e.def.cleaveRadius) {
              damageFriendly(state, state.hero, e.def.damage, true, e.x);
            }
            state.screenShake = Math.max(state.screenShake, 4);
          } else {
            damageFriendly(state, blocker, e.def.damage, blockerIsHero, e.x);
          }
        }
        continue;
      }

      // Advance along path
      const pathData = state.paths[e.pathIndex] || state.paths[0];
      let slowEff = e.slowFactor;
      if (e.def.isWhisperer && e.hp > e.maxHp * 0.5) slowEff = 1.0;
      let speedMult = state.frenzyTimer > 0 ? 1.12 : 1.0;
      if (isInNeganAura(state, e.x, e.y)) speedMult *= 0.85;
      for (let w = 0; w < whisperers.length; w++) {
        if (whisperers[w].id !== e.id && U.dist(e.x, e.y, whisperers[w].x, whisperers[w].y) <= 110) {
          speedMult *= 1.14; break;
        }
      }

      const diffSpeed = (state.diffCfg && state.diffCfg.speedMult) || 1.0;
      const moveSpeed = e.def.speed * slowEff * speedMult * diffSpeed;
      e.pathDist += moveSpeed * step;
      e.isMoving = true;
      e.animPhase += step * (moveSpeed * 0.11);

      if (e.pathDist >= pathData.totalLength) {
        e.alive = false;
        releaseEnemyBlockers(state, e);
        if (!e.isHordeBonus) {
          state.waveKilledEnemies += 1;
          if (e.waveNum) recordWaveEnemyResolved(state, e.waveNum, true);
        }
        state.waveLeaks = (state.waveLeaks || 0) + 1;
        state.lives = Math.max(0, state.lives - e.def.lifeCost);
        state.screenShake = Math.max(state.screenShake, 7);
        addFloatingText(state, U.WIDTH - 75, state.level.sanctuaryY || 340, "-" + e.def.lifeCost + " ZAUN!", "#ff4d4d", 16);
        DH.ENGINE.Audio.play("leak");
        state.enemies.splice(i, 1);
        continue;
      }

      const pt = U.samplePath(pathData, e.pathDist, e.laneOffset);
      if (U.dist(e.x, e.y, pt.x, pt.y) > 9) {
        const blend = Math.min(1, step * 9);
        e.x += (pt.x - e.x) * blend;
        e.y += (pt.y - e.y) * blend;
      } else {
        e.x = pt.x; e.y = pt.y;
      }
      if (Math.abs(pt.dx) > 0.05) e.facing = pt.dx >= 0 ? 1 : -1;
    }
  }

  function updateEffects(state, step) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= step;
      if (p.life <= 0) { state.particles.splice(i, 1); continue; }
      p.x += p.vx * step; p.y += p.vy * step; p.vy += p.gravity * step;
    }
    for (let j = state.floatingTexts.length - 1; j >= 0; j--) {
      const ft = state.floatingTexts[j];
      ft.life -= step;
      if (ft.life <= 0) { state.floatingTexts.splice(j, 1); continue; }
      ft.y += ft.vy * step;
    }
    for (let k = state.noiseRipples.length - 1; k >= 0; k--) {
      const nr = state.noiseRipples[k];
      nr.life -= step;
      if (nr.life <= 0) { state.noiseRipples.splice(k, 1); continue; }
      nr.radius = U.lerp(10, nr.maxRadius, 1 - nr.life / nr.maxLife);
    }
    for (let l = state.lightningArcs.length - 1; l >= 0; l--) {
      state.lightningArcs[l].life -= step;
      if (state.lightningArcs[l].life <= 0) state.lightningArcs.splice(l, 1);
    }
    for (let d = state.decals.length - 1; d >= 0; d--) {
      state.decals[d].life -= step;
      if (state.decals[d].life <= 0) state.decals.splice(d, 1);
    }
    // Update expanding concussive AoE shockwave rings
    for (let sw = state.shockwaves.length - 1; sw >= 0; sw--) {
      const s = state.shockwaves[sw];
      s.life -= step;
      if (s.life <= 0) { state.shockwaves.splice(sw, 1); continue; }
      const p = 1 - s.life / s.maxLife;
      s.radius = U.lerp(12, s.maxRadius, 1 - Math.pow(1 - p, 2));
    }
    // Update falling zombie death animations & flying AoE blast ragdolls!
    for (let dy = state.dyingEnemies.length - 1; dy >= 0; dy--) {
      const dObj = state.dyingEnemies[dy];
      dObj.life -= step;
      if (dObj.life <= 0) { state.dyingEnemies.splice(dy, 1); continue; }
      if (dObj.isBlastKill && (!dObj.bounced || dObj.z > 0 || Math.abs(dObj.vz) > 12)) {
        dObj.x = U.clamp(dObj.x + dObj.vx * step, 14, U.WIDTH - 14);
        dObj.y = U.clamp(dObj.y + dObj.vy * step, 36, U.HEIGHT - 20);
        dObj.z += dObj.vz * step;
        dObj.vz -= 740 * step;
        dObj.rot += dObj.vrot * step;
        if (Math.random() < step * 20) {
          addParticles(state, dObj.x, dObj.y - dObj.z - 8, 1, "#7c231c", 6, 24, 1.8, 3.5, 0.26);
        }
        if (dObj.z <= 0) {
          dObj.z = 0;
          if (!dObj.bounced) {
            dObj.bounced = true;
            dObj.vz = Math.abs(dObj.vz) * 0.34;
            dObj.vx *= 0.42;
            dObj.vy *= 0.42;
            dObj.vrot *= 0.38;
            addParticles(state, dObj.x, dObj.y + 4, 8, "#bfb096", 20, 75, 2.5, 5, 0.38);
            addDecal(state, dObj.x, dObj.y + 3, "blood", 10);
          } else {
            dObj.vx = 0; dObj.vy = 0; dObj.vz = 0; dObj.vrot = 0;
          }
        }
      }
    }
    // Update flying limb & helmet gibs with ground bounce!
    for (let g = state.gibs.length - 1; g >= 0; g--) {
      const gib = state.gibs[g];
      gib.life -= step;
      if (gib.life <= 0) { state.gibs.splice(g, 1); continue; }
      if (!gib.bounced || gib.y < gib.groundY) {
        gib.x += gib.vx * step;
        gib.y += gib.vy * step;
        gib.vy += 420 * step;
        gib.rot += gib.vrot * step;
        if (gib.y >= gib.groundY) {
          gib.y = gib.groundY;
          if (!gib.bounced) {
            gib.bounced = true;
            gib.vy = -Math.abs(gib.vy) * 0.34;
            gib.vx *= 0.45;
            gib.vrot *= 0.4;
          } else {
            gib.vx = 0; gib.vy = 0; gib.vrot = 0;
          }
        }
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

  // ===== TARGETING HELPERS =====
  function findFirstEnemyInRange(state, x, y, range) {
    let best = null;
    let bestProgress = -1;
    const rSq = range * range;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (!e.alive) continue;
      if (U.distSq(x, y, e.x, e.y) <= rSq) {
        const pathLen = (state.paths[e.pathIndex] || state.paths[0]).totalLength;
        const prog = e.pathDist / pathLen;
        if (prog > bestProgress) { bestProgress = prog; best = e; }
      }
    }
    return best;
  }

  function findStrongestEnemyInRange(state, x, y, range) {
    let best = null;
    let bestHp = -1;
    const rSq = range * range;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (!e.alive) continue;
      if (U.distSq(x, y, e.x, e.y) <= rSq && e.hp > bestHp) { bestHp = e.hp; best = e; }
    }
    return best;
  }

  function findClosestEnemy(state, x, y, range) {
    let best = null;
    let bestD = range * range;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (!e.alive) continue;
      const dSq = U.distSq(x, y, e.x, e.y);
      if (dSq <= bestD) { bestD = dSq; best = e; }
    }
    return best;
  }

  function findClosestFriendly(state, x, y, range) {
    let best = null;
    let bestD = range;
    for (let i = 0; i < state.soldiers.length; i++) {
      const s = state.soldiers[i];
      if (!s.alive) continue;
      const d = U.dist(x, y, s.x, s.y);
      if (d < bestD) { bestD = d; best = { unit: s, isHero: false }; }
    }
    const h = state.hero;
    if (h.alive && !(h.cfg.stealthScavenge && h.scavengeTargetId)) {
      const dh = U.dist(x, y, h.x, h.y);
      if (dh < bestD) best = { unit: h, isHero: true };
    }
    return best;
  }

  function findMeleeCandidate(state, x, y, range) {
    let bestFree = null;
    let bestFreeD = range;
    let bestEngaged = null;
    let bestEngagedD = range;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (!e.alive) continue;
      const d = U.dist(x, y, e.x, e.y);
      if (d <= range) {
        if (!e.engagedBy && d < bestFreeD) { bestFreeD = d; bestFree = e; }
        else if (e.engagedBy && d < bestEngagedD) { bestEngagedD = d; bestEngaged = e; }
      }
    }
    return bestFree || bestEngaged;
  }

  DH.ENGINE.Sim = {
    update: update,
    startNextWave: startNextWave,
    buildTower: buildTower,
    upgradeTower: upgradeTower,
    sellTower: sellTower,
    setBarricadeRally: setBarricadeRally,
    commandHeroMove: commandHeroMove,
    commandHeroScavenge: commandHeroScavenge,
    castHeroUltimate: castHeroUltimate,
    castGlobalScouts: castGlobalScouts,
    castGlobalNapalm: castGlobalNapalm,
    getEffectiveTowerStats: getEffectiveTowerStats,
    isInRickAura: isInHeroLeaderAura,
    isInHeroLeaderAura: isInHeroLeaderAura,
    addNoise: addNoise,
    grantHeroXp: grantHeroXp,
  };
})(window.Deadhold);
