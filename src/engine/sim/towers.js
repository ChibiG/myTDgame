// Towers: building, upgrades, effective values and firing
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  const BUILD_TIME = 1.4; // seconds until a new tower fires or sends out its fighters

  function getTowerById(state, id) {
    for (let i = 0; i < state.towers.length; i++) {
      if (state.towers[i].id === id) return state.towers[i];
    }
    return null;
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

    const absorption = P.getDecoyAbsorption(state, tower.x, tower.y);

    let speedMult = 1.0;
    const inAura = P.isInHeroLeaderAura(state, tower.x, tower.y);
    if (inAura) {
      speedMult += (state.hero.cfg.auraAttackSpeedBonus || 0.16) + (state.hero.level - 1) * 0.01 + P.heroBonus(state.hero, "auraSpeed");
    }
    if (state.ammoBuffTimer > 0) speedMult += 0.25;
    fireRate = fireRate / speedMult;

    return {
      def: def,
      range: Math.round(range * P.darkRangeMult(state, tower)),
      damage: Math.round(damage),
      fireRate: fireRate,
      rawNoise: noise, // what the tower emits; addNoise() applies the Decoy Mast
      noise: noise * (1 - absorption), // what reaches the noise meter (for display)
      splashRadius: Math.round(splashRadius),
      burnDps: burnDps,
      inRickAura: inAura,
      mutedByDecoy: absorption > 0,
    };
  }

  /** New tower types appear one after the other in the campaign (DH.DATA.UNLOCKS). */
  function isTowerUnlocked(state, baseType) {
    return state.level.place >= DH.DATA.UNLOCKS.towers[baseType];
  }

  function buildTower(state, padId, towerDefId) {
    const pad = state.pads.find(function (p) { return p.id === padId; });
    const def = DH.DATA.TOWERS[towerDefId];
    if (!pad || pad.towerId || !def || state.scrap < def.cost || !isTowerUnlocked(state, def.baseType)) return null;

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
      buildTimer: BUILD_TIME,
      buildDuration: BUILD_TIME,
      upgradeAnimTimer: 0,
      upgradeAnimDuration: 0.55,
      kills: 0,
      rallyX: nearest.x,
      rallyY: nearest.y,
    };

    pad.towerId = tower.id;
    state.towers.push(tower);
    P.addParticles(state, tower.x, tower.y, 16, "#d8c49a", 30, 105, 3, 6, 0.65);
    DH.ENGINE.Audio.play("build");
    return tower;
  }

  /** Each map limits how far towers can be upgraded (maxTowerTier in the level data). */
  function isTierAllowed(state, def) {
    if (def.tier === 4 && state.level.place < DH.DATA.UNLOCKS.specs[def.baseType]) return false;
    return def.tier <= (state.level.maxTowerTier || 4);
  }

  function upgradeTower(state, towerId, nextDefId) {
    const tower = getTowerById(state, towerId);
    const nextDef = DH.DATA.TOWERS[nextDefId];
    if (!tower || !nextDef || state.scrap < nextDef.cost) return false;
    if (tower.buildTimer > 0 || !isTierAllowed(state, nextDef)) return false;
    if ((DH.DATA.TOWERS[tower.defId].upgradesTo || []).indexOf(nextDefId) === -1) return false;

    state.scrap -= nextDef.cost;
    tower.defId = nextDefId;
    tower.investedScrap += nextDef.cost;
    tower.upgradeAnimTimer = 0.55;
    tower.upgradeAnimDuration = 0.55;
    if (nextDef.isBarricade) syncBarricadeSoldiers(state, tower, false);
    P.addParticles(state, tower.x, tower.y - 10, 22, "#f6c453", 35, 125, 2.5, 5.5, 0.7);
    P.addFloatingText(state, tower.x, tower.y - 34, nextDef.shortName.toUpperCase() + "!", "#ffe082", 14);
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
        P.releaseEngagement(state, state.soldiers[i]);
        state.soldiers.splice(i, 1);
      }
    }

    const pad = state.pads.find(function (p) { return p.id === tower.padId; });
    if (pad) pad.towerId = null;
    state.towers.splice(idx, 1);

    P.addParticles(state, tower.x, tower.y, 14, "#b8a684", 30, 85, 2, 4.5, 0.5);
    P.addFloatingText(state, tower.x, tower.y - 20, "+" + refund + " ⚙️", "#f6c453", 14);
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
        P.releaseEngagement(state, s);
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
          facing: 1, animPhase: Math.random() * 40, slashTimer: 0,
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

  function updateTowers(state, step) {
    for (let i = 0; i < state.towers.length; i++) {
      const t = state.towers[i];
      if (t.muzzleTimer > 0) t.muzzleTimer = Math.max(0, t.muzzleTimer - step);
      if (t.upgradeAnimTimer > 0) t.upgradeAnimTimer = Math.max(0, t.upgradeAnimTimer - step);

      // Tower Construction Animation (build scaffold + dust puffs!)
      if (t.buildTimer > 0) {
        t.buildTimer = Math.max(0, t.buildTimer - step);
        if (Math.random() < step * 14) {
          P.addParticles(state, t.x + U.rand(-20, 20), t.y + U.rand(-12, 8), 1, "#d9c298", 12, 48, 2.5, 5, 0.35);
        }
        if (t.buildTimer === 0) {
          P.addParticles(state, t.x, t.y - 6, 14, "#ffe082", 25, 95, 2.5, 5, 0.5);
          DH.ENGINE.Audio.play("click");
          if (DH.DATA.TOWERS[t.defId].isBarricade) syncBarricadeSoldiers(state, t, true);
        }
        continue;
      }

      if (t.stunTimer > 0) { t.stunTimer = Math.max(0, t.stunTimer - step); continue; } // hit by a boss

      const eff = getEffectiveTowerStats(state, t);
      if (eff.def.isBarricade) continue;

      // Track lead target smoothly with horizontal deadzone so tower never flips erratically
      const target = P.findFirstEnemyInRange(state, t.x, t.y, eff.range);
      if (target) {
        t.aimAngle = Math.atan2(target.y - 10 - (t.y - 26), target.x - t.x);
        const diff = Math.atan2(Math.sin(t.aimAngle - t.visualAngle), Math.cos(t.aimAngle - t.visualAngle));
        t.visualAngle += diff * Math.min(1, step * 12);
        if (Math.abs(target.x - t.x) > 14) {
          t.facing = target.x >= t.x ? 1 : -1;
        }
      }

      t.cooldown -= step;
      if (t.cooldown > 0) continue;
      if (!target) { t.cooldown = 0; continue; }

      // Carry the overshoot into the next shot, so the fire rate does not depend on frame rate or game speed
      t.cooldown = Math.max(0, t.cooldown + eff.fireRate);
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
        P.addParticles(state, fireX, fireY, 5, "#d8d4ca", 18, 55, 3, 6, 0.35);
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
        P.addNoise(state, eff.rawNoise, t.x, t.y);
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
            P.applySlow(e, eff.def.slowAmount, eff.def.slowDuration);
            e.vulnTimer = Math.max(e.vulnTimer, eff.def.slowDuration);
            P.damageEnemy(state, e, eff.damage, "chem", 1.0, { tower: t });
          }
        });
        continue;
      }

      P.addNoise(state, eff.rawNoise, t.x, t.y);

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
      if (!P.isTough(cur.def) && def.stunDuration) P.applyStun(cur, def.stunDuration);
      if (def.slowAmount) {
        P.applySlow(cur, def.slowAmount, def.slowDuration || 2.0);
      }
      P.damageEnemy(state, cur, dmg, "chem", 1.0, { tower: tower });
      P.addParticles(state, cur.x, cur.y - 10, 6, "#7ce8ff", 25, 90, 1.5, 3.5, 0.25);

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

  Object.assign(P, {
    getTowerById: getTowerById,
    getEffectiveTowerStats: getEffectiveTowerStats,
    buildTower: buildTower,
    upgradeTower: upgradeTower,
    isTierAllowed: isTierAllowed,
    isTowerUnlocked: isTowerUnlocked,
    syncBarricadeSoldiers: syncBarricadeSoldiers,
    sellTower: sellTower,
    setBarricadeRally: setBarricadeRally,
    updateTowers: updateTowers,
  });
})(window.Deadhold);
