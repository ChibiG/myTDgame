// Projectiles, impacts, ground zones and enemy shots
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  const ZONE_TICK = 0.35; // seconds between two pricks of the ground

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
        const target = P.getEnemyById(state, p.targetId);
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
        dmg = P.isTough(e.def) ? dmg * 2.1 : e.hp + 999;
        DH.ENGINE.Audio.play("headshot");
      } else if (p.critChance && Math.random() < p.critChance) {
        isCrit = true;
        dmg *= 1.85;
      }

      if (p.armorShred) e.armor = Math.max(0, e.armor - p.armorShred);
      P.applyBurn(e, p.burnDps, p.burnDuration, p);
      P.applyBleed(e, p.bleedDps, p.bleedDuration, p);
      P.applySlow(e, p.slowAmount, p.slowDuration);
      if (p.stunDuration && !P.isTough(e.def)) {
        P.applyStun(e, p.stunDuration);
      }

      const effForce = blastForce > 0 ? blastForce * (1.15 - (distRatio || 0) * 0.4) : 0;
      const blastMeta = effForce >= 110 ? { x: ix, y: iy, force: effForce } : null;

      P.damageEnemy(state, e, dmg, p.damageType, p.armorPierce, {
        tower: p.tower, source: p.source, crit: isCrit, headshot: isHeadshot, blast: blastMeta,
      });

      // Launch surviving zombies into the air on heavy AoE hits!
      if (e.alive && effForce >= 145) {
        P.applyBlastKnockback(state, e, ix, iy, effForce);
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
        P.addShockwave(state, ix, iy, p.splashRadius * 1.15, p.style === "mortar" ? "#ff922e" : "#ffd25a");
        if (p.style === "mortar") P.addShockwave(state, ix, iy, p.splashRadius * 0.65, "#fff4ad");
        P.addDecal(state, ix, iy + 6, "scorch", p.style === "mortar" ? 30 : 18);
        P.addParticles(state, ix, iy, p.style === "mortar" ? 32 : 18, "#ff8c2b", 45, 175, 3, 7.5, 0.68);
        P.addParticles(state, ix, iy, 12, "#55504a", 20, 85, 4, 8.5, 0.85);
        state.screenShake = Math.max(state.screenShake, p.style === "mortar" ? 7.5 : 4.5);
      } else if (p.style === "molotov" || p.style === "flame") {
        P.addShockwave(state, ix, iy, p.splashRadius * 0.9, "#ff7b24");
        P.addParticles(state, ix, iy, 16, "#ff6d1f", 25, 105, 3, 6.5, 0.55);
      } else if (p.style === "acid") {
        P.addShockwave(state, ix, iy, p.splashRadius * 0.85, "#9eff42");
        P.addParticles(state, ix, iy, 18, "#8de639", 25, 100, 3, 6.5, 0.6);
      } else if (p.style === "trap") {
        P.addParticles(state, ix, iy, 10, "#b8c7d4", 20, 75, 2, 4, 0.4);
      } else {
        P.addParticles(state, ix, iy, 6, "#ffd26e", 20, 70, 1.5, 3, 0.25);
      }
    } else if (directTarget && directTarget.alive) {
      applyEffectsTo(directTarget, 1.0);
      P.addParticles(state, ix, iy, 5, "#d84339", 20, 75, 1.5, 3.5, 0.28);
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
          life: p.zoneDuration || 3.5, maxLife: p.zoneDuration || 3.5,
          tower: p.tower || null, source: p.source || null,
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
      // Every enemy on it has his own rhythm, otherwise a whole group would twitch at the same moment
      z.age = (z.age || 0) + step;
      z.due = z.due || {};
      state.enemies.forEach(function (e) {
        if (!e.alive || U.dist(z.x, z.y, e.x, e.y) > z.radius + e.def.radius * 0.6) return;
        if (z.due[e.id] === undefined) z.due[e.id] = z.age + U.rand(0, ZONE_TICK);
        if (z.age < z.due[e.id]) return;
        z.due[e.id] = Math.max(z.due[e.id] + ZONE_TICK, z.age);
        if (z.dps > 0) {
          P.damageEnemy(state, e, z.dps * ZONE_TICK, z.type === "nails" ? "physical" : "chem", 0.3, { tower: z.tower, source: z.source, ground: true });
        }
        P.applySlow(e, z.slow, 0.55);
      });
    }
  }

  Object.assign(P, {
    updateProjectiles: updateProjectiles,
    updateEnemyShots: updateEnemyShots,
    updateZones: updateZones,
  });
})(window.Deadhold);
