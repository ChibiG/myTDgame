// Barricade fighters, scouts and Daryl's dog
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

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
          P.releaseEngagement(state, s);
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
          const tower = s.towerId ? P.getTowerById(state, s.towerId) : null;
          s.alive = true;
          s.hp = s.maxHp;
          s.x = s.isCompanionDog ? state.hero.x : tower ? tower.x : s.homeX;
          s.y = s.isCompanionDog ? state.hero.y : tower ? tower.y : s.homeY;
          s.engagedEnemyId = null;
          P.addParticles(state, s.x, s.y, 8, "#a6d48a", 15, 55, 2, 3.5, 0.4);
        }
        continue;
      }

      let engaged = P.getEnemyById(state, s.engagedEnemyId);
      if (!engaged) {
        s.engagedEnemyId = null;
        const cand = P.findMeleeCandidate(state, s.homeX, s.homeY, s.isCompanionDog ? 125 : 82);
        if (cand) {
          engaged = cand;
          s.engagedEnemyId = cand.id;
          s.engageSide = s.x >= cand.x ? 1 : -1;
          if (!cand.engagedBy) cand.engagedBy = s.id;
        }
      }

      if (engaged) {
        // Take over when the first blocker fell, otherwise the enemy would walk on mid-fight
        if (!engaged.engagedBy) engaged.engagedBy = s.id;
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
            s.animPhase += mv;
          }
        }

        if (distToEnemy <= 40 && s.attackCooldown <= 0) {
          const auraBuff = P.isInHeroLeaderAura(state, s.x, s.y);
          s.attackCooldown = s.attackRate * U.rand(0.92, 1.08) / (auraBuff ? 1.2 : 1.0);
          s.slashTimer = 0.26;
          s.attackAnimTimer = 0.34;
          const dmg = Math.round(s.damage * (auraBuff ? 1.18 : 1.0));
          const tower = s.towerId ? P.getTowerById(state, s.towerId) : null;
          if (s.isCompanionDog) {
            P.applyBleed(engaged, 10, 2.5, { source: "hero" });
          }
          P.addParticles(state, (s.x + engaged.x) * 0.5, (s.y + engaged.y) * 0.5 - 10, 4, s.style === "riot_wall" ? "#9bd6ff" : "#e3d6b8", 18, 58, 1.8, 3.5, 0.24);
          P.damageEnemy(state, engaged, dmg, "physical", s.style === "scav_squad" ? 0.25 : 0.05, {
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
          s.animPhase += mv;
        }
        s.outOfCombatTimer += step;
        if (s.outOfCombatTimer > 2.8 && s.hp < s.maxHp) {
          s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.10 * step);
        }
      }
    }
  }

  Object.assign(P, {
    updateSoldiers: updateSoldiers,
  });
})(window.Deadhold);
