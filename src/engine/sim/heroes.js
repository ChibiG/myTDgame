// Heroes: movement, melee, shots, special attacks, ultimates and experience
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  function heroBonus(hero, stat) {
    return DH.DATA.heroSkillBonus(hero.cfg, hero.skills, stat);
  }

  /** Value from cfg.ultimateBuff while the ultimate is running, otherwise the fallback. */
  function ultimateBuff(hero, key, fallback) {
    const buff = hero.cfg.ultimateBuff;
    return hero.ultimateBuffTimer > 0 && buff && buff[key] !== undefined ? buff[key] : fallback;
  }

  function heroSay(state, text) {
    state.hero.speechText = text;
    state.hero.speechTimer = 2.6;
  }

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
    P.releaseEngagement(state, h);
    if (Math.random() < 0.45) heroSay(state, U.pick(h.cfg.quotes.move));
    DH.ENGINE.Audio.play("click");
  }

  // One entry per hero id: what the ultimate does. A new hero only needs an entry here.
  const HERO_ULTIMATES = {
    rick: function (state, h) {
      h.ultimateBuffTimer = 5.5;
      h.rapidShotsLeft = 6;
      h.rapidShotTimer = 0.05;
      h.rapidShotMode = "rick_pistol";
      const healAmt = Math.round(h.maxHp * 0.45);
      h.hp = Math.min(h.maxHp, h.hp + healAmt);
      P.addFloatingText(state, h.x, h.y - 36, "+" + healAmt + " HP", "#7ef27e", 13);
      state.soldiers.forEach(function (s) {
        if (s.alive && U.dist(h.x, h.y, s.x, s.y) <= 215) {
          s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.45));
        }
      });
      state.enemies.forEach(function (e) {
        if (e.alive && U.dist(h.x, h.y, e.x, e.y) <= 160) {
          P.applySlow(e, 0.45, 3.0);
        }
      });
    },
    daryl: function (state, h) {
      h.rapidShotsLeft = 3;
      h.rapidShotTimer = 0.04;
      h.rapidShotMode = "daryl_explosive";
      h.ultimateBuffTimer = 3.0;
    },
    michonne: function (state, h) {
      const cfg = h.cfg;
      h.ultimateBuffTimer = 5.5;
      const bladeMult = 1 + heroBonus(h, "meleeDamage");
      const dmg = Math.round((cfg.meleeDamage + (h.level - 1) * cfg.meleeDmgPerLevel) * bladeMult * 2.4);
      state.enemies.forEach(function (e) {
        if (e.alive && U.dist(h.x, h.y, e.x, e.y) <= 130) {
          P.damageEnemy(state, e, dmg, "physical", 1.0, { source: "hero", crit: true });
          P.applyBleed(e, 24, 4.0, { source: "hero" });
        }
      });
      h.slashTimer = 0.35;
      h.attackAnimTimer = 0.34;
      DH.ENGINE.Audio.play("cleave");
    },
    negan: function (state, h) {
      const cfg = h.cfg;
      h.ultimateBuffTimer = 5.5;
      state.neganTributeTimer = 6.0;
      setHeroStance(state, "melee");
      h.attackAnimTimer = 0.34;
      const batMult = 1 + heroBonus(h, "meleeDamage");
      const shockRad = 155;
      const stunDur = 2.5 + heroBonus(h, "stunTime");
      const dmg = Math.round((cfg.meleeDamage + (h.level - 1) * cfg.meleeDmgPerLevel) * batMult * 3.1);
      P.addShockwave(state, h.x, h.y - 4, shockRad, "#ff7832");
      state.enemies.forEach(function (e) {
        if (e.alive && U.dist(h.x, h.y, e.x, e.y) <= shockRad) {
          e.armor = Math.max(0, e.armor - 0.35);
          if (!e.def.isBoss) e.stunTimer = Math.max(e.stunTimer, stunDur);
          else P.applySlow(e, 0.5, stunDur);
          const blast = { x: h.x, y: h.y, force: 255 };
          P.damageEnemy(state, e, dmg, "explosive", 0.7, { source: "hero", crit: true, blast: blast });
          if (e.alive) P.applyBlastKnockback(state, e, h.x, h.y, 255);
        }
      });
      state.screenShake = Math.max(state.screenShake, 11);
      P.addDecal(state, h.x, h.y + 4, "scorch", 42);
      DH.ENGINE.Audio.play("baseball");
    },
  };

  function castHeroUltimate(state) {
    const h = state.hero;
    const cfg = h.cfg;
    if (!h.alive || h.ultimateCooldown > 0) return false;

    h.ultimateCooldown = Math.max(10, (cfg.ultimateCooldown - heroBonus(h, "ultimateCooldown")) * state.mods.heroUltCdMult);
    heroSay(state, U.pick(cfg.quotes.ultimate));
    DH.ENGINE.Audio.play("ultimate");

    if (HERO_ULTIMATES[h.heroId]) HERO_ULTIMATES[h.heroId](state, h);

    state.noiseRipples.push({
      x: h.x, y: h.y, radius: 14, maxRadius: 170,
      life: 0.55, maxLife: 0.55, color: cfg.accentColor || "rgba(246, 196, 83, 0.85)",
    });
    P.addParticles(state, h.x, h.y - 10, 24, cfg.accentColor || "#f6d465", 40, 150, 2.5, 5.5, 0.7);
    return true;
  }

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
      P.addParticles(state, h.x, h.y - 12, 26, "#ffd859", 40, 145, 3, 6, 0.85);
      P.addFloatingText(state, h.x, h.y - 44, h.name.split(" ")[0].toUpperCase() + " LEVEL " + h.level + "! (+1 SKILL)", "#ffe066", 15);
      heroSay(state, U.pick(cfg.quotes.levelUp));
      DH.ENGINE.Audio.play("levelup");
      if (DH.UI.showAlert) {
        DH.UI.showAlert("⬆️ " + h.name + " erreicht Stufe " + h.level + "! +1 Skill-Punkt (Klick auf ⚡)!", "info", 3.4);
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
    P.addParticles(state, h.x + h.facing * 12, h.y - 22, 6, newStance === "melee" ? "#e6f4ff" : "#ffe066", 20, 70, 1.5, 3.2, 0.28);
    if (newStance === "melee") {
      DH.ENGINE.Audio.play("draw_blade");
    }
    if ((h.stanceLabelCd || 0) <= 0) {
      h.stanceLabelCd = 2.0;
      const lbl = newStance === "melee"
        ? cfg.meleeStanceLabel
        : cfg.rangedStanceLabel;
      P.addFloatingText(state, h.x, h.y - 44, lbl, newStance === "melee" ? "#ff9e5e" : "#ffe485", 11);
    }
  }

  // Automatic special attacks. "melee" replaces a melee swing, "ranged" replaces a shot.
  const HERO_MELEE_SKILLS = {
    michonne: function (state, h, engaged, dmg) {
      const cfg = h.cfg;
      const spinRad = 76;
      state.enemies.forEach(function (e) {
        if (e.alive && U.dist(h.x, h.y, e.x, e.y) <= spinRad) {
          P.damageEnemy(state, e, dmg * 1.9, "physical", 0.75, { source: "hero", crit: true });
          P.applyBleed(e, 18, 3.2, { source: "hero" });
        }
      });
      heroSay(state, U.pick(cfg.quotes.skill));
      DH.ENGINE.Audio.play("cleave");
    },
    negan: function (state, h, engaged, dmg) {
      const cfg = h.cfg;
      if (!engaged.def.isBoss) {
        engaged.pathDist = Math.max(0, engaged.pathDist - 58);
        engaged.stunTimer = Math.max(engaged.stunTimer, 1.8 + heroBonus(h, "stunTime"));
      }
      engaged.armor = Math.max(0, engaged.armor - 0.25);
      const hrBlast = { x: h.x, y: h.y, force: 235 };
      P.damageEnemy(state, engaged, dmg * 2.1, "physical", 0.65, { source: "hero", crit: true, blast: hrBlast });
      if (engaged.alive) P.applyBlastKnockback(state, engaged, h.x, h.y, 235);
      P.addShockwave(state, engaged.x, engaged.y - 6, 56, "#ffb547");
      heroSay(state, U.pick(cfg.quotes.skill));
      DH.ENGINE.Audio.play("baseball");
      state.screenShake = Math.max(state.screenShake, 5.5);
    },
  };

  const HERO_RANGED_SKILLS = {
    rick: function (state, h, target, dmg) {
      fireHeroBullet(state, target, dmg * h.cfg.headshotMultiplier, true);
    },
    daryl: function (state, h, target, dmg) {
      fireDarylPoisonBolt(state, target, dmg * 1.6);
    },
  };

  function updateHero(state, step) {
    const h = state.hero;
    const cfg = h.cfg;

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
        P.addShockwave(state, h.x, h.y, 92, cfg.accentColor || "#ffd447");
        P.addParticles(state, h.x, h.y - 8, 24, cfg.accentColor || "#f6c453", 35, 130, 2.5, 5.5, 0.72);
        state.enemies.forEach(function (e) {
          if (e.alive && U.dist(h.x, h.y, e.x, e.y) <= 90) P.applyBlastKnockback(state, e, h.x, h.y, 155);
        });
        P.addFloatingText(state, h.x, h.y - 42, "⚡ WIEDER AUF DEN BEINEN!", "#ffe57a", 15);
        heroSay(state, "Ich bin noch nicht fertig!");
        DH.ENGINE.Audio.play("levelup");
      }
      return;
    }

    let engaged = P.getEnemyById(state, h.engagedEnemyId);
    if (!engaged) h.engagedEnemyId = null;

    // Single-Attribute Hero Skill Bonuses (1 bold, unmistakable stat per skill!)
    const moveSpd = cfg.moveSpeed + heroBonus(h, "moveSpeed");
    const rangedMult = 1 + heroBonus(h, "rangedDamage");
    const meleeMult = 1 + heroBonus(h, "meleeDamage");
    const effRange = (cfg.rangedRange || 0) + heroBonus(h, "range");

    if (h.rapidShotsLeft > 0) {
      h.rapidShotTimer -= step;
      if (h.rapidShotTimer <= 0) {
        const range = (effRange || 200) + 60;
        const target = h.rapidShotMode === "daryl_explosive"
          ? P.findStrongestEnemyInRange(state, h.x, h.y, range)
          : P.findClosestEnemy(state, h.x, h.y, range);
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
        const spd = moveSpd * ultimateBuff(h, "moveSpeed", 1);
        const moveAmt = Math.min(distToTarget, spd * step);
        h.x += dx * moveAmt; h.y += dy * moveAmt;
        if (Math.abs(dx) > 0.15) h.facing = dx >= 0 ? 1 : -1;
        h.isMoving = true;
        h.animPhase += step * 8.8;
        if (Math.random() < step * 9) {
          P.addParticles(state, h.x - h.facing * 5, h.y + 5, 1, "#bfa989", 8, 26, 2.0, 3.8, 0.28);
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
        if (h.scavengeProgress === 0) P.beginScavenge(state);
        h.scavengeProgress += step;
        h.scavengeFxTimer = (h.scavengeFxTimer || 0) - step;
        h.facing = spot.x >= h.x ? 1 : -1;
        if (h.scavengeFxTimer <= 0) {
          h.scavengeFxTimer = 0.34;
          P.addParticles(state, spot.x + U.rand(-16, 16), spot.y - 6, 4, "#f6d465", 25, 80, 2, 4, 0.4);
          P.addParticles(state, spot.x + U.rand(-12, 12), spot.y, 2, "#cfc5b2", 15, 45, 2.5, 4.5, 0.35);
          DH.ENGINE.Audio.play("scavenge_tick");
        }
        if (h.scavengeProgress >= h.scavengeDuration) {
          P.completeScavenge(state, spot);
          h.scavengeTargetId = null;
          h.scavengeProgress = 0;
        }
        return;
      }
    }

    // Engage melee enemy with STICKY SIDE LOCK (fixes left-right oscillation 100%!)
    if (!engaged) {
      const engageRange = cfg.engageRange || 68;
      const cand = P.findMeleeCandidate(state, h.homeX, h.homeY, engageRange);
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
        P.releaseEngagement(state, h);
        engaged = null;
      }
    }

    if (engaged) {
      if (!engaged.engagedBy) engaged.engagedBy = h.id;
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
        const rateMult = ultimateBuff(h, "attackSpeed", 1);
        h.attackCooldown = cfg.meleeRate / rateMult;
        h.meleeSwingCount += 1;
        h.slashTimer = 0.30;
        h.attackAnimTimer = 0.34;
        const dmg = Math.round((cfg.meleeDamage + (h.level - 1) * cfg.meleeDmgPerLevel) * meleeMult);
        P.addParticles(state, (h.x + engaged.x) * 0.5, (h.y + engaged.y) * 0.5 - 10, 5, "#e6d8b5", 20, 65, 2, 4, 0.28);

        if (HERO_MELEE_SKILLS[h.heroId] && h.autoSkillCooldown <= 0) {
          h.autoSkillCooldown = cfg.autoSkillCooldown;
          HERO_MELEE_SKILLS[h.heroId](state, h, engaged, dmg);
          return;
        }

        const cleaveN = cfg.cleaveEveryNth || 99;
        const shred = cfg.armorShredOnHit || 0;
        if (h.meleeSwingCount % cleaveN === 0) {
          let hits = 0;
          const maxTargets = cfg.cleaveTargets || 3;
          state.enemies.forEach(function (e) {
            if (e.alive && hits < maxTargets && U.dist(h.x, h.y, e.x, e.y) <= (cfg.cleaveRadius || 48) + e.def.radius) {
              if (shred) e.armor = Math.max(0, e.armor - shred);
              const pierce = ultimateBuff(h, "armorPierce", 0.35);
              P.damageEnemy(state, e, dmg * (cfg.cleaveDamageMult || 1.45), "physical", pierce, { source: "hero" });
              P.applyBleed(e, 12 + h.level * 2, 3.0, { source: "hero" });
              hits++;
            }
          });
          P.addParticles(state, engaged.x, engaged.y - 6, 10, "#e53935", 35, 110, 2, 4.5, 0.38);
          DH.ENGINE.Audio.play(cfg.meleeSound || "cleave");
        } else {
          if (shred) engaged.armor = Math.max(0, engaged.armor - shred);
          P.damageEnemy(state, engaged, dmg, "physical", 0.25, { source: "hero" });
          DH.ENGINE.Audio.play(cfg.meleeSound || "slash");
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
      if (cfg.hasRanged && !cfg.prefersMelee) setHeroStance(state, "ranged");
      else if (cfg.prefersMelee && h.muzzleTimer <= 0 && h.attackCooldown <= 0.2) setHeroStance(state, "melee");
    }

    if (cfg.hasRanged && h.attackCooldown <= 0) {
      const target = P.findClosestEnemy(state, h.x, h.y, effRange);
      if (target) {
        setHeroStance(state, "ranged");
        if (h.facingLockTimer <= 0 && Math.abs(target.x - h.x) > 10) {
          h.facing = target.x >= h.x ? 1 : -1;
          h.facingLockTimer = 0.25;
        }
        const baseDmg = Math.round((cfg.rangedDamage + (h.level - 1) * cfg.rangedDmgPerLevel) * rangedMult);
        if (HERO_RANGED_SKILLS[h.heroId] && h.autoSkillCooldown <= 0) {
          h.autoSkillCooldown = cfg.autoSkillCooldown;
          h.attackCooldown = cfg.rangedRate;
          HERO_RANGED_SKILLS[h.heroId](state, h, target, baseDmg);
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
      P.addNoise(state, isHeadshot ? cfg.rangedNoise * 1.4 : cfg.rangedNoise, h.x, h.y);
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
    P.addNoise(state, 9, target.x, target.y);
    DH.ENGINE.Audio.play("crossbow");
    state.projectiles.push({
      id: "pr_" + U.nextId(),
      x: h.x, y: h.y - 12, tx: target.x, ty: target.y - 10, targetId: target.id,
      speed: 680, damage: dmg, damageType: "explosive", armorPierce: 0.65,
      splashRadius: 96, stunDuration: 1.2,
      style: "mortar", source: "hero",
    });
  }

  Object.assign(P, {
    heroBonus: heroBonus,
    ultimateBuff: ultimateBuff,
    heroSay: heroSay,
    isInHeroLeaderAura: isInHeroLeaderAura,
    isInNeganAura: isInNeganAura,
    commandHeroMove: commandHeroMove,
    castHeroUltimate: castHeroUltimate,
    grantHeroXp: grantHeroXp,
    updateHero: updateHero,
  });
})(window.Deadhold);
