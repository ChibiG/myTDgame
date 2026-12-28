// Global skills: scouts and napalm strike
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  function isSkillUnlocked(state, skillId) {
    return state.level.place >= DH.DATA.UNLOCKS.skills[skillId];
  }

  function castGlobalScouts(state, x, y) {
    if (!isSkillUnlocked(state, "scouts")) return false;
    if (state.skillCooldowns.scouts > 0) return false;
    const cfg = DH.DATA.GLOBAL_SKILLS.scouts;
    const count = cfg.count;
    const maxHp = Math.round(cfg.hp * state.mods.scoutHpMult);
    const nearest = U.nearestPointOnPaths(state.paths, x, y);
    const sx = U.dist(x, y, nearest.x, nearest.y) < 95 ? nearest.x : x;
    const sy = U.dist(x, y, nearest.x, nearest.y) < 95 ? nearest.y : y;

    state.skillCooldowns.scouts = cfg.cooldown;
    const kinds = Object.keys(DH.DATA.ENTRANCES).filter(function (k) { return k !== state.lastEntrance; });
    const kindId = U.pick(kinds); // never the same twice in a row
    const kind = DH.DATA.ENTRANCES[kindId];
    state.lastEntrance = kindId;
    state.reinforceDrops.push({
      id: "drop_" + U.nextId(),
      kind: kindId,
      x: U.WIDTH + START_OUTSIDE,
      y: sy,
      stopX: U.clamp(sx + kind.stopX, 95, U.WIDTH - 70),
      dropX: sx,
      dropY: sy,
      phase: "arrive", // "arrive" -> "pause" -> "leave"
      timer: 0,
      dropped: false,
      count: count,
      maxHp: maxHp,
      cfg: cfg,
    });
    P.addFloatingText(state, sx, sy - 34, kind.icon + " VERSTÄRKUNG KOMMT!", "#c2f799", 13);
    DH.ENGINE.Audio.play(kind.sound);
    return true;
  }

  const START_OUTSIDE = 110; // the entrance begins this far outside the map
  const LEAVE_SECONDS = 0.95;

  function deployScouts(state, dr, kind) {
    dr.dropped = true;
    state.screenShake = Math.max(state.screenShake, 3);
    for (let j = 0; j < dr.count; j++) {
      const ang = (Math.PI * 2 * j) / dr.count;
      const hx = dr.dropX + Math.cos(ang) * 18;
      const hy = dr.dropY + Math.sin(ang) * 13;
      const unit = kind.units[j % kind.units.length];
      state.soldiers.push({
        id: "sct_" + U.nextId(), towerId: null, isScout: true, isCompanionDog: false,
        x: kind.flies ? hx : dr.x + unit.x - 16, y: kind.flies ? hy : dr.y + unit.y,
        homeX: hx, homeY: hy,
        hp: dr.maxHp, maxHp: dr.maxHp, damage: dr.cfg.damage, attackRate: dr.cfg.attackRate,
        armor: dr.cfg.armor, dodge: 0.12, immuneInfection: true, bonusScrapOnKill: 0,
        style: state.mods.scoutHpMult >= 1.19 ? "scout_vet" : "scout", alive: true, respawnTimer: 0, respawnTime: 0, lifeTimer: dr.cfg.duration,
        attackCooldown: 0.15, engagedEnemyId: null, engageSide: 1, facingLockTimer: 0,
        outOfCombatTimer: 0, facing: -1, animPhase: Math.random() * 40,
        slashTimer: 0, attackAnimTimer: 0, hitAnimTimer: 0, hitDir: 1, isMoving: false,
        jumpTimer: 0.28,
      });
    }
    P.addParticles(state, dr.dropX, dr.dropY + 4, 18, "#cbb893", 30, 115, 3, 6, 0.5);
    P.addFloatingText(state, dr.dropX, dr.dropY - 28, "SPÄHER-TRUPP!", "#b5f28c", 13);
    DH.ENGINE.Audio.play("build");
  }

  /** Dust behind wheels and hooves, or a ring of it under the rotor. */
  function raiseDust(state, dr, kind, step) {
    if (Math.random() > step * 45) return;
    if (kind.flies) {
      const a = U.rand(0, Math.PI * 2);
      P.addParticles(state, dr.x + Math.cos(a) * 60, dr.y + 8 + Math.sin(a) * 18, 1, "#b8a88a", 25, 70, 3, 7, 0.4);
      return;
    }
    const unit = U.pick(kind.units);
    P.addParticles(state, dr.x + unit.x + (dr.phase === "leave" ? -30 : 34), dr.y + unit.y + 8, 2, "#b8a88a", 15, 50, 3, 7, 0.45);
  }

  function updateReinforceDrops(state, step) {
    for (let i = state.reinforceDrops.length - 1; i >= 0; i--) {
      const dr = state.reinforceDrops[i];
      const kind = DH.DATA.ENTRANCES[dr.kind];
      dr.timer += step;
      if (dr.phase === "arrive") {
        const t = U.clamp(dr.timer / kind.arrive, 0, 1);
        dr.x = U.lerp(U.WIDTH + START_OUTSIDE, dr.stopX, 1 - Math.pow(1 - t, 2.4));
        raiseDust(state, dr, kind, step);
        if (t >= 1) { dr.phase = "pause"; dr.timer = 0; }
      } else if (dr.phase === "pause") {
        if (kind.flies) raiseDust(state, dr, kind, step);
        if (dr.timer >= kind.hold) {
          deployScouts(state, dr, kind);
          dr.phase = "leave";
          dr.timer = 0;
        }
      } else {
        const t = U.clamp(dr.timer / LEAVE_SECONDS, 0, 1);
        dr.x = U.lerp(dr.stopX, U.WIDTH + START_OUTSIDE + 20, t * t * t);
        raiseDust(state, dr, kind, step);
        if (t >= 1) state.reinforceDrops.splice(i, 1);
      }
    }
  }

  function castGlobalNapalm(state, x, y) {
    if (!isSkillUnlocked(state, "napalm")) return false;
    if (state.skillCooldowns.napalm > 0) return false;
    const cfg = DH.DATA.GLOBAL_SKILLS.napalm;
    state.skillCooldowns.napalm = Math.max(18, (cfg.cooldown - (state.mods.napalmCooldownReduction || 0)) * state.mods.napalmCooldownMult);
    const dmg = Math.round(cfg.impactDamage * state.mods.napalmDamageMult);

    P.addShockwave(state, x, y, cfg.radius * 1.25, "#ff7b24");
    P.addShockwave(state, x, y, cfg.radius * 0.72, "#fff29a");
    state.enemies.forEach(function (e) {
      if (!e.alive) return;
      if (U.dist(x, y, e.x, e.y) <= cfg.radius + e.def.radius) {
        const blast = { x: x, y: y, force: 315 };
        P.damageEnemy(state, e, dmg, "chem", 1.0, { source: "napalm", blast: blast });
        if (e.alive) {
          P.applyBurn(e, cfg.burnDps, cfg.burnDuration, { source: "napalm" });
          P.applyBlastKnockback(state, e, x, y, 275);
        }
      }
    });

    state.zones.push({
      id: "zn_" + U.nextId(), type: "fire", x: x, y: y,
      radius: cfg.radius * 0.9, dps: cfg.burnDps, slow: 0.18,
      life: cfg.burnDuration, maxLife: cfg.burnDuration, tickTimer: 0, source: "napalm",
    });
    P.addDecal(state, x, y, "scorch", cfg.radius * 0.65);

    P.addNoise(state, cfg.noise, x, y);
    state.screenShake = Math.max(state.screenShake, 11);
    P.addParticles(state, x, y, 42, "#ff7b29", 45, 195, 4, 9, 0.9);
    P.addParticles(state, x, y, 22, "#ffe066", 20, 120, 3, 7, 0.65);
    P.addFloatingText(state, x, y - 40, "NAPALM! +" + cfg.noise + " LÄRM", "#ff8d4d", 15);
    DH.ENGINE.Audio.play("napalm");
    return true;
  }

  Object.assign(P, {
    isSkillUnlocked: isSkillUnlocked,
    castGlobalScouts: castGlobalScouts,
    updateReinforceDrops: updateReinforceDrops,
    castGlobalNapalm: castGlobalNapalm,
  });
})(window.Deadhold);
