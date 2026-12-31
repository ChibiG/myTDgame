// Damage, kills, blocking and target selection
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  function getEnemyById(state, id) {
    if (!id) return null;
    for (let i = 0; i < state.enemies.length; i++) {
      if (state.enemies[i].id === id && state.enemies[i].alive) return state.enemies[i];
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

  /**
   * How an enemy reacts to a hit. Everybody flinches a little differently and later than the one next to him, a running
   * flinch is not restarted, and on burning or spiked ground only some of the pricks make him twitch.
   */
  function flinch(enemy, meta) {
    const ground = !!(meta && meta.ground);
    if (ground && Math.random() > 0.3) return;
    enemy.hitFlash = ground ? 0.07 : 0.14;
    if (enemy.hitAnimTimer > 0) return;
    enemy.hitDur = U.rand(0.13, 0.26);
    enemy.hitAnimTimer = enemy.hitDur + U.rand(0, 0.1);
    enemy.hitPower = U.rand(0.5, 1.3) * (ground ? 0.75 : 1);
    enemy.hitTilt = U.rand(0.4, 1.5);
    enemy.hitDir = ground ? (Math.random() < 0.5 ? 1 : -1) : (meta && meta.hitDir) || -enemy.facing;
  }

  function damageEnemy(state, enemy, rawDmg, damageType, armorPierce, meta) {
    if (!enemy || !enemy.alive) return;
    let effArmor = enemy.armor;
    if (damageType === "chem") {
      effArmor = 0;
    } else if (armorPierce) {
      effArmor = effArmor * (1 - U.clamp(armorPierce, 0, 1));
    }
    let mult = (1 - effArmor) * P.coverDamageMult(state, enemy);
    if (enemy.vulnTimer > 0) mult *= 1.25; // Distracted by Decoy Mast!
    if (P.isInNeganAura(state, enemy.x, enemy.y)) mult *= 1.15;

    const finalDmg = Math.max(1, Math.round(rawDmg * mult));
    enemy.hp -= finalDmg;
    flinch(enemy, meta);

    P.updateDamageStage(state, enemy);

    if (meta && meta.headshot) {
      state.stats.headshots += 1;
      P.addFloatingText(state, enemy.x, enemy.y - 24, "KOPFSCHUSS! -" + finalDmg, "#ff5c5c", 14);
      P.addParticles(state, enemy.x, enemy.y - 10, 12, "#c62828", 40, 120, 2, 4.5, 0.45);
    } else if (meta && meta.crit) {
      P.addFloatingText(state, enemy.x, enemy.y - 20, "KRIT! -" + finalDmg, "#ffba42", 12);
    }

    if (enemy.hp <= 0) killEnemy(state, enemy, meta);
  }

  /** Scrap for a kill, before bonuses. */
  function killScrap(state, enemy) {
    return Math.round(enemy.def.scrap * (state.level.killScrapMult || 1));
  }

  function killEnemy(state, enemy, meta) {
    if (!enemy.alive) return;
    enemy.alive = false;
    releaseEnemyBlockers(state, enemy);
    state.stats.kills += 1;
    if (!enemy.isHordeBonus) {
      if (enemy.waveNum === state.waveIndex) state.waveKilledEnemies += 1;
      if (enemy.waveNum) P.recordWaveEnemyResolved(state, enemy.waveNum, false);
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
      fallDur: U.rand(0.2, 0.42), lean: U.rand(-0.14, 0.14), slide: U.rand(7, 17),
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
      P.addParticles(state, enemy.x, enemy.y - 10, 6, "#ff8b2c", 35, 120, 2, 4.5, 0.42);
    }

    state.dyingEnemies.push(dying);
    if (state.dyingEnemies.length > 36) state.dyingEnemies.shift();

    let scrapGain = killScrap(state, enemy);
    if (enemy.isHordeBonus) scrapGain = Math.round(scrapGain * 1.25);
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
    P.grantHeroXp(state, Math.max(1, Math.round(xpGain)), state._saveRef);

    P.addDecal(state, enemy.x, enemy.y + 3, enemy.def.explodesOnDeath ? "acid" : "blood", enemy.def.isBoss ? 24 : 11);
    P.addParticles(state, enemy.x, enemy.y - 6, enemy.def.isBoss ? 36 : 10, "#7c1f1f", 20, 95, 2, 5, 0.55);
    P.addFloatingText(state, enemy.x, enemy.y - 16, "+" + scrapGain + "⚙️", "#f6c453", 11);

    if (enemy.def.explodesOnDeath) {
      const r = enemy.def.deathExplosionRadius;
      const dmg = enemy.def.deathExplosionDamage;
      P.addParticles(state, enemy.x, enemy.y, 26, "#8bd63e", 35, 130, 3, 7, 0.7);
      P.addFloatingText(state, enemy.x, enemy.y - 30, "GIFT-EXPLOSION!", "#9ef048", 13);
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
    if (isHero) dodge = P.ultimateBuff(unit, "dodge", dodge);
    if (dodge > 0 && Math.random() < dodge) {
      P.addFloatingText(state, unit.x, unit.y - 20, "AUSGEWICHEN", "#d4ecff", 10);
      return;
    }
    let mult = 1 - (unit.armor || 0);
    if (isHero) mult *= P.ultimateBuff(unit, "damageTaken", 1);
    const dmg = Math.max(1, Math.round(rawDmg * mult));
    unit.hp -= dmg;
    unit.outOfCombatTimer = 0;
    unit.hitAnimTimer = 0.16;
    if (typeof attackerX === "number") {
      unit.hitDir = unit.x >= attackerX ? 1 : -1;
    } else {
      unit.hitDir = -(unit.facing || 1);
    }
    P.addParticles(state, unit.x, unit.y - 14, 4, (unit.armor || 0) >= 0.35 ? "#ffd875" : "#c73434", 20, 65, 1.5, 3, 0.24);

    if (unit.hp <= 0) {
      unit.hp = 0;
      unit.alive = false;
      releaseEngagement(state, unit);
      P.addParticles(state, unit.x, unit.y, 12, "#a32626", 20, 80, 2, 4, 0.5);

      if (isHero) {
        unit.respawnTimer = unit.cfg.respawnTime;
        unit.respawnDuration = unit.cfg.respawnTime;
        unit.scavengeTargetId = null;
        unit.hasMoveOrder = false;
        DH.ENGINE.Audio.play("hero_ko");
        P.addFloatingText(state, unit.x, unit.y - 26, "💫 " + unit.name.split(" ")[0].toUpperCase() + " K.O.! (" + unit.cfg.respawnTime + "s)", "#ff6b6b", 15);
        if (DH.UI.showAlert) {
          DH.UI.showAlert("💫 " + unit.name + " ist K.O.! Kommt in " + unit.cfg.respawnTime + "s wieder auf die Beine!", "horde", 3.2);
        }
      } else if (!unit.isScout && !unit.isCompanionDog) {
        unit.respawnTimer = unit.respawnTime;
        const protectedByRick = P.isInHeroLeaderAura(state, unit.x, unit.y);
        if (!state.mods.preventBarricadeInfection && !unit.immuneInfection && !protectedByRick) {
          state.corpses.push({ id: "crp_" + U.nextId(), x: unit.x, y: unit.y, timer: 3.0, maxTimer: 3.0 });
          P.addFloatingText(state, unit.x, unit.y - 22, "INFIZIERT!", "#a5e650", 12);
        }
      } else if (unit.isCompanionDog) {
        unit.respawnTimer = unit.respawnTime;
        P.addFloatingText(state, unit.x, unit.y - 20, "DOG ZIEHT SICH ZURÜCK", "#ffd27d", 11);
      }
    }
  }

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
      if (!e.alive || e.leaving) continue;
      const d = U.dist(x, y, e.x, e.y);
      if (d <= range) {
        if (!e.engagedBy && d < bestFreeD) { bestFreeD = d; bestFree = e; }
        else if (e.engagedBy && d < bestEngagedD) { bestEngagedD = d; bestEngaged = e; }
      }
    }
    return bestFree || bestEngaged;
  }

  Object.assign(P, {
    getEnemyById: getEnemyById,
    releaseEngagement: releaseEngagement,
    releaseEnemyBlockers: releaseEnemyBlockers,
    damageEnemy: damageEnemy,
    killEnemy: killEnemy,
    killScrap: killScrap,
    damageFriendly: damageFriendly,
    findFirstEnemyInRange: findFirstEnemyInRange,
    findStrongestEnemyInRange: findStrongestEnemyInRange,
    findClosestEnemy: findClosestEnemy,
    findClosestFriendly: findClosestFriendly,
    findMeleeCandidate: findMeleeCandidate,
  });
})(window.Deadhold);
