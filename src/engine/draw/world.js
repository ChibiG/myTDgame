// Map elements: decals, zones, build pads, wrecks, barriers and overlays
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.DrawParts = DH.ENGINE.DrawParts || {}; // functions shared between the files in this folder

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
          P.drawSpriteAnchored(ctx, wireImg, 0, 22, zH, false, 0, 1, 1);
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
          P.drawSpriteAnchored(ctx, nailsImg, 0, 20, Math.max(42, z.radius * 0.88), false, 0, 1, 1);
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

  // Outline of each thing where it touches the ground, as shares of its width and height
  const FOOTPRINTS = {
    wreck_police: [[0.89, 0.52], [0.86, 0.64], [0.44, 0.98], [0.21, 0.93], [0.08, 0.83], [0.01, 0.69]],
    wreck_ambulance: [[0.99, 0.58], [0.85, 0.74], [0.43, 0.99], [0.4, 0.99], [0.09, 0.86], [0.01, 0.74]],
    wreck_military: [[0.99, 0.8], [0.91, 0.93], [0.59, 0.98], [0.35, 0.98], [0.02, 0.77], [0.01, 0.71]],
    prop_backpack: [[0.9, 0.7], [0.88, 0.88], [0.76, 0.93], [0.3, 0.95], [0.15, 0.89], [0.12, 0.7]],
  };

  /** Dark right under the thing with a narrow edge to the lower right, like the shadows in the map images. */
  function drawGroundShadow(ctx, key, img, foot, height) {
    const outline = FOOTPRINTS[key];
    if (!outline || !img) return; // cabinets bring their shadow along
    const width = height * img.naturalWidth / Math.max(1, img.naturalHeight);
    const k = Math.min(1, width / 70);
    [[9, 2.5, 0.24], [5, 2, 0.27], [0, 0.8, 0.47]].forEach(function (s) {
      ctx.fillStyle = "rgba(24, 18, 8, " + s[2] + ")";
      ctx.beginPath();
      outline.forEach(function (p) { ctx.lineTo((p[0] - 0.5) * width + s[0] * k, foot + (p[1] - 1) * height + s[1] * k); });
      ctx.fill();
    });
  }

  /** Nothing marks a spot that can be searched, only the mouse pointer changes above it. */
  function drawScavengeSpot(ctx, spot, state) {
    const Assets = DH.ENGINE.Assets;
    const h = state.hero;
    const isScavenging = !spot.looted && h.alive && h.scavengeTargetId === spot.id && h.scavengeProgress > 0;

    ctx.save();
    ctx.translate(spot.x, spot.y);
    if (!spot.painted) {
      const key = spot.sprite ? spot.sprite : spot.type === "police" ? "wreck_police" : spot.type === "ambulance" ? "wreck_ambulance" : "wreck_military";
      const img = Assets.get(key);
      const small = key === "prop_backpack";
      const foot = small ? 10 : 22;
      const height = small ? 25 : spot.type === "military" ? 64 : 68;
      drawGroundShadow(ctx, key, img, foot, height);
      // The thing shakes a little while the hero rummages in it
      const jigX = isScavenging ? Math.sin(state.time * 32) * 1.2 : 0;
      if (img) P.drawSpriteAnchored(ctx, img, jigX, foot, height, false, isScavenging ? Math.sin(state.time * 24) * 0.02 : 0, 1, 1);
    }

    if (isScavenging) {
      const satchelImg = Assets.get("prop_satchel");
      const bob = Math.sin(state.time * 11) * 3.5;
      if (satchelImg) P.drawSpriteAnchored(ctx, satchelImg, 0, -44 + bob, 30, false, Math.sin(state.time * 9) * 0.16, 1, 1);
      P.drawMiniHpBar(ctx, 0, -40, 56, 6, U.clamp(h.scavengeProgress / Math.max(0.1, h.scavengeDuration), 0, 1), "#ffd447");
    }
    ctx.restore();
  }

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
      P.drawSpriteAnchored(ctx, img, 0, 18 + engineVib, 74, leaving, tilt, 1, 1);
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

  function drawBreacherZombie(ctx, br) {
    const Assets = DH.ENGINE.Assets;
    const key = Assets.enemySpriteKey(br.typeId || "walker", 0);
    const lungeP = br.lungeTimer > 0 ? Math.sin((br.lungeTimer / 0.26) * Math.PI) : 0;
    const lx = lungeP * 9;
    const tilt = lungeP * 0.16;

    ctx.save();
    ctx.translate(br.x, br.y);
    ctx.fillStyle = "rgba(16, 12, 8, 0.44)";
    ctx.beginPath(); ctx.ellipse(lx * 0.4, 4, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
    P.drawFigure(ctx, key, br.typeId === "governor_tank" ? null : br.typeId === "swat" ? "stomp" : "shamble", br.animPhase,
      lx, 5, (DH.DATA.ENEMIES[br.typeId] || {}).spriteH || 44, br.facing < 0, tilt, 1, 1);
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
      ctx.drawImage(P.sharpCopy(skullImg, 52), -r, -r, r * 2, r * 2);
    } else {
      ctx.fillStyle = "#8a1f1a"; ctx.fillRect(-r, -r, r * 2, r * 2);
    }
    ctx.restore();

    ctx.strokeStyle = "#ffd447"; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = "rgba(20, 14, 10, 0.92)";
    ctx.strokeStyle = "#e09d2c"; ctx.lineWidth = 1.6;
    P.roundRect(ctx, -42, 28, 84, 17, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffe282"; ctx.font = "900 9.5px Segoe UI, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(state.waveIndex === 0 ? "WELLE 1" : "WELLE " + (state.waveIndex + 1) + " · " + Math.ceil(state.waveIntermissionTimer) + "s", 0, 39.5);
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

  Object.assign(P, {
    drawDecals: drawDecals,
    drawZones: drawZones,
    drawBuildPads: drawBuildPads,
    drawTacticalOverlays: drawTacticalOverlays,
    drawCorpses: drawCorpses,
    drawScavengeSpot: drawScavengeSpot,
    drawReinforceDrop: drawReinforceDrop,
    drawBreacherZombie: drawBreacherZombie,
    drawWaveCallBeacon: drawWaveCallBeacon,
    drawDebugOverlay: drawDebugOverlay,
  });
})(window.Deadhold);
