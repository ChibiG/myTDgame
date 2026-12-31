// Towers, heroes, defenders and enemies
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

  /** A boss has knocked the tower out: sparks and a bar that shows how long it lasts. */
  function drawTowerStun(ctx, tower, state) {
    ctx.fillStyle = "rgba(20, 16, 14, 0.38)";
    ctx.beginPath(); ctx.ellipse(0, -18, 34, 42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffd447"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const a = state.time * 5 + i * 2.1;
      const x = Math.cos(a) * 28;
      const y = -56 + Math.sin(a) * 8;
      ctx.beginPath(); ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 1, y); ctx.lineTo(x - 2, y + 2); ctx.lineTo(x + 5, y + 7); ctx.stroke();
    }
    P.drawMiniHpBar(ctx, 0, -76, 46, 5, U.clamp(tower.stunTimer / 3, 0, 1), "#ff6a4d");
    ctx.font = "900 9px Segoe UI, sans-serif"; ctx.textAlign = "center";
    ctx.lineWidth = 3; ctx.strokeStyle = "#1a1208"; ctx.strokeText("LAHMGELEGT", 0, -82);
    ctx.fillStyle = "#ffb199"; ctx.fillText("LAHMGELEGT", 0, -82);
  }

  function drawTower(ctx, tower, state) {
    const Assets = DH.ENGINE.Assets;
    const def = DH.DATA.TOWERS[tower.defId];
    const eff = DH.ENGINE.Sim.getEffectiveTowerStats(state, tower);
    const selected = state.selection && state.selection.type === "tower" && state.selection.id === tower.id;
    const img = Assets && Assets.get(Assets.towerSpriteKey(tower.defId));

    ctx.save();
    ctx.translate(tower.x, tower.y);

    // Rich dark contact shadow grounding the tower onto the painted pad
    ctx.fillStyle = "rgba(18, 12, 7, 0.48)";
    ctx.beginPath(); ctx.ellipse(0, 13, 38, 20, 0, 0, Math.PI * 2); ctx.fill();

    if (selected || state.hoverTowerId === tower.id) {
      ctx.strokeStyle = selected ? "#ffd95c" : "rgba(255, 236, 170, 0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 11, 39, 21, 0, 0, Math.PI * 2); ctx.stroke();
    }

    const baseHeight = def.tier === 4 ? 100 : def.tier === 3 ? 93 : def.tier === 2 ? 84 : 76;

    // 1. TOWER CONSTRUCTION ANIMATION (wooden scaffold + rising clipped tower + hammer + progress bar!)
    if (tower.buildTimer > 0) {
      const p = U.clamp(1 - tower.buildTimer / Math.max(0.01, tower.buildDuration || 0.85), 0, 1);
      // Clip tower rising up from foundation
      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-68, 22 - p * (baseHeight + 12), 136, p * (baseHeight + 12) + 8);
        ctx.clip();
        P.drawSpriteAnchored(ctx, img, 0, 22 + (1 - p) * 14, baseHeight, false, 0, 1, 1);
        ctx.restore();
      }
      // Chunky Kingdom-Rush wooden construction scaffolding
      const scafH = 22 + p * 44;
      ctx.strokeStyle = "#301e11"; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-28, 16); ctx.lineTo(-26, 16 - scafH);
      ctx.moveTo(28, 16); ctx.lineTo(26, 16 - scafH);
      ctx.moveTo(-30, 16 - scafH * 0.55); ctx.lineTo(30, 16 - scafH * 0.55);
      ctx.moveTo(-26, 14); ctx.lineTo(26, 16 - scafH * 0.8);
      ctx.stroke();
      ctx.strokeStyle = "#9c703c"; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-28, 16); ctx.lineTo(-26, 16 - scafH);
      ctx.moveTo(28, 16); ctx.lineTo(26, 16 - scafH);
      ctx.moveTo(-30, 16 - scafH * 0.55); ctx.lineTo(30, 16 - scafH * 0.55);
      ctx.moveTo(-26, 14); ctx.lineTo(26, 16 - scafH * 0.8);
      ctx.stroke();

      // Swinging cartoon hammer above scaffold!
      const swing = Math.sin(state.time * 24) * 0.7;
      ctx.save();
      ctx.translate(0, 10 - scafH);
      ctx.rotate(swing);
      ctx.fillStyle = "#8a5a2b"; ctx.strokeStyle = "#1a1109"; ctx.lineWidth = 1.6;
      P.roundRect(ctx, -2, -16, 4, 18, 1.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#8d99a3";
      P.roundRect(ctx, -9, -22, 18, 8, 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      // Crisp construction progress bar
      P.drawMiniHpBar(ctx, 0, 23, 46, 5.5, p, "#ffd447");
      ctx.restore();
      return;
    }

    // 2. Snappy spring-damped recoil kick & elastic upgrade pop (using dedicated Lv1/Lv2/Lv3/Lv4 sprites!)
    const recoil = tower.muzzleTimer > 0 ? Math.sin((tower.muzzleTimer / 0.19) * Math.PI) : 0;
    const upBounce = tower.upgradeAnimTimer > 0
      ? Math.sin((1 - tower.upgradeAnimTimer / Math.max(0.01, tower.upgradeAnimDuration || 0.55)) * Math.PI)
      : 0;
    const sx = 1 + recoil * 0.068 - upBounce * 0.11;
    const sy = 1 - recoil * 0.055 + upBounce * 0.18;
    const kickX = recoil > 0 ? -Math.cos(tower.aimAngle || 0) * recoil * 3.8 : 0;
    const kickY = recoil > 0 ? -Math.sin(tower.aimAngle || 0) * recoil * 2.1 : 0;
    const kickTilt = recoil > 0 ? -Math.cos(tower.aimAngle || 0) * recoil * 0.045 : 0;

    // Color-coded Role Base Ring + Tier-Visual Foundation Fortifications (Lv 1 -> Lv 2 -> Lv 3 -> Lv 4!)
    const roleMeta = (DH.DATA.TOWER_ROLES && DH.DATA.TOWER_ROLES[def.baseType]) || { color: "#e8c468", badgeIcon: def.icon };

    // Lv 2 / Lv 3 / Lv 4 reinforced riveted steel base collar (clearly reinforces tier jump!)
    if (def.tier >= 2) {
      ctx.fillStyle = def.tier >= 3 ? "rgba(46, 52, 60, 0.92)" : "rgba(62, 54, 44, 0.88)";
      ctx.strokeStyle = "#18130e";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 12, def.tier >= 3 ? 39 : 36, def.tier >= 3 ? 21 : 19.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Metallic armor trim & corner rivets around the base plate
      ctx.strokeStyle = def.tier === 4 ? "#ffd447" : def.tier === 3 ? "#f0ba42" : "#b8c4cf";
      ctx.lineWidth = def.tier >= 3 ? 2.4 : 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 11.5, def.tier >= 3 ? 35.5 : 32.5, def.tier >= 3 ? 18.5 : 17, 0, 0, Math.PI * 2);
      ctx.stroke();

      const rivetCount = def.tier >= 3 ? 8 : 6;
      ctx.fillStyle = def.tier >= 3 ? "#ffe07d" : "#dce5ec";
      for (let rv = 0; rv < rivetCount; rv++) {
        const ra = (rv / rivetCount) * Math.PI * 2 + 0.35;
        ctx.beginPath();
        ctx.arc(Math.cos(ra) * 33.5, 11.5 + Math.sin(ra) * 17.5, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.strokeStyle = roleMeta.color;
    ctx.lineWidth = selected ? 3.5 : def.tier >= 2 ? 2.5 : 2.1;
    ctx.globalAlpha = selected ? 0.95 : 0.78;
    ctx.beginPath(); ctx.ellipse(0, 12, def.tier >= 3 ? 40 : def.tier === 2 ? 37 : 33, def.tier >= 3 ? 22 : def.tier === 2 ? 20 : 17.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;

    // Clean horizontal facing flip toward target using dedicated per-tier hand-inked sprite!
    const shouldFlip = !def.isBarricade && def.id !== "tesla_coil" && def.id !== "decoy_mast" && tower.facing < 0;

    if (img) {
      P.drawSpriteAnchored(ctx, img, kickX, 22 + kickY, baseHeight, shouldFlip, kickTilt, sx, sy);
    }

    // Subtle Living Tower Idle Ambiance (curling chem fumes, electric micro-sparks, subtle Tier 3+ beacon shimmer!)
    if (def.baseType === "chem") {
      const fumeCol = def.id === "acid_lab" ? "rgba(165, 255, 85, " : "rgba(218, 210, 196, ";
      for (let sm = 0; sm < 3; sm++) {
        const cyc = ((state.time * 0.75 + sm * 0.33 + tower.x * 0.01) % 1);
        const fx = (shouldFlip ? -1 : 1) * 6 + Math.sin(state.time * 2.5 + sm * 2.1) * (4 + cyc * 6);
        const fy = -baseHeight + 22 - cyc * 22;
        const rad = 3.2 + cyc * 4.5;
        ctx.fillStyle = fumeCol + ((1 - cyc) * 0.38).toFixed(2) + ")";
        ctx.beginPath(); ctx.arc(fx, fy, rad, 0, Math.PI * 2); ctx.fill();
      }
    } else if (def.id === "tesla_coil" || def.id === "traps_3") {
      const sparkPhase = Math.sin(state.time * 19 + tower.x);
      if (sparkPhase > 0.55) {
        ctx.strokeStyle = "rgba(140, 244, 255, 0.85)";
        ctx.lineWidth = 1.6;
        const syTop = -baseHeight + 22;
        ctx.beginPath();
        ctx.moveTo(-9, syTop + 4);
        ctx.lineTo(-2, syTop - 4 + Math.sin(state.time * 43) * 3);
        ctx.lineTo(8, syTop + 2);
        ctx.stroke();
      }
    } else if (def.tier >= 3 && (def.baseType === "watchtower" || def.baseType === "barricade")) {
      const glow = 0.25 + 0.25 * Math.sin(state.time * 3.4 + tower.x);
      ctx.fillStyle = "rgba(255, 224, 110, " + glow.toFixed(2) + ")";
      ctx.beginPath(); ctx.arc(0, -baseHeight + 26, 8, 0, Math.PI * 2); ctx.fill();
    }

    if (upBounce > 0.05) {
      ctx.strokeStyle = "rgba(255, 220, 90, " + (upBounce * 0.85).toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 8, 34 + upBounce * 18, 19 + upBounce * 10, 0, 0, Math.PI * 2); ctx.stroke();
    }

    // Crisp comic muzzle flash positioned naturally at the sprite's firing point
    if (tower.muzzleTimer > 0 && !def.isBarricade && def.id !== "decoy_mast") {
      let fx = Math.cos(tower.aimAngle || 0) * 20;
      let fy = -36 + Math.sin(tower.aimAngle || 0) * 10;
      if (def.id === "tesla_coil") { fx = 0; fy = -58; }
      else if (def.baseType === "artillery") { fy = -22 + Math.sin(tower.aimAngle || 0) * 8; }
      else if (def.baseType === "watchtower") { fy = -44 + Math.sin(tower.aimAngle || 0) * 8; }
      const col = def.id === "tesla_coil" ? "#8cf0ff" : def.id === "acid_lab" ? "#a6ff45" : def.id === "flamethrower" ? "#ff7b1c" : "#ffe066";
      ctx.save();
      ctx.translate(fx, fy);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(0, 0, def.baseType === "artillery" ? 13 : 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(0, 0, def.baseType === "artillery" ? 5.5 : 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Crisp Color-Coded Role Pill + Distinct Roman Tier Medallion (I / II / III / IV) under the tower!
    const tierLabel = def.tier === 4 ? "IV" : def.tier === 3 ? "III" : def.tier === 2 ? "II" : "I";
    const tierBg = def.tier === 4 ? "#f5b826" : def.tier === 3 ? "#e09f24" : def.tier === 2 ? "#8da3b8" : "#4b4034";
    const tierTxt = def.tier >= 3 ? "#1b1206" : "#f7f3e8";
    const pipW = def.tier * 8 + 30;
    ctx.fillStyle = "rgba(18, 14, 10, 0.90)";
    ctx.strokeStyle = def.tier >= 3 ? "#ffd447" : roleMeta.color;
    ctx.lineWidth = def.tier >= 3 ? 2 : 1.6;
    P.roundRect(ctx, -pipW / 2, 14, pipW, 14.5, 6.5);
    ctx.fill(); ctx.stroke();

    // Tier badge chip on left of pill
    ctx.fillStyle = tierBg;
    P.roundRect(ctx, -pipW / 2 + 2, 15.8, 18, 11, 4.5);
    ctx.fill();
    ctx.fillStyle = tierTxt;
    ctx.font = "900 9px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(tierLabel, -pipW / 2 + 11, 24.4);

    // Tier dots on right of pill
    for (let p = 0; p < def.tier; p++) {
      const px = -pipW / 2 + 26 + p * 7.8;
      ctx.fillStyle = def.tier >= 3 ? "#ffd447" : roleMeta.color;
      ctx.beginPath(); ctx.arc(px, 21.2, 2.7, 0, Math.PI * 2); ctx.fill();
    }

    if (tower.stunTimer > 0) drawTowerStun(ctx, tower, state);
    if (eff.mutedByDecoy && def.noise > 0) {
      ctx.font = "900 12px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("🔇", -26, -54);
    }
    ctx.restore();
  }

  // Calibrated sprite heights so every hero keeps IDENTICAL body scale across ranged & melee stances!
  const HERO_SPRITE_HEIGHTS = {
    hero_rick: 58,
    hero_rick_melee: 59,
    hero_daryl: 58,
    hero_daryl_melee: 59,
    hero_michonne: 58,
    hero_negan: 58,
    hero_negan_ranged: 58,
  };

  function drawHero(ctx, h, state) {
    const Assets = DH.ENGINE.Assets;
    const stanceKey = h.combatStance === "melee"
      ? (h.cfg.meleeSprite || "hero_" + h.heroId)
      : (h.cfg.rangedSprite || "hero_" + h.heroId);
    const spriteKey = Assets.get(stanceKey) ? stanceKey : "hero_" + h.heroId;
    const img = Assets.get(spriteKey);
    const selected = state.selection && state.selection.type === "hero";
    const accent = h.cfg.accentColor || "#ffd452";
    const drawH = HERO_SPRITE_HEIGHTS[stanceKey] || 58;

    // Walk frames, 3-phase melee swing, ranged shoulder kick & living idle (ZERO size jump on weapon switch!)
    const isScav = !!h.scavengeTargetId;
    const swing = P.evalSwingAnim(h.attackAnimTimer, 0.34, h.facing);
    const recoilP = h.muzzleTimer > 0 ? Math.sin((h.muzzleTimer / 0.16) * Math.PI) : 0;
    const hitP = h.hitAnimTimer > 0 ? Math.sin((h.hitAnimTimer / 0.16) * Math.PI) : 0;

    let strideY = 0;
    let bodyTilt = 0;
    let sqX = swing.sqX;
    let sqY = swing.sqY;
    if (isScav) {
      strideY = Math.abs(Math.sin(state.time * 10)) * 2.0;
      bodyTilt = Math.sin(state.time * 8) * 0.10;
      sqY *= 0.93 + Math.sin(state.time * 10) * 0.03;
      sqX *= 1.04 - Math.sin(state.time * 10) * 0.025;
    } else if (h.isMoving) {
      bodyTilt = 0.07 * h.facing; // the legs and the rise and fall come from the walk frames
    } else {
      // Subtle living combat-ready breathing & weight sway
      const breath = Math.sin(state.time * 2.7);
      sqY *= 1 + breath * 0.02;
      sqX *= 1 - breath * 0.014;
      bodyTilt = Math.sin(state.time * 1.4) * 0.018;
    }

    // Add ranged shoulder kick + hit flinch
    const lungeX = swing.lungeX - recoilP * 4.5 * h.facing + hitP * 2.6 * (h.hitDir || -h.facing);
    const strikeTilt = bodyTilt + swing.tilt - recoilP * 0.08 * h.facing + hitP * 0.09 * (h.hitDir || -h.facing);
    sqX *= 1 + recoilP * 0.05;
    sqY *= 1 - recoilP * 0.04;

    ctx.save();
    ctx.translate(h.x, h.y);

    // Shadow & hero highlight ring
    ctx.fillStyle = "rgba(18, 12, 8, 0.48)";
    ctx.beginPath(); ctx.ellipse(lungeX * 0.4, 5, 19, 9, 0, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = h.ultimateBuffTimer > 0 ? "#ffe55c" : selected ? accent : "rgba(255, 216, 94, 0.65)";
    ctx.lineWidth = selected || h.ultimateBuffTimer > 0 ? 3 : 2;
    ctx.beginPath(); ctx.ellipse(0, 5, 22, 11, 0, 0, Math.PI * 2); ctx.stroke();

    if (img) {
      if (hitP > 0.35) ctx.filter = "brightness(1.38)";
      P.drawFigure(ctx, spriteKey, h.isMoving && !isScav ? "run" : null, h.animPhase, lungeX, 6 - strideY, drawH, h.facing < 0, strikeTilt, sqX, sqY);
      ctx.filter = "none";
    }

    // Crisp multi-layered Hero Melee Slash / Impact Burst!
    if (h.slashTimer > 0) {
      const sAlpha = U.clamp(h.slashTimer / 0.28, 0, 1);
      ctx.save();
      ctx.globalAlpha = sAlpha;
      const sx = 12 * h.facing;
      const sy = -22;
      if (h.heroId === "negan") {
        // Lucille heavy impact starburst!
        ctx.strokeStyle = "#ffaa22"; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(sx + 10 * h.facing, sy, 22 * (1.2 - sAlpha * 0.3), 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#fff2a6";
        ctx.beginPath(); ctx.arc(sx + 10 * h.facing, sy, 9 * sAlpha, 0, Math.PI * 2); ctx.fill();
      } else {
        const col = h.heroId === "michonne" ? "#7beeff" : "#ff4040";
        ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(sx, sy, 29, h.facing > 0 ? -1.15 : Math.PI - 1.15, h.facing > 0 ? 1.15 : Math.PI + 1.15);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(sx, sy, 27, h.facing > 0 ? -0.95 : Math.PI - 0.95, h.facing > 0 ? 0.95 : Math.PI + 0.95);
        ctx.stroke();
      }
      ctx.restore();
    } else if (h.muzzleTimer > 0) {
      ctx.fillStyle = "#fff18a";
      ctx.beginPath(); ctx.arc(24 * h.facing, -24, 8, 0, Math.PI * 2); ctx.fill();
    }

    P.drawMiniHpBar(ctx, 0, -58, 38, 6, h.hp / h.maxHp, "#52e357");

    // Searching: its own bar with a satchel on top of the life bar, the speech bubble moves up
    const isSearching = h.scavengeTargetId && h.scavengeProgress > 0 && h.scavengeDuration > 0;
    if (isSearching) {
      P.drawMiniHpBar(ctx, 0, -68, 38, 5, h.scavengeProgress / h.scavengeDuration, "#ffd447");
      const satchel = Assets.get("prop_satchel");
      if (satchel) P.drawSpriteAnchored(ctx, satchel, -29, -56, 17, false, Math.sin(state.time * 9) * 0.16, 1, 1);
    }

    if (h.speechTimer > 0 && h.speechText) {
      ctx.font = "900 11.5px Segoe UI, sans-serif";
      const tw = ctx.measureText(h.speechText).width + 16;
      ctx.fillStyle = "rgba(252, 247, 232, 0.96)";
      ctx.strokeStyle = "#221a12"; ctx.lineWidth = 2;
      const top = isSearching ? -95 : -88;
      P.roundRect(ctx, -tw / 2, top, tw, 22, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#19130d"; ctx.textAlign = "center";
      ctx.fillText(h.speechText, 0, top + 15);
    }
    ctx.restore();
  }

  function drawHeroKO(ctx, h, state) {
    const Assets = DH.ENGINE.Assets;
    const img = Assets && Assets.get("hero_" + h.heroId);
    const medImg = Assets && Assets.get("prop_firstaid");
    const total = Math.max(1, h.respawnDuration || h.cfg.respawnTime || 16);
    const pct = U.clamp(1 - h.respawnTimer / total, 0, 1);

    ctx.save();
    ctx.translate(h.x, h.y);

    // Shadow & red/gold pulsing recovery circle
    ctx.fillStyle = "rgba(14, 10, 8, 0.50)";
    ctx.beginPath(); ctx.ellipse(0, 5, 24, 11, 0, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = "rgba(180, 45, 38, 0.65)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 5, 25, 12, 0, 0, Math.PI * 2); ctx.stroke();

    // Collapsed hero tilted onto the road (greyed out slightly while knocked out)
    if (img) {
      ctx.save();
      ctx.filter = "saturate(0.42) brightness(0.84)";
      P.drawSpriteAnchored(ctx, img, h.facing * -8, 6, 52, h.facing < 0, h.facing * 1.18, 1, 1);
      ctx.restore();
    }

    // Small hand-inked First-Aid Kit sitting beside the KO'd hero
    if (medImg) {
      P.drawSpriteAnchored(ctx, medImg, -20 * h.facing, 11, 20, false, 0, 1, 1);
    }

    // 3 Animated Golden Comic Dizzy Stars orbiting overhead!
    for (let st = 0; st < 3; st++) {
      const a = state.time * 4.2 + (st * Math.PI * 2) / 3;
      const sx = Math.cos(a) * 16;
      const sy = -28 + Math.sin(a) * 5.5;
      ctx.font = "900 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 2.5; ctx.strokeStyle = "#1a1208"; ctx.strokeText("✦", sx, sy);
      ctx.fillStyle = "#ffe052"; ctx.fillText("✦", sx, sy);
    }

    // Filling Recovery Ring + K.O. Countdown Pill
    const rx = 0, ry = -48;
    ctx.fillStyle = "rgba(22, 16, 12, 0.92)";
    ctx.strokeStyle = "#d44638"; ctx.lineWidth = 2;
    P.roundRect(ctx, -38, ry - 11, 76, 20, 6); ctx.fill(); ctx.stroke();

    // Progress fill inside K.O. pill
    ctx.fillStyle = "rgba(242, 186, 61, 0.35)";
    P.roundRect(ctx, -36, ry - 9, Math.max(0, 72 * pct), 16, 4); ctx.fill();

    ctx.fillStyle = "#ffe6b3";
    ctx.font = "900 10.5px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("💫 K.O. " + Math.ceil(h.respawnTimer) + "s", rx, ry + 3);
    ctx.restore();
  }

  function drawSoldier(ctx, s, state) {
    const Assets = DH.ENGINE.Assets;
    const key = Assets && Assets.soldierSpriteKey ? Assets.soldierSpriteKey(s) : "ally_militia";
    const img = Assets && Assets.get(key);
    const swing = P.evalSwingAnim(s.attackAnimTimer, 0.34, s.facing);
    const jumpArc = s.jumpTimer > 0 ? Math.sin((s.jumpTimer / 0.28) * Math.PI) * 28 : 0;
    const hitP = s.hitAnimTimer > 0 ? Math.sin((s.hitAnimTimer / 0.16) * Math.PI) : 0;

    let bodyTilt = 0;
    let sqX = swing.sqX;
    let sqY = swing.sqY;
    if (s.isMoving) {
      bodyTilt = (s.isCompanionDog ? 0.03 : 0.055) * s.facing;
    } else {
      const tNow = (state && state.time) || 0;
      const breath = Math.sin(tNow * lookOf(s).idle + lookOf(s).phase);
      sqY *= 1 + breath * 0.022;
      sqX *= 1 - breath * 0.015;
    }

    const lungeX = swing.lungeX + hitP * 2.2 * (s.hitDir || -s.facing);
    const tilt = bodyTilt + swing.tilt + hitP * 0.08 * (s.hitDir || -s.facing);

    ctx.save();
    ctx.translate(s.x, s.y);

    const shadowR = s.isCompanionDog ? 15 : s.style === "riot_wall" || s.style === "barricade_3" ? 15 : s.style === "barricade_2" ? 14 : 13;
    ctx.fillStyle = "rgba(18, 12, 8, 0.44)";
    ctx.beginPath(); ctx.ellipse(lungeX * 0.4, 4, shadowR, 6.8, 0, 0, Math.PI * 2); ctx.fill();

    if (img) {
      let h = 42;
      if (s.isCompanionDog) h = 38;
      else if (s.style === "riot_wall") h = 50;
      else if (s.style === "barricade_3") h = 48;
      else if (s.style === "scav_squad") h = 47;
      else if (s.style === "barricade_2" || s.style === "scout_vet") h = 45;
      if (hitP > 0.35) ctx.filter = "brightness(1.45)";
      P.drawFigure(ctx, key, s.isMoving ? (s.isCompanionDog ? "trot" : "run") : null, s.animPhase, lungeX, 5 - jumpArc, h, s.facing < 0, tilt, sqX, sqY);
      ctx.filter = "none";
    }

    if (s.slashTimer > 0) {
      const sAlpha = U.clamp(s.slashTimer / 0.26, 0, 1);
      ctx.save();
      ctx.globalAlpha = sAlpha;
      const col = s.style === "riot_wall"
        ? "#6ec8ff"
        : s.style === "scav_squad"
          ? "#ff6b82"
          : s.style === "barricade_3"
            ? "#ffe164"
            : s.style === "barricade_2"
              ? "#ffd07a"
              : s.isCompanionDog
                ? "#ffd966"
                : "#f2f8ff";
      const lw = s.style === "riot_wall" || s.style === "barricade_3" ? 5.6 : s.style === "barricade_2" || s.style === "scav_squad" ? 4.6 : 3.6;
      const rad = s.style === "barricade_3" || s.style === "riot_wall" ? 23 : s.style === "barricade_2" || s.style === "scav_squad" ? 21 : 18;
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(10 * s.facing, -18, rad, s.facing > 0 ? -1.05 : Math.PI - 1.05, s.facing > 0 ? 1.05 : Math.PI + 1.05);
      ctx.stroke();
      if (s.style === "barricade_3" || s.style === "scav_squad" || s.style === "riot_wall") {
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(10 * s.facing, -18, rad - 2, s.facing > 0 ? -0.85 : Math.PI - 0.85, s.facing > 0 ? 0.85 : Math.PI + 0.85);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (s.hp < s.maxHp || s.isScout) {
      P.drawMiniHpBar(ctx, 0, -44, 26, 4.5, s.hp / s.maxHp, s.isCompanionDog ? "#f0b958" : s.isScout ? "#8de864" : "#58b7f5");
    }
    ctx.restore();
  }

  /** Small differences in size, step and posture, so a group does not move like one figure. Only for the picture. */
  function lookOf(unit) {
    if (!unit.look) {
      unit.look = { size: U.rand(0.94, 1.07), step: U.rand(0.88, 1.14), lean: U.rand(-0.045, 0.045), idle: U.rand(2.5, 4.2), phase: U.rand(0, 6.28) };
    }
    return unit.look;
  }

  function gaitOf(e) {
    if (e.def.gait) return e.def.gait;
    return e.def.isBoss ? "stomp" : "shamble";
  }

  function drawEnemy(ctx, e, state) {
    const Assets = DH.ENGINE.Assets;
    const def = e.def;
    const spriteKey = Assets.enemySpriteKey(e.typeId, e.damageStage || 0);
    const img = Assets.get(spriteKey);
    const selected = state.selection && state.selection.type === "enemy" && state.selection.id === e.id;

    const look = lookOf(e);
    const size = DH.ENGINE.SimParts.isTough(def) ? 1 : look.size;

    // Walk frames by type (see gaitOf) + 3-Phase Bite & Tactile Hit Squash!
    let strideY = 0;
    let lean = 0;
    let sqX = 1;
    let sqY = 1;
    if (e.isMoving) {
      if (def.isTank) {
        const rumble = Math.sin(e.animPhase * 0.6);
        strideY = rumble * 0.5;
        sqY = 1 + rumble * 0.012;
      } else {
        const gait = gaitOf(e);
        lean = (gait === "run" ? 0.05 : gait === "shamble" && e.damageStage >= 2 ? 0.07 : 0.03) * e.facing + (DH.ENGINE.SimParts.isTough(def) ? 0 : look.lean);
      }
    } else if (!def.isTank) {
      // Subtle menacing idle sway when blocked
      const sway = Math.sin(state.time * look.idle + look.phase);
      sqY = 1 + sway * 0.022;
      sqX = 1 - sway * 0.016;
    }

    // 3-Phase Zombie Bite Lunge, Tactile Impact Squash & Airborne Explosion Knockback Arc!
    const airZ = e.knockZ || 0;
    const swing = P.evalSwingAnim(e.attackAnimTimer, 0.32, e.facing);
    // Under constant fire the flinch would restart with every shot, so the big ones stand firm and only light up
    const heavy = DH.ENGINE.SimParts.isTough(def);
    const hitDur = e.hitDur || 0.14;
    const hitP = e.hitAnimTimer > 0 && e.hitAnimTimer < hitDur && !heavy ? Math.sin((e.hitAnimTimer / hitDur) * Math.PI) * (e.hitPower || 1) : 0;
    const hitDir = e.hitDir || -e.facing;
    const lungeX = swing.lungeX + hitP * 4.2 * hitDir;
    lean += swing.tilt + hitP * 0.14 * (e.hitTilt || 1) * hitDir + (airZ > 1 ? (e.airSpin || 0.6) * Math.min(1.4, airZ / 16) : 0);
    sqX *= swing.sqX * (1 - hitP * 0.11) * size;
    sqY *= swing.sqY * (1 + hitP * 0.10) * size;

    const spriteH = def.spriteH || 44;

    ctx.save();
    ctx.translate(e.x, e.y);

    if (def.isWhisperer) {
      ctx.strokeStyle = "rgba(165, 220, 145, 0.36)";
      ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.arc(0, 0, 110, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Contact shadow (shrinks dynamically while launched into the air by AoE blasts!)
    const shScale = Math.max(0.45, 1 - airZ / 110);
    ctx.fillStyle = "rgba(16, 12, 8, " + (0.45 * shScale).toFixed(2) + ")";
    ctx.beginPath();
    ctx.ellipse(lungeX * 0.35, 4, (def.isTank ? 42 : def.isBoss ? 30 : def.radius * 1.15) * shScale, (def.isBoss ? 14 : def.isMiniBoss ? 10 : 7) * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (selected || e.isHordeBonus) {
      ctx.strokeStyle = selected ? "#ff5252" : "rgba(255, 65, 45, 0.55)";
      ctx.lineWidth = selected ? 2.5 : 1.6;
      ctx.beginPath(); ctx.ellipse(0, 4, def.radius + 7, (def.radius + 4) * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    }

    if (e.slamWindup > 0) {
      // Fills up until the boss strikes: everything inside is hit
      const fill = U.clamp(1 - e.slamWindup / DH.ENGINE.SimParts.BOSS_WINDUP, 0, 1);
      ctx.strokeStyle = "rgba(255, 90, 50, 0.9)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, def.slam.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "rgba(255, 80, 40, 0.24)";
      ctx.beginPath(); ctx.arc(0, 0, def.slam.radius * fill, 0, Math.PI * 2); ctx.fill();
    }
    if (img) {
      if (e.hitFlash > 0) ctx.filter = heavy ? "brightness(1.18)" : "brightness(1.75)";
      else if (e.typeId === "turned") ctx.filter = "hue-rotate(30deg) saturate(1.2)";
      else if (e.slowTimer > 0) ctx.filter = "hue-rotate(155deg) saturate(0.9)";
      P.drawFigure(ctx, spriteKey, e.isMoving && airZ < 1 ? gaitOf(e) : null, e.animPhase * look.step, lungeX, 5 - strideY - airZ, spriteH, e.facing < 0, lean, sqX, sqY);
      ctx.filter = "none";
    }

    // Zombie Claw / Bite Scratch Effect during melee attack!
    if (e.attackAnimTimer > 0.08 && !def.isTank) {
      const cAlpha = U.clamp(e.attackAnimTimer / 0.28, 0, 1);
      ctx.save();
      ctx.globalAlpha = cAlpha;
      ctx.strokeStyle = "#ff4a3d";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      const cx = (def.radius + 7) * e.facing;
      const cy = -spriteH * 0.48;
      for (let sc = -1; sc <= 1; sc++) {
        ctx.beginPath();
        ctx.moveTo(cx - 5 * e.facing, cy + sc * 5 - 4);
        ctx.lineTo(cx + 6 * e.facing, cy + sc * 5 + 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Active status visuals (Burn / Decoy Vuln / Stun)
    if (e.burnTimer > 0) {
      const n = Number(String(e.id).replace(/\D/g, "")) || 0;
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, e.burnTimer * 2);
      P.drawFlameFilm(ctx, -spriteH * 0.12, -spriteH * 0.3, spriteH * 0.5, state.time, n);
      P.drawFlameFilm(ctx, spriteH * 0.1, -spriteH * 0.12, spriteH * 0.42, state.time, n + 1);
      ctx.restore();
    }
    if (e.vulnTimer > 0) {
      ctx.font = "900 12px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "#69e8ff"; ctx.fillText("📡", 0, -spriteH - 12);
    }
    if (e.stunTimer > 0) {
      ctx.font = "900 14px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 3; ctx.strokeStyle = "#000"; ctx.strokeText("✦", 0, -spriteH - 10);
      ctx.fillStyle = "#ffe55c"; ctx.fillText("✦", 0, -spriteH - 10);
    }

    if (e.hp < e.maxHp || def.isBoss || def.isMiniBoss) {
      const barW = def.isBoss ? 64 : Math.max(26, def.radius * 2.1);
      P.drawMiniHpBar(ctx, 0, -spriteH - 4, barW, def.isBoss ? 7 : 4.5, e.hp / e.maxHp, def.isBoss ? "#ff3d3d" : def.isMiniBoss ? "#ff9a2e" : "#4ee048");
    }
    ctx.restore();
  }

  Object.assign(P, {
    drawTower: drawTower,
    drawHero: drawHero,
    drawHeroKO: drawHeroKO,
    drawSoldier: drawSoldier,
    drawEnemy: drawEnemy,
  });
})(window.Deadhold);
