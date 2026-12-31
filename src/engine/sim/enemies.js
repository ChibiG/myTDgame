// Enemy movement, attacks and boss abilities
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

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

      if (e.burns && e.burns.length > 0) {
        if (Math.random() < step * 6) P.addParticles(state, e.x, e.y - 10, 1, "#ff7824", 8, 28, 2, 4, 0.3);
        if (P.tickDamageOverTime(state, e, e.burns, step)) { state.enemies.splice(i, 1); continue; }
        e.burnTimer = P.longestTime(e.burns);
      }
      if (e.bleeds && e.bleeds.length > 0) {
        if (P.tickDamageOverTime(state, e, e.bleeds, step)) { state.enemies.splice(i, 1); continue; }
        e.bleedTimer = P.longestTime(e.bleeds);
      }
      if (e.slows && e.slows.length > 0) {
        P.tickTimedEffects(e.slows, step);
        P.syncSlow(e);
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
          P.addParticles(state, e.x, e.y + 4, 5, "#b8aa90", 15, 55, 2, 4, 0.3);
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
            P.spawnEnemy(state, e.def.summonType, e.pathIndex, false, {
              x: e.x + U.rand(-18, 18), y: e.y + U.rand(-12, 12), pathDist: Math.max(0, e.pathDist - 12),
            });
          }
          P.addFloatingText(state, e.x, e.y - 44, e.def.summonText || "HERDEN-RUF!", "#ff8080", 14);
          DH.ENGINE.Audio.play("horde");
        }
      }

      if (P.updateBoss(state, e, step)) continue; // stands still while it winds up

      // Enemy Ranged Fire (human shooters and tank)
      if (e.def.rangedAttackRange) {
        e.rangedCooldown -= step;
        if (e.rangedCooldown <= 0) {
          const targetUnit = P.findClosestFriendly(state, e.x, e.y, e.def.rangedAttackRange);
          if (targetUnit) {
            e.rangedCooldown = e.def.rangedCooldown;
            state.enemyShots.push({
              x1: e.x, y1: e.y - 14, x2: targetUnit.unit.x, y2: targetUnit.unit.y - 10,
              isTank: !!e.def.isTank, life: 0.22, maxLife: 0.22,
            });
            P.damageFriendly(state, targetUnit.unit, e.def.rangedDamage, targetUnit.isHero);
            if (e.def.isTank) {
              P.addParticles(state, targetUnit.unit.x, targetUnit.unit.y, 12, "#ff9033", 20, 85, 2.5, 5, 0.45);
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
          e.attackCooldown = e.def.attackRate * U.rand(0.9, 1.1);
          e.attackAnimTimer = 0.32;
          if (e.def.cleaveRadius) {
            state.soldiers.forEach(function (sol) {
              if (sol.alive && U.dist(e.x, e.y, sol.x, sol.y) <= e.def.cleaveRadius) {
                P.damageFriendly(state, sol, e.def.damage, false, e.x);
              }
            });
            if (state.hero.alive && U.dist(e.x, e.y, state.hero.x, state.hero.y) <= e.def.cleaveRadius) {
              P.damageFriendly(state, state.hero, e.def.damage, true, e.x);
            }
            state.screenShake = Math.max(state.screenShake, 4);
          } else {
            P.damageFriendly(state, blocker, e.def.damage, blockerIsHero, e.x);
          }
          if (e.def.isInfectious && blocker.alive) blocker.sickTime = 4;
        }
        continue;
      }

      if (e.leaving || P.holdsCover(state, e, step)) continue;

      // Advance along path
      const pathData = state.paths[e.pathIndex] || state.paths[0];
      let slowEff = e.slowFactor;
      if (e.def.isWhisperer && e.hp > e.maxHp * 0.5) slowEff = 1.0;
      let speedMult = state.frenzyTimer > 0 ? 1.12 : 1.0;
      if (P.isInNeganAura(state, e.x, e.y)) speedMult *= 0.85;
      for (let w = 0; w < whisperers.length; w++) {
        if (whisperers[w].id !== e.id && U.dist(e.x, e.y, whisperers[w].x, whisperers[w].y) <= 110) {
          speedMult *= 1.14; break;
        }
      }

      if (e.def.enrageSpeed && e.hp < e.maxHp * 0.5) speedMult *= e.def.enrageSpeed;

      const diffSpeed = (state.diffCfg && state.diffCfg.speedMult) || 1.0;
      const moveSpeed = e.def.speed * slowEff * speedMult * diffSpeed * P.noiseSpeedMult(state);
      e.pathDist += moveSpeed * step;
      e.isMoving = true;
      e.animPhase += moveSpeed * step;

      if (e.pathDist >= pathData.totalLength) {
        e.alive = false;
        P.releaseEnemyBlockers(state, e);
        if (!e.isHordeBonus) {
          if (e.waveNum === state.waveIndex) state.waveKilledEnemies += 1;
          if (e.waveNum) P.recordWaveEnemyResolved(state, e.waveNum, true);
        }
        state.waveLeaks = (state.waveLeaks || 0) + 1;
        state.lives = Math.max(0, state.lives - e.def.lifeCost);
        state.screenShake = Math.max(state.screenShake, 7);
        P.addFloatingText(state, U.WIDTH - 75, state.level.sanctuaryY || 340, "-" + e.def.lifeCost + " LEBEN!", "#ff4d4d", 16);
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

  Object.assign(P, {
    updateEnemies: updateEnemies,
  });
})(window.Deadhold);
