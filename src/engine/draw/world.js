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
      P.drawSpriteAnchored(ctx, img, jigX, 22 + jigY, spriteH, false, jigRot, 1, 1);
      ctx.globalAlpha = 1;
    }

    if (isScavenging) {
      // Animated floating scavenger satchel + crisp golden progress bar above the wreck!
      const satchelImg = Assets && Assets.get("prop_satchel");
      const bob = Math.sin(state.time * 11) * 3.5;
      const tilt = Math.sin(state.time * 9) * 0.16;
      if (satchelImg) {
        P.drawSpriteAnchored(ctx, satchelImg, 0, -44 + bob, 30, false, tilt, 1, 1);
      }
      const pct = U.clamp(h.scavengeProgress / Math.max(0.1, h.scavengeDuration), 0, 1);
      P.drawMiniHpBar(ctx, 0, -40, 56, 6, pct, "#ffd447");
    } else if (!spot.looted) {
      const bob = Math.sin(spot.pulse * 1.3) * 2.5;
      ctx.fillStyle = "rgba(24, 18, 12, 0.92)";
      ctx.strokeStyle = "#f2ba3d";
      ctx.lineWidth = 2;
      P.roundRect(ctx, -40, -56 + bob, 80, 18, 5);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffe588";
      ctx.font = "900 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⚙️ PLÜNDERN", 0, -44 + bob);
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
    P.drawSpriteAnchored(ctx, img, jx, 26, pt.h || 112, false, rot, 1, 1);
    ctx.restore();
  }

  function drawBreachedRubbleAndArrows(ctx, state) {
    const Assets = DH.ENGINE.Assets;
    const rubbleImg = Assets && Assets.get("barrier_rubble");
    (state.laneBarriers || []).forEach(function (b) {
      if (b.status !== "breached") return;
      if (rubbleImg) {
        P.drawSpriteAnchored(ctx, rubbleImg, b.x, b.y + 18, 44, false, 0, 1, 1);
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
    const key = Assets.enemySpriteKey(br.typeId || "walker", 0);
    const lungeP = br.lungeTimer > 0 ? Math.sin((br.lungeTimer / 0.26) * Math.PI) : 0;
    const lx = lungeP * 9;
    const tilt = lungeP * 0.16;

    ctx.save();
    ctx.translate(br.x, br.y);
    ctx.fillStyle = "rgba(16, 12, 8, 0.44)";
    ctx.beginPath(); ctx.ellipse(lx * 0.4, 4, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
    P.drawFigure(ctx, key, br.arrived ? null : br.typeId === "swat" ? "stomp" : "shamble", br.animPhase,
      lx, 5, br.typeId === "swat" ? 48 : 44, false, tilt, 1, 1);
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
      P.drawSpriteAnchored(ctx, img, jx, 22 + jy, 78, false, rot, 1, 1);
      ctx.filter = "none";
    }

    if (b.status === "breaching") {
      const rem = Math.max(1, Math.ceil(b.breachDuration - b.breachTimer));
      const bob = Math.sin(state.time * 12) * 2.5;
      P.drawMiniHpBar(ctx, 0, -54, 68, 7.5, b.hpPct, "#ff5c38");
      ctx.fillStyle = "rgba(155, 22, 16, 0.94)";
      ctx.strokeStyle = "#ffd447"; ctx.lineWidth = 2;
      P.roundRect(ctx, -64, -78 + bob, 128, 19, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff5d6"; ctx.font = "900 10px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("⚠️ NEUER WEG IN " + rem + "s!", 0, -65 + bob);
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
    drawHiddenPathGroundMask: drawHiddenPathGroundMask,
    drawCoverPatch: drawCoverPatch,
    drawBreachedRubbleAndArrows: drawBreachedRubbleAndArrows,
    drawBreacherZombie: drawBreacherZombie,
    drawLaneBarrier: drawLaneBarrier,
    drawWaveCallBeacon: drawWaveCallBeacon,
    drawDebugOverlay: drawDebugOverlay,
  });
})(window.Deadhold);
