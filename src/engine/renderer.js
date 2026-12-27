// Kingdom-Rush-Caliber 2.5D Illustrated Sprite & Map Renderer for DEADHOLD
(function (DH) {
  const U = DH.UTIL;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /**
   * Draws a sprite image anchored at bottom-center (ax, ay) scaled cleanly to targetH preserving aspect ratio.
   */
  function drawSpriteAnchored(ctx, img, ax, ay, targetH, flipX, rot, scaleX, scaleY) {
    if (!img) return false;
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const drawH = targetH;
    const drawW = drawH * aspect;

    ctx.save();
    ctx.translate(ax, ay);
    if (rot) ctx.rotate(rot);
    ctx.scale((flipX ? -1 : 1) * (scaleX || 1), scaleY || 1);
    ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
    return true;
  }

  /**
   * 3-Phase Disney Melee Swing Curve:
   *   0..26%  Anticipation coil back (squash + rear lean)
   *  26..58%  Explosive snap strike forward (lunge + stretch)
   *  58..100% Elastic follow-through & recovery
   */
  function evalSwingAnim(timer, maxDur, facing) {
    if (!timer || timer <= 0) return { lungeX: 0, tilt: 0, sqX: 1, sqY: 1 };
    const p = U.clamp(1 - timer / Math.max(0.01, maxDur), 0, 1);
    const f = facing || 1;
    if (p < 0.26) {
      const u = Math.sin((p / 0.26) * (Math.PI * 0.5));
      return {
        lungeX: -4.2 * u * f,
        tilt: -0.14 * u * f,
        sqX: 1 + 0.07 * u,
        sqY: 1 - 0.06 * u,
      };
    } else if (p < 0.58) {
      const u = (p - 0.26) / 0.32;
      const e = 1 - Math.pow(1 - u, 3);
      return {
        lungeX: U.lerp(-4.2, 10.5, e) * f,
        tilt: U.lerp(-0.14, 0.21, e) * f,
        sqX: U.lerp(1.07, 0.93, e),
        sqY: U.lerp(0.94, 1.07, e),
      };
    }
    const u = (p - 0.58) / 0.42;
    const e = 1 - Math.cos(u * (Math.PI * 0.5));
    return {
      lungeX: U.lerp(10.5, 0, e) * f,
      tilt: U.lerp(0.21, 0, e) * f,
      sqX: U.lerp(0.93, 1.0, e),
      sqY: U.lerp(1.07, 1.0, e),
    };
  }

  function render(ctx, state) {
    const Assets = DH.ENGINE.Assets;
    const scaleX = (ctx.canvas && ctx.canvas.width ? ctx.canvas.width : U.WIDTH) / U.WIDTH;
    const scaleY = (ctx.canvas && ctx.canvas.height ? ctx.canvas.height : U.HEIGHT) / U.HEIGHT;

    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.save();
    if (state.screenShake > 0.2) {
      ctx.translate((Math.random() - 0.5) * state.screenShake * 1.6, (Math.random() - 0.5) * state.screenShake * 1.6);
    }

    // 1. Hand-Painted 1280x720 Battle Map Background
    const mapImg = Assets && Assets.get(state.level.mapImage);
    if (mapImg) {
      ctx.drawImage(mapImg, 0, 0, U.WIDTH, U.HEIGHT);
    } else {
      ctx.fillStyle = "#2b3224";
      ctx.fillRect(0, 0, U.WIDTH, U.HEIGHT);
    }

    // 2. Ground Blood/Scorch Decals, Hidden Path Ground Camouflage, Breached Rubble, Path Reveal Arrows, Fallen Zombies & Zones
    drawDecals(ctx, state);
    drawHiddenPathGroundMask(ctx, state);
    drawBreachedRubbleAndArrows(ctx, state);
    drawZones(ctx, state);
    drawDyingEnemies(ctx, state);

    // 3. Interactive Build Pad Markers (blending cleanly into the painted map circles!)
    drawBuildPads(ctx, state);

    // 4. Tactical Overlays (Auras, Range Previews, Rally Flag, Targeting Reticles)
    drawTacticalOverlays(ctx, state);

    // 5. Turning Infection Corpses ("We Are All Infected")
    drawCorpses(ctx, state);

    // 6. Y-Sorted 2.5D Entities (Scavenge Wrecks, Towers, Defenders, Enemies, Bosses, Hero)
    const drawList = [];

    state.scavengeSpots.forEach(function (spot) {
      drawList.push({ y: spot.y + 8, draw: function () { drawScavengeSpot(ctx, spot, state); } });
    });
    state.towers.forEach(function (tower) {
      drawList.push({ y: tower.y + 12, draw: function () { drawTower(ctx, tower, state); } });
    });
    (state.reinforceDrops || []).forEach(function (drop) {
      drawList.push({ y: drop.y + 10, draw: function () { drawReinforceDrop(ctx, drop, state); } });
    });
    (state.laneBarriers || []).forEach(function (bar) {
      if (bar.status === "sealed" || bar.status === "breaching") {
        // Render dense terrain camouflage patches covering the hidden flank path until torn away!
        const patches = bar.coverPatches || [];
        const cleared = bar.clearedPatches || {};
        patches.forEach(function (pt, idx) {
          if (cleared[idx]) return;
          drawList.push({ y: pt.y + 8, draw: function () { drawCoverPatch(ctx, pt, bar, state); } });
        });
        if (bar.status === "breaching") {
          (bar.breachers || []).forEach(function (br) {
            drawList.push({ y: br.y + 4, draw: function () { drawBreacherZombie(ctx, br); } });
          });
          drawList.push({ y: bar.y + 14, draw: function () { drawLaneBarrier(ctx, bar, state); } });
        }
      }
    });
    state.soldiers.forEach(function (sol) {
      if (sol.alive) drawList.push({ y: sol.y + 4, draw: function () { drawSoldier(ctx, sol, state); } });
    });
    state.enemies.forEach(function (en) {
      if (en.alive) drawList.push({ y: en.y + 4, draw: function () { drawEnemy(ctx, en, state); } });
    });
    if (state.hero.alive) {
      drawList.push({ y: state.hero.y + 5, draw: function () { drawHero(ctx, state.hero, state); } });
    } else {
      drawList.push({ y: state.hero.y + 2, draw: function () { drawHeroKO(ctx, state.hero, state); } });
    }

    drawList.sort(function (a, b) { return a.y - b.y; });
    for (let i = 0; i < drawList.length; i++) drawList[i].draw();

    // 7. Projectiles, Chain Lightning, Shockwaves, Enemy Gunfire, Flying Blast Ragdolls, Gibs & Juicy VFX
    drawProjectiles(ctx, state);
    drawLightningArcs(ctx, state);
    drawShockwaves(ctx, state);
    drawEnemyShots(ctx, state);
    drawFlyingRagdolls(ctx, state);
    drawGibs(ctx, state);
    drawNoiseRipples(ctx, state);
    drawParticles(ctx, state);
    drawFloatingTexts(ctx, state);

    // 8. On-Map Pulsing Early-Wave Call Emblem (using illustrated skull icon!)
    drawWaveCallBeacon(ctx, state);

    // 9. Horde Alert Red Vignette Flash
    if (state.hordeFlash > 0 || state.frenzyTimer > 0) {
      const alpha = Math.max(state.hordeFlash * 0.42, state.frenzyTimer > 0 ? 0.11 + Math.sin(state.time * 8) * 0.05 : 0);
      const grad = ctx.createRadialGradient(U.WIDTH / 2, U.HEIGHT / 2, U.WIDTH * 0.25, U.WIDTH / 2, U.HEIGHT / 2, U.WIDTH * 0.65);
      grad.addColorStop(0, "rgba(180, 20, 20, 0)");
      grad.addColorStop(1, "rgba(210, 25, 18, " + alpha.toFixed(3) + ")");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, U.WIDTH, U.HEIGHT);
    }

    if (state.showHitboxes) drawDebugOverlay(ctx, state);
    ctx.restore();
  }

  function drawDecals(ctx, state) {
    state.decals.forEach(function (d) {
      const alpha = U.clamp(d.life / 4.0, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha * 0.5;
      ctx.fillStyle = d.type === "scorch" ? "#161210" : d.type === "acid" ? "#68c425" : "#701313";
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.radius, d.radius * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawZones(ctx, state) {
    state.zones.forEach(function (z) {
      const alpha = U.clamp(z.life / Math.min(1.0, z.maxLife), 0, 1);
      ctx.save();
      ctx.translate(z.x, z.y);
      if (z.type === "fire") {
        const g = ctx.createRadialGradient(0, 0, 6, 0, 0, z.radius);
        g.addColorStop(0, "rgba(255, 224, 90, " + (0.68 * alpha) + ")");
        g.addColorStop(0.55, "rgba(248, 92, 22, " + (0.52 * alpha) + ")");
        g.addColorStop(1, "rgba(180, 30, 10, 0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(0, 0, z.radius, z.radius * 0.66, 0, 0, Math.PI * 2); ctx.fill();
        for (let f = 0; f < 7; f++) {
          const ang = f * 0.92 + state.time * 4.2;
          const fx = Math.cos(ang) * z.radius * 0.5;
          const fy = Math.sin(ang) * z.radius * 0.32;
          const fh = 6 + Math.abs(Math.sin(state.time * 13 + f)) * 10;
          ctx.fillStyle = "rgba(255, 200, 50, " + (0.85 * alpha) + ")";
          ctx.beginPath(); ctx.ellipse(fx, fy - fh * 0.4, 5, fh * 0.65, 0, 0, Math.PI * 2); ctx.fill();
        }
      } else if (z.type === "acid") {
        // Bubbling Kingdom-Rush-style glowing toxic puddle!
        const g = ctx.createRadialGradient(0, 0, 8, 0, 0, z.radius);
        g.addColorStop(0, "rgba(175, 255, 70, " + (0.68 * alpha) + ")");
        g.addColorStop(0.65, "rgba(102, 210, 35, " + (0.48 * alpha) + ")");
        g.addColorStop(1, "rgba(45, 110, 15, 0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(0, 0, z.radius, z.radius * 0.66, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(215, 255, 120, " + (0.75 * alpha) + ")";
        ctx.lineWidth = 1.6;
        for (let b = 0; b < 5; b++) {
          const rBub = 2 + ((state.time * 8 + b * 3) % 6);
          ctx.beginPath();
          ctx.arc(Math.cos(b * 2.1) * z.radius * 0.42, Math.sin(b * 1.7) * z.radius * 0.28, rBub, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (z.type === "wire" || z.type === "wire_2" || z.type === "wire_3") {
        // Distinct 3-Tier Hand-Inked Road Traps: Lv1 Barbed Wire -> Lv2 Spiked 12V Shock Barrier -> Lv3 High-Voltage Coils!
        const spriteKey = z.type === "wire_3" ? "zone_wire_elec" : z.type === "wire_2" ? "zone_wire_2" : "zone_wire";
        const wireImg = DH.ENGINE.Assets && DH.ENGINE.Assets.get(spriteKey);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "rgba(18, 14, 10, 0.36)";
        ctx.beginPath(); ctx.ellipse(0, 6, z.radius * 0.84, z.radius * 0.37, 0, 0, Math.PI * 2); ctx.fill();
        if (wireImg) {
          const zH = z.type === "wire_3" ? Math.max(52, z.radius * 1.02) : z.type === "wire_2" ? Math.max(50, z.radius * 0.98) : Math.max(44, z.radius * 0.90);
          drawSpriteAnchored(ctx, wireImg, 0, 22, zH, false, 0, 1, 1);
        }
        if (z.type === "wire_2" && Math.sin(state.time * 18 + z.x) > 0.45) {
          ctx.strokeStyle = "#ffd654"; ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-12, -4); ctx.lineTo(-1, -9); ctx.lineTo(10, -2);
          ctx.stroke();
        } else if (z.type === "wire_3" && Math.sin(state.time * 24 + z.x) > 0.25) {
          ctx.strokeStyle = "#9ef5ff"; ctx.lineWidth = 2.2;
          ctx.shadowColor = "#00d8ff"; ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.moveTo(-20, -4); ctx.lineTo(-6, -12); ctx.lineTo(8, -2); ctx.lineTo(22, -10);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      } else if (z.type === "nails") {
        // Crisp hand-inked wooden nail-boards & steel caltrops road trap!
        const nailsImg = DH.ENGINE.Assets && DH.ENGINE.Assets.get("zone_nails");
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "rgba(18, 14, 10, 0.30)";
        ctx.beginPath(); ctx.ellipse(0, 5, z.radius * 0.72, z.radius * 0.35, 0, 0, Math.PI * 2); ctx.fill();
        if (nailsImg) {
          drawSpriteAnchored(ctx, nailsImg, 0, 20, Math.max(42, z.radius * 0.88), false, 0, 1, 1);
        }
      }
      ctx.restore();
    });
  }

  function drawBuildPads(ctx, state) {
    const padImg = DH.ENGINE.Assets && DH.ENGINE.Assets.get("build_pad");
    state.pads.forEach(function (pad) {
      if (pad.towerId) return;
      const hovered = state.hoverPadId === pad.id;
      const selected = state.selection && state.selection.type === "pad" && state.selection.id === pad.id;
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 3.5 + pad.x * 0.02);

      ctx.save();
      ctx.translate(pad.x, pad.y);

      // Subtle concrete survival pad blend (for clearings without strong painted ring)
      if (padImg) {
        ctx.globalAlpha = hovered || selected ? 0.92 : 0.62;
        ctx.drawImage(padImg, -33, -20, 66, 41);
        ctx.globalAlpha = 1;
      }

      // Glowing Kingdom-Rush style build ring on hover/select
      ctx.strokeStyle = selected
        ? "#ffd95c"
        : hovered
          ? "#ffdf78"
          : "rgba(255, 224, 128, " + (0.28 + pulse * 0.28).toFixed(2) + ")";
      ctx.lineWidth = selected || hovered ? 3 : 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 31, 19, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Chunky Kingdom-Rush-style wooden build sign (+)
      ctx.fillStyle = hovered || selected ? "#e8a832" : "rgba(42, 33, 24, 0.85)";
      ctx.strokeStyle = "#17120d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, hovered || selected ? 12 : 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = hovered || selected ? "#1b140c" : "#f6d784";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-5, 0); ctx.lineTo(5, 0);
      ctx.moveTo(0, -5); ctx.lineTo(0, 5);
      ctx.stroke();

      ctx.restore();
    });
  }

  function drawTacticalOverlays(ctx, state) {
    // Decoy Mast noise-dampening aura
    state.towers.forEach(function (t) {
      const def = DH.DATA.TOWERS[t.defId];
      if (def && def.noiseAbsorption) {
        const rad = def.range * state.mods.chemRadiusMult;
        ctx.save();
        ctx.strokeStyle = "rgba(96, 218, 255, 0.34)";
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(t.x, t.y, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    });

    // Hero Aura Ring
    if (state.hero.alive) {
      const h = state.hero;
      const selectedHero = state.selection && state.selection.type === "hero";
      if (h.cfg.hasAura || h.cfg.hasIntimidateAura) {
        const auraR = h.cfg.auraRadius + (h.level - 1) * (h.cfg.auraRadiusPerLevel || 0);
        ctx.save();
        const col = h.cfg.hasIntimidateAura
          ? selectedHero ? "rgba(235, 72, 62, 0.55)" : "rgba(235, 72, 62, 0.22)"
          : h.ultimateBuffTimer > 0 ? "rgba(255, 224, 92, 0.85)"
            : selectedHero ? "rgba(255, 212, 84, 0.58)" : "rgba(255, 212, 84, 0.22)";
        ctx.strokeStyle = col;
        ctx.lineWidth = h.ultimateBuffTimer > 0 ? 3.2 : 1.8;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(h.x, h.y, auraR, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      if (h.hasMoveOrder && U.dist(h.x, h.y, h.targetX, h.targetY) > 10) {
        ctx.save();
        ctx.strokeStyle = h.cfg.accentColor || "#ffd25c";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.targetX, h.targetY); ctx.stroke();
        ctx.fillStyle = h.cfg.accentColor || "#ffd25c";
        ctx.beginPath(); ctx.arc(h.targetX, h.targetY, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    if (state.selection && state.selection.type === "tower") {
      const tower = state.towers.find(function (t) { return t.id === state.selection.id; });
      if (tower) {
        const eff = DH.ENGINE.Sim.getEffectiveTowerStats(state, tower);
        ctx.save();
        ctx.fillStyle = eff.def.isBarricade ? "rgba(77, 155, 225, 0.16)" : "rgba(255, 212, 86, 0.14)";
        ctx.strokeStyle = eff.def.isBarricade ? "rgba(110, 198, 255, 0.82)" : "rgba(255, 216, 94, 0.82)";
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(tower.x, tower.y, eff.range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (eff.def.isBarricade) drawRallyFlag(ctx, tower.rallyX, tower.rallyY);
        ctx.restore();
      }
    }

    if (state.previewRange) {
      const pr = state.previewRange;
      ctx.save();
      ctx.fillStyle = "rgba(255, 230, 120, 0.15)";
      ctx.strokeStyle = pr.color || "rgba(255, 224, 110, 0.9)";
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    if (state.mode === "skill_napalm") {
      const r = DH.DATA.GLOBAL_SKILLS.napalm.radius;
      ctx.save();
      ctx.fillStyle = "rgba(255, 88, 28, 0.25)";
      ctx.strokeStyle = "#ff6a2b"; ctx.lineWidth = 3; ctx.setLineDash([8, 5]);
      ctx.beginPath(); ctx.arc(state.mouseX, state.mouseY, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (state.mode === "skill_scouts") {
      ctx.save();
      ctx.fillStyle = "rgba(130, 224, 95, 0.24)";
      ctx.strokeStyle = "#95e874"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(state.mouseX, state.mouseY, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (state.mode === "rally" && state.modeTowerId) {
      const t = state.towers.find(function (tw) { return tw.id === state.modeTowerId; });
      if (t) {
        const def = DH.DATA.TOWERS[t.defId];
        ctx.save();
        ctx.strokeStyle = "rgba(105, 195, 255, 0.85)"; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(t.x, t.y, def.range, 0, Math.PI * 2); ctx.stroke();
        drawRallyFlag(ctx, state.mouseX, state.mouseY);
        ctx.restore();
      }
    }
  }

  function drawRallyFlag(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = "#5fb8ff"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 2, 18, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#181512"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -28); ctx.stroke();
    ctx.strokeStyle = "#f2f5f7"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -28); ctx.stroke();
    ctx.fillStyle = "#2d9bf0"; ctx.strokeStyle = "#121a22"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(22, -20); ctx.lineTo(0, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawCorpses(ctx, state) {
    state.corpses.forEach(function (c) {
      const pct = 1 - c.timer / c.maxTimer;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.fillStyle = "rgba(25, 32, 22, 0.8)";
      ctx.beginPath(); ctx.ellipse(0, 2, 14, 7, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#9eff4d"; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, -2, 15, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2); ctx.stroke();
      ctx.font = "900 11px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 3; ctx.strokeStyle = "#000"; ctx.strokeText("☣ " + c.timer.toFixed(1) + "s", 0, -20);
      ctx.fillStyle = "#c4ff7a"; ctx.fillText("☣ " + c.timer.toFixed(1) + "s", 0, -20);
      ctx.restore();
    });
  }

  // ===== HAND-INKED SCAVENGE WRECK SPRITES (with Active Rummage Animation!) =====
  function drawScavengeSpot(ctx, spot, state) {
    const Assets = DH.ENGINE.Assets;
    const key = spot.type === "police" ? "wreck_police" : spot.type === "ambulance" ? "wreck_ambulance" : "wreck_military";
    const img = Assets && Assets.get(key);
    const h = state && state.hero;
    const isScavenging = !spot.looted && h && h.alive && h.scavengeTargetId === spot.id;

    ctx.save();
    ctx.translate(spot.x, spot.y);

    // Contact shadow
    ctx.fillStyle = "rgba(16, 12, 8, 0.45)";
    ctx.beginPath(); ctx.ellipse(0, 10, 38, 17, 0, 0, Math.PI * 2); ctx.fill();

    // Pulsing golden loot halo beneath unlooted wreck (intensifies when hero rummages!)
    if (!spot.looted) {
      const pulse = 0.5 + 0.5 * Math.sin(spot.pulse * (isScavenging ? 2.4 : 1));
      ctx.strokeStyle = isScavenging
        ? "rgba(255, 224, 92, " + (0.72 + pulse * 0.28).toFixed(2) + ")"
        : "rgba(255, 212, 72, " + (0.55 + pulse * 0.45).toFixed(2) + ")";
      ctx.lineWidth = isScavenging ? 3.8 : 3;
      ctx.beginPath();
      ctx.ellipse(0, 8, 40 + pulse * 6, 22 + pulse * 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle prying/rummaging jiggle when hero is actively scavenging this wreck!
    const jigX = isScavenging ? Math.sin(state.time * 32) * 1.7 : 0;
    const jigY = isScavenging ? -Math.abs(Math.sin(state.time * 16)) * 1.6 : 0;
    const jigRot = isScavenging ? Math.sin(state.time * 24) * 0.025 : 0;

    if (img) {
      if (spot.looted) ctx.globalAlpha = 0.52;
      const spriteH = spot.type === "military" ? 64 : 68;
      drawSpriteAnchored(ctx, img, jigX, 22 + jigY, spriteH, false, jigRot, 1, 1);
      ctx.globalAlpha = 1;
    }

    if (isScavenging) {
      // Animated floating scavenger satchel + crisp golden progress bar above the wreck!
      const satchelImg = Assets && Assets.get("prop_satchel");
      const bob = Math.sin(state.time * 11) * 3.5;
      const tilt = Math.sin(state.time * 9) * 0.16;
      if (satchelImg) {
        drawSpriteAnchored(ctx, satchelImg, 0, -44 + bob, 30, false, tilt, 1, 1);
      }
      const pct = U.clamp(h.scavengeProgress / Math.max(0.1, h.scavengeDuration), 0, 1);
      drawMiniHpBar(ctx, 0, -40, 56, 6, pct, "#ffd447");
    } else if (!spot.looted) {
      const bob = Math.sin(spot.pulse * 1.3) * 2.5;
      ctx.fillStyle = "rgba(24, 18, 12, 0.92)";
      ctx.strokeStyle = "#f2ba3d";
      ctx.lineWidth = 2;
      roundRect(ctx, -40, -56 + bob, 80, 18, 5);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffe588";
      ctx.font = "900 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⚙️ PLÜNDERN", 0, -44 + bob);
    }
    ctx.restore();
  }

  // ===== ARMORED SURVIVOR PICKUP TRUCK REINFORCEMENT DROP-OFF =====
  function drawReinforceDrop(ctx, drop, state) {
    const Assets = DH.ENGINE.Assets;
    const img = Assets && Assets.get("ally_pickup");
    const leaving = drop.phase === "leave";
    const engineVib = Math.sin(state.time * 38) * (drop.phase === "pause" ? 0.8 : 1.4);
    const tilt = drop.phase === "arrive" ? -0.025 : leaving ? -0.045 : 0;

    ctx.save();
    ctx.translate(drop.x, drop.y);

    // Contact shadow under truck
    ctx.fillStyle = "rgba(14, 10, 7, 0.55)";
    ctx.beginPath(); ctx.ellipse(0, 11, 50, 20, 0, 0, Math.PI * 2); ctx.fill();

    // Warm yellow headlight cones projecting forward-left on arrival & pause!
    if (!leaving) {
      ctx.save();
      const grad = ctx.createLinearGradient(-34, 0, -118, 18);
      grad.addColorStop(0, "rgba(255, 240, 150, 0.52)");
      grad.addColorStop(1, "rgba(255, 225, 110, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-34, -4);
      ctx.lineTo(-116, -24);
      ctx.lineTo(-116, 26);
      ctx.lineTo(-34, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (img) {
      // Sprite faces left naturally -> flipX = true when peeling out to the right!
      drawSpriteAnchored(ctx, img, 0, 18 + engineVib, 74, leaving, tilt, 1, 1);
    }

    // Red brake-light glow right as it stops to deploy scouts
    if (drop.phase === "pause") {
      ctx.fillStyle = "rgba(255, 55, 45, 0.85)";
      ctx.shadowColor = "#ff3224";
      ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(41, -18, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  // ===== HIDDEN SIDE-PATH CAMOUFLAGE (Hides Secret Flank Trail Completely Until Breached!) =====
  function drawHiddenPathGroundMask(ctx, state) {
    (state.laneBarriers || []).forEach(function (b) {
      if (b.status === "breached") return;
      const patches = b.coverPatches || [];
      const cleared = b.clearedPatches || {};
      // Softly paint matching terrain ground under each intact cover patch so the muddy trail beneath stays hidden!
      const themeCol = state.level.theme === "farm"
        ? "rgba(150, 128, 66, 0.88)"
        : state.level.theme === "prison"
          ? "rgba(116, 114, 102, 0.86)"
          : "rgba(92, 106, 56, 0.90)";
      const edgeCol = state.level.theme === "farm"
        ? "rgba(150, 128, 66, 0)"
        : state.level.theme === "prison"
          ? "rgba(116, 114, 102, 0)"
          : "rgba(92, 106, 56, 0)";
      patches.forEach(function (pt, idx) {
        if (cleared[idx]) return;
        ctx.save();
        const r = (pt.h || 110) * 0.72;
        const g = ctx.createRadialGradient(pt.x, pt.y - 6, r * 0.25, pt.x, pt.y - 6, r);
        g.addColorStop(0, themeCol);
        g.addColorStop(1, edgeCol);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y - 6, r * 1.15, r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    });
  }

  function drawCoverPatch(ctx, pt, bar, state) {
    const Assets = DH.ENGINE.Assets;
    const img = Assets && Assets.get(pt.sprite || "cover_forest");
    if (!img) return;
    const shaking = bar.status === "breaching" && bar.shakeTimer > 0;
    const jx = shaking ? Math.sin(state.time * 48 + pt.x) * 2.5 : 0;
    const rot = shaking ? Math.sin(state.time * 36 + pt.y) * 0.03 : 0;
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.fillStyle = "rgba(18, 16, 10, 0.34)";
    ctx.beginPath(); ctx.ellipse(0, 10, (pt.h || 110) * 0.52, (pt.h || 110) * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    drawSpriteAnchored(ctx, img, jx, 26, pt.h || 112, false, rot, 1, 1);
    ctx.restore();
  }

  // ===== SIDE-PATH LANE BARRIERS, BREACHING ZOMBIES & REVEALED PATH ARROWS =====
  function drawBreachedRubbleAndArrows(ctx, state) {
    const Assets = DH.ENGINE.Assets;
    const rubbleImg = Assets && Assets.get("barrier_rubble");
    (state.laneBarriers || []).forEach(function (b) {
      if (b.status !== "breached") return;
      if (rubbleImg) {
        drawSpriteAnchored(ctx, rubbleImg, b.x, b.y + 18, 44, false, 0, 1, 1);
      }
      // Animated glowing directional chevrons revealing the newly opened flank lane!
      if (b.revealTimer > 0) {
        const pathData = state.paths[b.pathIndex];
        if (!pathData) return;
        const alpha = U.clamp(b.revealTimer / 1.5, 0, 1) * (0.55 + 0.35 * Math.sin(state.time * 7));
        ctx.save();
        ctx.globalAlpha = alpha;
        const maxRevealDist = Math.min(pathData.totalLength, 580);
        const offset = (state.time * 95) % 44;
        for (let d = 30 + offset; d < maxRevealDist; d += 44) {
          const pt = U.samplePath(pathData, d, 0);
          const ang = Math.atan2(pt.dy, pt.dx);
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(ang);
          ctx.strokeStyle = "#1a1109"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
          ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(5, 0); ctx.lineTo(-7, 7); ctx.stroke();
          ctx.strokeStyle = "#ff7838"; ctx.lineWidth = 2.8;
          ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(5, 0); ctx.lineTo(-7, 7); ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    });
  }

  function drawBreacherZombie(ctx, br) {
    const Assets = DH.ENGINE.Assets;
    const img = Assets && Assets.get(Assets.enemySpriteKey(br.typeId || "walker", 0));
    const lungeP = br.lungeTimer > 0 ? Math.sin((br.lungeTimer / 0.26) * Math.PI) : 0;
    const bob = !br.arrived ? Math.sin(br.animPhase * 2) * 1.4 : 0;
    const lx = lungeP * 9;
    const tilt = lungeP * 0.16;

    ctx.save();
    ctx.translate(br.x, br.y);
    ctx.fillStyle = "rgba(16, 12, 8, 0.44)";
    ctx.beginPath(); ctx.ellipse(lx * 0.4, 4, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
    if (img) {
      drawSpriteAnchored(ctx, img, lx, 5 - bob, br.typeId === "swat" ? 48 : 44, false, tilt, 1, 1);
    }
    if (br.lungeTimer > 0.06) {
      ctx.strokeStyle = "#ff523d"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
      for (let sc = -1; sc <= 1; sc++) {
        ctx.beginPath();
        ctx.moveTo(14, -20 + sc * 5 - 4);
        ctx.lineTo(25, -20 + sc * 5 + 4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawLaneBarrier(ctx, b, state) {
    const Assets = DH.ENGINE.Assets;
    const key = b.status === "breaching" && b.hpPct < 0.45 ? "barrier_cracked" : (b.sprite || "barrier_highway");
    const img = Assets && Assets.get(key);
    const shaking = b.shakeTimer > 0;
    const jx = shaking ? Math.sin(state.time * 58) * 3.5 : 0;
    const jy = shaking ? Math.cos(state.time * 46) * 1.8 : 0;
    const rot = shaking ? Math.sin(state.time * 42) * 0.045 : 0;

    ctx.save();
    ctx.translate(b.x, b.y);

    // Contact shadow
    ctx.fillStyle = "rgba(16, 11, 7, 0.48)";
    ctx.beginPath(); ctx.ellipse(0, 12, 46, 20, 0, 0, Math.PI * 2); ctx.fill();

    // Pulsing red danger halo while zombies are actively breaking through!
    if (b.status === "breaching") {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 9);
      ctx.strokeStyle = "rgba(255, 72, 48, " + (0.55 + pulse * 0.45).toFixed(2) + ")";
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(0, 8, 48 + pulse * 8, 25 + pulse * 4, 0, 0, Math.PI * 2); ctx.stroke();
    }

    if (img) {
      if (shaking) ctx.filter = "brightness(1.22)";
      drawSpriteAnchored(ctx, img, jx, 22 + jy, 78, false, rot, 1, 1);
      ctx.filter = "none";
    }

    if (b.status === "breaching") {
      const rem = Math.max(1, Math.ceil(b.breachDuration - b.breachTimer));
      const bob = Math.sin(state.time * 12) * 2.5;
      drawMiniHpBar(ctx, 0, -54, 68, 7.5, b.hpPct, "#ff5c38");
      ctx.fillStyle = "rgba(155, 22, 16, 0.94)";
      ctx.strokeStyle = "#ffd447"; ctx.lineWidth = 2;
      roundRect(ctx, -64, -78 + bob, 128, 19, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff5d6"; ctx.font = "900 10px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("⚠️ NEUER WEG IN " + rem + "s!", 0, -65 + bob);
    }

    ctx.restore();
  }

  // ===== HAND-INKED KINGDOM-RUSH TOWER SPRITES (with Build Animation & Rotating Turrets!) =====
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

    if (selected) {
      ctx.strokeStyle = "#ffd95c";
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
        drawSpriteAnchored(ctx, img, 0, 22 + (1 - p) * 14, baseHeight, false, 0, 1, 1);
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
      roundRect(ctx, -2, -16, 4, 18, 1.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#8d99a3";
      roundRect(ctx, -9, -22, 18, 8, 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      // Crisp construction progress bar
      drawMiniHpBar(ctx, 0, 23, 46, 5.5, p, "#ffd447");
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
      drawSpriteAnchored(ctx, img, kickX, 22 + kickY, baseHeight, shouldFlip, kickTilt, sx, sy);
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

    // Crisp Color-Coded Role Pill + Distinct Roman Tier Medallion (I / II / III / ★) under the tower!
    const tierLabel = def.tier === 4 ? "★" : def.tier === 3 ? "III" : def.tier === 2 ? "II" : "I";
    const tierBg = def.tier === 4 ? "#f5b826" : def.tier === 3 ? "#e09f24" : def.tier === 2 ? "#8da3b8" : "#4b4034";
    const tierTxt = def.tier >= 3 ? "#1b1206" : "#f7f3e8";
    const pipW = def.tier * 8 + 30;
    ctx.fillStyle = "rgba(18, 14, 10, 0.90)";
    ctx.strokeStyle = def.tier >= 3 ? "#ffd447" : roleMeta.color;
    ctx.lineWidth = def.tier >= 3 ? 2 : 1.6;
    roundRect(ctx, -pipW / 2, 14, pipW, 14.5, 6.5);
    ctx.fill(); ctx.stroke();

    // Tier badge chip on left of pill
    ctx.fillStyle = tierBg;
    roundRect(ctx, -pipW / 2 + 2, 15.8, 18, 11, 4.5);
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

    if (eff.inRickAura) {
      ctx.font = "900 13px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 3; ctx.strokeStyle = "#1a1208"; ctx.strokeText("★", 26, -54);
      ctx.fillStyle = "#ffe052"; ctx.fillText("★", 26, -54);
    }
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

  // ===== HAND-INKED CHIBI HERO SPRITES (Rock-Steady Size Across Stances + Smooth Combat!) =====
  function drawHero(ctx, h, state) {
    const Assets = DH.ENGINE.Assets;
    const stanceKey = h.combatStance === "melee"
      ? (h.cfg.meleeSprite || "hero_" + h.heroId)
      : (h.cfg.rangedSprite || "hero_" + h.heroId);
    const img = Assets && (Assets.get(stanceKey) || Assets.get("hero_" + h.heroId));
    const selected = state.selection && state.selection.type === "hero";
    const accent = h.cfg.accentColor || "#ffd452";
    const drawH = HERO_SPRITE_HEIGHTS[stanceKey] || 58;

    // Fluid squash-and-stretch stride, 3-phase melee swing, ranged shoulder kick & living idle (ZERO size jump on weapon switch!)
    const isScav = !!h.scavengeTargetId;
    const swing = evalSwingAnim(h.attackAnimTimer, 0.34, h.facing);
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
      const arc = Math.abs(Math.sin(h.animPhase));
      strideY = arc * 3.4;
      bodyTilt = 0.075 * h.facing + Math.cos(h.animPhase) * 0.032;
      sqX *= 1 - arc * 0.045 + (1 - arc) * 0.038;
      sqY *= 1 + arc * 0.055 - (1 - arc) * 0.038;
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
      drawSpriteAnchored(ctx, img, lungeX, 6 - strideY, drawH, h.facing < 0, strikeTilt, sqX, sqY);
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

    // Scavenging radial progress
    if (h.scavengeTargetId && h.scavengeDuration > 0) {
      const pct = U.clamp(h.scavengeProgress / h.scavengeDuration, 0, 1);
      ctx.strokeStyle = "rgba(0,0,0,0.72)"; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.arc(0, -68, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#ffd447"; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(0, -68, 12, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2); ctx.stroke();
    }

    drawMiniHpBar(ctx, 0, -58, 38, 6, h.hp / h.maxHp, "#52e357");

    if (h.speechTimer > 0 && h.speechText) {
      ctx.font = "900 11.5px Segoe UI, sans-serif";
      const tw = ctx.measureText(h.speechText).width + 16;
      ctx.fillStyle = "rgba(252, 247, 232, 0.96)";
      ctx.strokeStyle = "#221a12"; ctx.lineWidth = 2;
      roundRect(ctx, -tw / 2, -88, tw, 22, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#19130d"; ctx.textAlign = "center";
      ctx.fillText(h.speechText, 0, -73);
    }
    ctx.restore();
  }

  // ===== KNOCKED-OUT HERO ON-MAP RECOVERY STATE (Dizzy Stars + First-Aid Kit + Respawn Ring!) =====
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
      drawSpriteAnchored(ctx, img, h.facing * -8, 6, 52, h.facing < 0, h.facing * 1.18, 1, 1);
      ctx.restore();
    }

    // Small hand-inked First-Aid Kit sitting beside the KO'd hero
    if (medImg) {
      drawSpriteAnchored(ctx, medImg, -20 * h.facing, 11, 20, false, 0, 1, 1);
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
    roundRect(ctx, -38, ry - 11, 76, 20, 6); ctx.fill(); ctx.stroke();

    // Progress fill inside K.O. pill
    ctx.fillStyle = "rgba(242, 186, 61, 0.35)";
    roundRect(ctx, -36, ry - 9, Math.max(0, 72 * pct), 16, 4); ctx.fill();

    ctx.fillStyle = "#ffe6b3";
    ctx.font = "900 10.5px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("💫 K.O. " + Math.ceil(h.respawnTimer) + "s", rx, ry + 3);
    ctx.restore();
  }

  // ===== HAND-INKED ALLY & DOG SPRITES (4 Distinct Visual Armor Tiers + Fluid Stride + 3-Phase Melee!) =====
  function drawSoldier(ctx, s, state) {
    const Assets = DH.ENGINE.Assets;
    const key = Assets && Assets.soldierSpriteKey ? Assets.soldierSpriteKey(s) : "ally_militia";
    const img = Assets && Assets.get(key);
    const swing = evalSwingAnim(s.attackAnimTimer, 0.34, s.facing);
    const jumpArc = s.jumpTimer > 0 ? Math.sin((s.jumpTimer / 0.28) * Math.PI) * 28 : 0;
    const hitP = s.hitAnimTimer > 0 ? Math.sin((s.hitAnimTimer / 0.16) * Math.PI) : 0;

    let strideY = 0;
    let bodyTilt = 0;
    let sqX = swing.sqX;
    let sqY = swing.sqY;
    if (s.isMoving) {
      const arc = Math.abs(Math.sin(s.animPhase));
      strideY = arc * (s.isCompanionDog ? 3.8 : 2.6);
      bodyTilt = (s.isCompanionDog ? 0.09 : 0.065) * s.facing + Math.cos(s.animPhase) * 0.03;
      sqX *= 1 - arc * 0.04 + (1 - arc) * 0.035;
      sqY *= 1 + arc * 0.05 - (1 - arc) * 0.035;
    } else {
      const tNow = (state && state.time) || 0;
      const breath = Math.sin(tNow * 3.1 + (s.animPhase || 0));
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
      drawSpriteAnchored(ctx, img, lungeX, 5 - strideY - jumpArc, h, s.facing < 0, tilt, sqX, sqY);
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
      drawMiniHpBar(ctx, 0, -44, 26, 4.5, s.hp / s.maxHp, s.isCompanionDog ? "#f0b958" : s.isScout ? "#8de864" : "#58b7f5");
    }
    ctx.restore();
  }

  // ===== HAND-INKED ZOMBIE, HUMAN & GIANT BOSS SPRITES (Natural Grounded Shamble + Melee Bite Lunge!) =====
  function drawEnemy(ctx, e, state) {
    const Assets = DH.ENGINE.Assets;
    const def = e.def;
    const img = Assets && Assets.get(Assets.enemySpriteKey(e.typeId, e.damageStage || 0));
    const selected = state.selection && state.selection.type === "enemy" && state.selection.id === e.id;

    // Organic per-archetype gait (Weighty Limp / Urgent Sprint / Heavy Stomp + 3-Phase Bite & Tactile Hit Squash!)
    let strideY = 0;
    let lean = 0;
    let sqX = 1;
    let sqY = 1;
    if (e.isMoving) {
      if (def.isTank) {
        const rumble = Math.sin(e.animPhase * 6);
        strideY = rumble * 0.5;
        sqY = 1 + rumble * 0.012;
      } else if (e.typeId === "runner" || e.typeId === "crawler") {
        // Urgent predatory forward sprint with springy stride!
        const arc = Math.abs(Math.sin(e.animPhase));
        strideY = arc * (e.typeId === "crawler" ? 1.8 : 3.5);
        lean = (e.typeId === "crawler" ? 0.08 : 0.13) * e.facing + Math.cos(e.animPhase) * 0.04;
        sqX = 1 - arc * 0.055 + (1 - arc) * 0.05;
        sqY = 1 + arc * 0.06 - (1 - arc) * 0.05;
      } else if (e.typeId === "swat" || e.typeId === "bloater" || def.isBoss) {
        // Heavy armored/giant stomping lumber!
        const stomp = Math.pow(Math.abs(Math.sin(e.animPhase * 0.85)), 1.4);
        strideY = stomp * 2.1;
        lean = 0.03 * e.facing + Math.sin(e.animPhase * 0.85) * 0.055;
        sqY = 0.94 + stomp * 0.095;
        sqX = 1.05 - stomp * 0.075;
      } else {
        // Asymmetric limping zombie shamble (dragging foot -> heavy plant -> lurch forward!)
        const limp = Math.pow(Math.abs(Math.sin(e.animPhase)), 1.5);
        const sway = Math.sin(e.animPhase);
        strideY = limp * 2.1;
        lean = (0.055 + (e.damageStage >= 2 ? 0.035 : 0)) * e.facing + sway * (e.damageStage >= 2 ? 0.07 : 0.042);
        sqY = 0.955 + limp * 0.075;
        sqX = 1.04 - limp * 0.06;
      }
    } else if (!def.isTank) {
      // Subtle menacing idle sway when blocked
      const sway = Math.sin(state.time * 3.4 + (e.animPhase || 0));
      sqY = 1 + sway * 0.022;
      sqX = 1 - sway * 0.016;
    }

    // 3-Phase Zombie Bite Lunge, Tactile Impact Squash & Airborne Explosion Knockback Arc!
    const airZ = e.knockZ || 0;
    const swing = evalSwingAnim(e.attackAnimTimer, 0.32, e.facing);
    const hitP = e.hitAnimTimer > 0 ? Math.sin((e.hitAnimTimer / 0.14) * Math.PI) : 0;
    const hitDir = e.hitDir || -e.facing;
    const lungeX = swing.lungeX + hitP * 4.2 * hitDir;
    lean += swing.tilt + hitP * 0.14 * hitDir + (airZ > 1 ? (e.airSpin || 0.6) * Math.min(1.4, airZ / 16) : 0);
    sqX *= swing.sqX * (1 - hitP * 0.11);
    sqY *= swing.sqY * (1 + hitP * 0.10);

    let spriteH = 44;
    if (e.typeId === "crawler") spriteH = 31;
    else if (e.typeId === "runner") spriteH = 43;
    else if (e.typeId === "swat") spriteH = 50;
    else if (e.typeId === "bloater") spriteH = 55;
    else if (e.typeId === "raider" || e.typeId === "whisperer") spriteH = 47;
    else if (e.typeId === "juggernaut" || e.typeId === "barn_alpha") spriteH = 86;
    else if (e.typeId === "governor_tank") spriteH = 82;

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
    ctx.ellipse(lungeX * 0.35, 4, (def.isTank ? 42 : def.isBoss ? 30 : def.radius * 1.15) * shScale, (def.isBoss ? 14 : 7) * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (selected || e.isHordeBonus) {
      ctx.strokeStyle = selected ? "#ff5252" : "rgba(255, 65, 45, 0.55)";
      ctx.lineWidth = selected ? 2.5 : 1.6;
      ctx.beginPath(); ctx.ellipse(0, 4, def.radius + 7, (def.radius + 4) * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    }

    if (img) {
      if (e.hitFlash > 0) ctx.filter = "brightness(1.75)";
      else if (e.typeId === "turned") ctx.filter = "hue-rotate(30deg) saturate(1.2)";
      else if (e.slowTimer > 0) ctx.filter = "hue-rotate(155deg) saturate(0.9)";
      drawSpriteAnchored(ctx, img, lungeX, 5 - strideY - airZ, spriteH, e.facing < 0, lean, sqX, sqY);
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
      const f = Math.sin(state.time * 16 + e.x) * 3;
      ctx.fillStyle = "rgba(255, 115, 20, 0.8)";
      ctx.beginPath(); ctx.arc(-4 + f, -spriteH * 0.45, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255, 224, 80, 0.85)";
      ctx.beginPath(); ctx.arc(4 - f, -spriteH * 0.52, 4.5, 0, Math.PI * 2); ctx.fill();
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

    if (e.hp < e.maxHp || def.isBoss) {
      const barW = def.isBoss ? 64 : Math.max(26, def.radius * 2.1);
      drawMiniHpBar(ctx, 0, -spriteH - 4, barW, def.isBoss ? 7 : 4.5, e.hp / e.maxHp, def.isBoss ? "#ff3d3d" : "#4ee048");
    }
    ctx.restore();
  }

  function drawMiniHpBar(ctx, x, y, w, h, pct, fillCol) {
    const p = U.clamp(pct, 0, 1);
    ctx.fillStyle = "#140f0c";
    ctx.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3);
    ctx.fillStyle = "#4d1717";
    ctx.fillRect(x - w / 2, y, w, h);
    ctx.fillStyle = fillCol;
    ctx.fillRect(x - w / 2, y, w * p, h);
  }

  function drawProjectiles(ctx, state) {
    state.projectiles.forEach(function (p) {
      const tier = p.towerTier || 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.style === "shell" || p.style === "mortar") {
        const rad = p.style === "mortar" ? 8.6 : tier >= 3 ? 7.6 : tier === 2 ? 6.4 : 5.2;
        ctx.fillStyle = "#222426";
        ctx.strokeStyle = p.style === "mortar" || tier >= 3 ? "#ff8826" : "#ffb84d";
        ctx.lineWidth = tier >= 3 || p.style === "mortar" ? 2.6 : 2;
        if (tier >= 3 || p.style === "mortar") { ctx.shadowColor = "#ff781c"; ctx.shadowBlur = 8; }
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (p.style === "molotov" || p.style === "flame") {
        const rad = p.style === "flame" ? 8.0 : tier >= 3 ? 7.6 : tier === 2 ? 6.5 : 5.4;
        ctx.fillStyle = tier >= 3 ? "#ff5214" : "#ff6b1a";
        ctx.shadowColor = "#ff6b1a"; ctx.shadowBlur = tier >= 3 ? 12 : 8;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff399"; ctx.beginPath(); ctx.arc(0, -1, rad * 0.48, 0, Math.PI * 2); ctx.fill();
      } else if (p.style === "acid") {
        ctx.fillStyle = "#98ff3b"; ctx.shadowColor = "#7be820"; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(0, 0, 6.8, 0, Math.PI * 2); ctx.fill();
      } else if (p.style === "trap") {
        ctx.strokeStyle = tier >= 3 ? "#7ef4ff" : tier === 2 ? "#ffd452" : "#dce6ec";
        ctx.lineWidth = tier >= 3 ? 3.0 : 2.4;
        if (tier >= 2) { ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 6; }
        ctx.beginPath(); ctx.arc(0, 0, tier >= 3 ? 7.2 : 6, 0, Math.PI * 2); ctx.stroke();
      } else if (p.style === "bolt") {
        ctx.rotate(Math.atan2(p.ty - p.y, p.tx - p.x));
        ctx.strokeStyle = "#221a12"; ctx.lineWidth = 4.6;
        ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(9, 0); ctx.stroke();
        ctx.strokeStyle = "#e8d29e"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(9, 0); ctx.stroke();
      } else {
        ctx.rotate(Math.atan2(p.ty - p.y, p.tx - p.x));
        const col = p.isHeadshot
          ? "#ff4747"
          : p.style === "sniper"
            ? "#fff6a8"
            : tier >= 3
              ? "#ffae38"
              : tier === 2
                ? "#ffd44c"
                : "#ffe88a";
        ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = tier >= 3 || p.style === "sniper" ? 10 : 6;
        ctx.lineWidth = p.isHeadshot || p.style === "sniper" ? 4.2 : tier >= 3 ? 3.5 : tier === 2 ? 2.9 : 2.3;
        ctx.beginPath(); ctx.moveTo(p.style === "sniper" ? -20 : tier >= 3 ? -16 : -13, 0); ctx.lineTo(8, 0); ctx.stroke();
      }
      ctx.restore();
    });
  }

  function drawLightningArcs(ctx, state) {
    state.lightningArcs.forEach(function (arc) {
      const alpha = U.clamp(arc.life / arc.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      // Outer electric glow + bright white core!
      const pts = [];
      for (let i = 0; i < arc.points.length; i++) {
        const pt = arc.points[i];
        if (i > 0) {
          const prev = arc.points[i - 1];
          pts.push({ x: (prev.x + pt.x) / 2 + (Math.random() - 0.5) * 16, y: (prev.y + pt.y) / 2 + (Math.random() - 0.5) * 16 });
        }
        pts.push(pt);
      }
      [
        { col: "#00c8ff", w: 6.5, blur: 14 },
        { col: "#e0faff", w: 2.5, blur: 0 },
      ].forEach(function (pass) {
        ctx.strokeStyle = pass.col; ctx.lineWidth = pass.w;
        ctx.shadowColor = pass.col; ctx.shadowBlur = pass.blur;
        ctx.beginPath();
        pts.forEach(function (pt, idx) { if (idx === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
        ctx.stroke();
      });
      ctx.restore();
    });
  }

  function drawShockwaves(ctx, state) {
    (state.shockwaves || []).forEach(function (sw) {
      const pct = U.clamp(sw.life / sw.maxLife, 0, 1);
      ctx.save();
      ctx.translate(sw.x, sw.y);
      ctx.globalAlpha = pct * 0.88;
      ctx.strokeStyle = sw.color || "#ff9b38";
      ctx.lineWidth = 2 + pct * 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, sw.radius, sw.radius * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = pct * 0.32;
      ctx.fillStyle = sw.color || "#ff9b38";
      ctx.beginPath();
      ctx.ellipse(0, 0, sw.radius * 0.72, sw.radius * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawFlyingRagdolls(ctx, state) {
    const Assets = DH.ENGINE.Assets;
    state.dyingEnemies.forEach(function (d) {
      if (!(d.isBlastKill && (!d.bounced || d.z > 1))) return;
      const alpha = U.clamp(d.life / 0.40, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(d.x, d.y + 4);
      const shScale = Math.max(0.35, 1 - d.z / 120);
      ctx.fillStyle = "rgba(16, 12, 8, " + (0.42 * shScale).toFixed(2) + ")";
      ctx.beginPath(); ctx.ellipse(0, 2, 16 * shScale, 7 * shScale, 0, 0, Math.PI * 2); ctx.fill();

      const airImg = Assets && Assets.get(Assets.enemySpriteKey(d.typeId, 3));
      if (airImg) {
        const h = d.def.isBoss ? 78 : d.typeId === "crawler" ? 29 : d.typeId === "swat" ? 47 : 42;
        const aspect = airImg.naturalWidth / Math.max(1, airImg.naturalHeight);
        const w = h * aspect;
        ctx.save();
        ctx.translate(0, -d.z - h * 0.42);
        ctx.rotate(d.rot);
        ctx.scale(d.facing < 0 ? -1 : 1, 1);
        ctx.drawImage(airImg, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
      ctx.restore();
    });
  }

  function drawDyingEnemies(ctx, state) {
    const Assets = DH.ENGINE.Assets;
    state.dyingEnemies.forEach(function (d) {
      if (d.isBlastKill && (!d.bounced || d.z > 1)) return;
      const elapsed = d.maxLife - d.life;
      const alpha = U.clamp(d.life / 0.40, 0, 1);
      const hasFlat = Assets && Assets.hasDedicatedDeadSprite(d.typeId);
      const fallDur = 0.24;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(d.x, d.y + 4);

      // Normal Forward Collapse (matching lying-forward dead sprites!) or Landed Blast Corpse
      if (hasFlat && (d.isBlastKill || elapsed >= fallDur)) {
        // Dedicated flat collapsed comic X-eyes death sprite (shifted slightly forward where head lands!)
        const deadImg = Assets.get(Assets.enemyDeadSpriteKey(d.typeId));
        if (deadImg) {
          const deadH = d.typeId === "crawler" ? 18 : d.typeId === "swat" ? 26 : 24;
          const landOffsetX = d.isBlastKill ? 0 : d.facing * 12;
          drawSpriteAnchored(ctx, deadImg, landOffsetX, 4, deadH, d.facing < 0, 0, 1, 1);
        }
      } else {
        // Smooth forward collapse phase (0 -> fallDur) rotating forward in facing direction!
        const t = U.clamp(elapsed / fallDur, 0, 1);
        const angle = d.fallDir * t * (Math.PI * 0.48);
        const img = Assets && Assets.get(Assets.enemySpriteKey(d.typeId, 3));
        if (img) {
          const h = d.def.isBoss ? 80 : d.typeId === "crawler" ? 30 : d.typeId === "swat" ? 48 : 42;
          drawSpriteAnchored(ctx, img, 0, 4, h, d.facing < 0, angle, 1, 1);
        }
      }
      ctx.restore();
    });
  }

  function drawGibs(ctx, state) {
    state.gibs.forEach(function (g) {
      const alpha = U.clamp(g.life / 0.45, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(g.x, g.y);
      ctx.rotate(g.rot);
      ctx.strokeStyle = "#18130e";
      ctx.lineWidth = 2;
      if (g.kind === "helmet") {
        // Flying SWAT riot helmet!
        ctx.fillStyle = "#1f2732";
        ctx.beginPath(); ctx.arc(0, 0, 6.5, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#5c8bb0";
        ctx.fillRect(-4, -2, 8, 2.5);
      } else if (g.kind === "bone") {
        ctx.fillStyle = "#ece6d5";
        roundRect(ctx, -5, -2, 10, 4, 1.5); ctx.fill(); ctx.stroke();
      } else {
        // Flying cartoon severed zombie arm!
        ctx.fillStyle = g.color || "#7c9466";
        roundRect(ctx, -7, -2.8, 14, 5.6, 2.5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#a32424";
        ctx.beginPath(); ctx.arc(-6, 0, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawEnemyShots(ctx, state) {
    state.enemyShots.forEach(function (es) {
      const alpha = U.clamp(es.life / es.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = es.isTank ? "#ff8829" : "#ff4242";
      ctx.shadowColor = es.isTank ? "#ff6a00" : "#ff1e1e";
      ctx.shadowBlur = 8;
      ctx.lineWidth = es.isTank ? 5 : 2.6;
      ctx.beginPath(); ctx.moveTo(es.x1, es.y1); ctx.lineTo(es.x2, es.y2); ctx.stroke();
      ctx.restore();
    });
  }

  function drawNoiseRipples(ctx, state) {
    state.noiseRipples.forEach(function (nr) {
      ctx.save();
      ctx.globalAlpha = U.clamp(nr.life / nr.maxLife, 0, 1);
      ctx.strokeStyle = nr.color; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(nr.x, nr.y, nr.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    });
  }

  function drawParticles(ctx, state) {
    state.particles.forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = U.clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  function drawFloatingTexts(ctx, state) {
    ctx.save();
    ctx.textAlign = "center";
    state.floatingTexts.forEach(function (ft) {
      ctx.globalAlpha = U.clamp(ft.life / ft.maxLife, 0, 1);
      ctx.font = "900 " + ft.size + "px Segoe UI, sans-serif";
      ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(18, 12, 8, 0.92)";
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    });
    ctx.restore();
  }

  function drawWaveCallBeacon(ctx, state) {
    if (state.screen !== "playing" || state.waveIndex >= state.totalWaves) return;
    if (!(state.waveIndex === 0 || state.waveIntermissionTimer > 0)) return;
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 6.5);
    const bp = state.level.beaconPos || { x: 54, y: 175 };
    const skullImg = DH.ENGINE.Assets && DH.ENGINE.Assets.get("skill_wave");

    ctx.save();
    ctx.translate(bp.x, bp.y);
    if (state.waveIndex > 0 && state.waveIntermissionTimer > 0) {
      const pct = state.waveIntermissionTimer / state.waveIntermissionMax;
      ctx.strokeStyle = "#ffd447"; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(0, 0, 29, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2); ctx.stroke();
    }

    const r = 23 + pulse * 2.5;
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
    if (skullImg) {
      ctx.drawImage(skullImg, -r, -r, r * 2, r * 2);
    } else {
      ctx.fillStyle = "#8a1f1a"; ctx.fillRect(-r, -r, r * 2, r * 2);
    }
    ctx.restore();

    ctx.strokeStyle = "#ffd447"; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = "rgba(20, 14, 10, 0.92)";
    ctx.strokeStyle = "#e09d2c"; ctx.lineWidth = 1.6;
    roundRect(ctx, -42, 28, 84, 17, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffe282"; ctx.font = "900 9.5px Segoe UI, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(state.waveIndex === 0 ? "WELLE START" : "FRÜH RUFEN!", 0, 39.5);
    ctx.restore();
  }

  function drawDebugOverlay(ctx, state) {
    ctx.save();
    ctx.strokeStyle = "rgba(0, 235, 255, 0.78)"; ctx.lineWidth = 2;
    state.paths.forEach(function (path) {
      ctx.beginPath();
      path.points.forEach(function (pt, idx) { if (idx === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
      ctx.stroke();
    });
    state.enemies.forEach(function (e) {
      ctx.strokeStyle = "#ff4444";
      ctx.beginPath(); ctx.arc(e.x, e.y, e.def.radius, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.restore();
  }

  DH.ENGINE.Renderer = {
    render: render,
    invalidateCache: function () {},
  };
})(window.Deadhold);
