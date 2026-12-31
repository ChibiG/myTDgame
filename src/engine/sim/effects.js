// Visual effects (particles, texts, blast waves) and timed effects on enemies (slow, burn, bleed)
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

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

  /** Like addParticles, but heavy drops that fall quickly and are drawn out in the direction they fly. */
  function addBlood(state, x, y, count, color, speedMin, speedMax, sizeMin, sizeMax, life) {
    const before = state.particles.length;
    addParticles(state, x, y, count, color, speedMin, speedMax, sizeMin, sizeMax, life);
    for (let i = before; i < state.particles.length; i++) { state.particles[i].gravity = 260; state.particles[i].drop = true; }
  }

  function addDecal(state, x, y, type, radius) {
    state.decals.push({
      x: x, y: y, type: type, radius: radius || 12,
      life: 16, maxLife: 16, seed: Math.random(),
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
    if (!enemy || !enemy.alive || P.isTough(enemy.def)) return; // bosses do not hop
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
    const resist = enemy.typeId === "swat" || enemy.typeId === "bloater" ? 0.65 : 1.0;
    const eff = force * resist;
    if (eff < 45) return;

    enemy.knockZ = Math.max(enemy.knockZ || 0, 5);
    enemy.knockVz = Math.max(enemy.knockVz || 0, eff * 0.78);
    enemy.knockVx = (enemy.knockVx || 0) + nx * eff * 0.55;
    enemy.knockVy = (enemy.knockVy || 0) + ny * eff * 0.35;
    enemy.airSpin = (nx >= 0 ? 1 : -1) * U.rand(0.45, 0.95);
    enemy.stunTimer = Math.max(enemy.stunTimer, U.clamp(eff / 420, 0.25, 0.55));
    enemy.pathDist = Math.max(0, enemy.pathDist - eff * 0.08);
    if (eff >= 150) P.releaseEnemyBlockers(state, enemy);
  }

  // Every source keeps its own timer, so a weak effect can never prolong a stronger one.
  function addTimedEffect(list, value, time, meta) {
    const tower = (meta && meta.tower) || null;
    const source = (meta && meta.source) || null;
    for (let i = 0; i < list.length; i++) {
      const fx = list[i];
      if (fx.value === value && fx.tower === tower && fx.source === source) {
        fx.time = Math.max(fx.time, time);
        return;
      }
    }
    list.push({ value: value, time: time, tower: tower, source: source });
  }

  function tickTimedEffects(list, step) {
    for (let i = list.length - 1; i >= 0; i--) {
      list[i].time -= step;
      if (list[i].time <= 0) list.splice(i, 1);
    }
  }

  function strongestEffect(list) {
    let best = null;
    for (let i = 0; i < list.length; i++) {
      if (!best || list[i].value > best.value) best = list[i];
    }
    return best;
  }

  function longestTime(list) {
    let t = 0;
    for (let i = 0; i < list.length; i++) t = Math.max(t, list[i].time);
    return t;
  }

  function syncSlow(enemy) {
    const best = strongestEffect(enemy.slows);
    enemy.slowFactor = best ? 1 - best.value : 1;
    enemy.slowTimer = longestTime(enemy.slows);
  }

  /** No enemy can be stunned longer than 2 seconds at a time, bosses only for a moment. */
  function applyStun(enemy, duration) {
    enemy.stunTimer = Math.max(enemy.stunTimer, Math.min(duration, P.isTough(enemy.def) ? 0.5 : 2));
  }

  function applySlow(enemy, amount, duration) {
    if (!(amount > 0) || !(duration > 0)) return;
    enemy.slows = enemy.slows || [];
    addTimedEffect(enemy.slows, Math.min(amount, P.isTough(enemy.def) ? 0.25 : 0.5), duration, null);
    syncSlow(enemy);
  }

  function applyBurn(enemy, dps, duration, meta) {
    if (!(dps > 0) || !(duration > 0)) return;
    enemy.burns = enemy.burns || [];
    addTimedEffect(enemy.burns, dps, duration, meta);
    enemy.burnTimer = longestTime(enemy.burns);
  }

  function applyBleed(enemy, dps, duration, meta) {
    if (!(dps > 0) || !(duration > 0)) return;
    enemy.bleeds = enemy.bleeds || [];
    addTimedEffect(enemy.bleeds, dps, duration, meta);
    enemy.bleedTimer = longestTime(enemy.bleeds);
  }

  /** Applies the strongest damage-over-time effect of a list. Returns true when the enemy died from it. */
  function tickDamageOverTime(state, enemy, list, step) {
    const fx = strongestEffect(list);
    if (!fx) return false;
    enemy.hp -= fx.value * Math.min(step, fx.time);
    tickTimedEffects(list, step);
    if (enemy.hp <= 0) {
      P.killEnemy(state, enemy, { tower: fx.tower, source: fx.source });
      return true;
    }
    updateDamageStage(state, enemy);
    return false;
  }

  // Progressive Zombie Damage Stages (75% -> 1 arm lost, 50% -> 2 arms lost, 25% -> heavy damage/helmet off!)
  function updateDamageStage(state, enemy) {
    if (enemy.hp <= 0 || enemy.def.isTank) return;
    const ratio = enemy.hp / enemy.maxHp;
    const stage = ratio <= 0.25 ? 3 : ratio <= 0.50 ? 2 : ratio <= 0.75 ? 1 : 0;
    const prev = enemy.damageStage || 0;
    if (stage <= prev) return;
    enemy.damageStage = stage;
    if (prev < 1 && stage >= 1) {
      addGib(state, enemy.x, enemy.y, "arm", enemy.def.color);
      addBlood(state, enemy.x, enemy.y - 14, 7, "#8f1d1d", 25, 90, 2, 4, 0.45);
    }
    if (prev < 2 && stage >= 2) {
      addGib(state, enemy.x, enemy.y, "arm", enemy.def.color);
      addBlood(state, enemy.x, enemy.y - 14, 8, "#8f1d1d", 25, 95, 2, 4.5, 0.45);
    }
    if (prev < 3 && stage >= 3) {
      addGib(state, enemy.x, enemy.y, enemy.def.hasHelmet ? "helmet" : "bone", enemy.def.hasHelmet ? "#1d242e" : "#e5dfcc");
      addBlood(state, enemy.x, enemy.y - 16, 10, "#a82424", 30, 110, 2.5, 5, 0.5);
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
          addBlood(state, dObj.x, dObj.y - dObj.z - 8, 1, "#7c231c", 6, 24, 1.8, 3.5, 0.26);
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

  Object.assign(P, {
    addFloatingText: addFloatingText,
    addParticles: addParticles,
    addBlood: addBlood,
    addDecal: addDecal,
    addShockwave: addShockwave,
    applyBlastKnockback: applyBlastKnockback,
    tickTimedEffects: tickTimedEffects,
    longestTime: longestTime,
    syncSlow: syncSlow,
    applySlow: applySlow,
    applyStun: applyStun,
    applyBurn: applyBurn,
    applyBleed: applyBleed,
    tickDamageOverTime: tickDamageOverTime,
    updateDamageStage: updateDamageStage,
    updateEffects: updateEffects,
  });
})(window.Deadhold);
